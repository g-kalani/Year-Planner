-- Applies a list of pending edits, in order, in one request. Used when the page is being closed,
-- where there is no time to send them one by one. Runs as the caller, so row level security applies.
create or replace function public.apply_writes(ops jsonb) returns void
language plpgsql security invoker set search_path = '' as $$
declare
  op jsonb;
  t text;
  data jsonb;
  matching text;
  cols text;
  sets text;
  pk text;
begin
  for op in select e.value from jsonb_array_elements(ops) with ordinality as e(value, n) order by e.n loop
    t := op ->> 'table';
    if not exists (select 1 from pg_catalog.pg_tables where schemaname = 'public' and tablename = t) then
      raise exception 'unknown table';
    end if;
    data := coalesce(op -> 'patch', '{}') || (op -> 'key');
    select string_agg(format('t.%1$I = r.%1$I', k), ' and ') into matching from jsonb_object_keys(op -> 'key') k;

    begin
      if op ->> 'kind' = 'remove' then
        execute format('delete from public.%1$I t using jsonb_populate_record(null::public.%1$I, $1) r where %2$s', t, matching) using data;
      elsif op ->> 'kind' = 'update' then
        select string_agg(format('%1$I = r.%1$I', k), ', ') into sets from jsonb_object_keys(data) k;
        execute format('update public.%1$I t set %2$s from jsonb_populate_record(null::public.%1$I, $1) r where %3$s', t, sets, matching) using data;
      else
        select string_agg(format('%I', k), ', '), string_agg(format('%1$I = excluded.%1$I', k), ', ') into cols, sets from jsonb_object_keys(data) k;
        select string_agg(format('%I', a.attname), ', ') into pk
          from pg_catalog.pg_index i join pg_catalog.pg_attribute a on a.attrelid = i.indrelid and a.attnum = any (i.indkey)
          where i.indisprimary and i.indrelid = format('public.%I', t)::regclass;
        execute format('insert into public.%1$I (%2$s) select %2$s from jsonb_populate_record(null::public.%1$I, $1) on conflict (%3$s) do update set %4$s', t, cols, pk, sets) using data;
      end if;
    exception
      -- One refused entry must not take the others with it.
      when integrity_constraint_violation or data_exception then null;
    end;
  end loop;
end $$;

revoke all on function public.apply_writes(jsonb) from public, anon;
grant execute on function public.apply_writes(jsonb) to authenticated;
