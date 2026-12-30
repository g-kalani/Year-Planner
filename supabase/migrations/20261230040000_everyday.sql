-- Everyday use: repeating tasks, sections that can be hidden, the date of the last backup, receipts for
-- edits sent while a page was closing, and one place that says which year this journal is for.

-- ───────────── the year ─────────────
-- For a journal of another year, change this number in a NEW database before anything is written,
-- together with JOURNAL_YEAR in src/config/journal.ts.

create function public.journal_year() returns integer
language sql immutable parallel safe set search_path = '' as $$ select 2027 $$;

create function public.in_journal_year(d date) returns boolean
language sql immutable parallel safe set search_path = '' as $$
  select d between pg_catalog.make_date(public.journal_year(), 1, 1) and pg_catalog.make_date(public.journal_year(), 12, 31)
$$;

-- The weekly spreads also show the last days of the year before and the first of the year after.
create function public.in_journal_weeks(d date) returns boolean
language sql immutable parallel safe set search_path = '' as $$
  select d between pg_catalog.date_trunc('week', pg_catalog.make_date(public.journal_year(), 1, 1)::timestamp)::date
               and pg_catalog.date_trunc('week', pg_catalog.make_date(public.journal_year(), 12, 31)::timestamp)::date + 6
$$;

do $$
declare r record;
begin
  for r in select * from (values
    ('day_entries', 'entry_date', 'public.in_journal_year(entry_date)'),
    ('habit_entries', 'entry_date', 'public.in_journal_year(entry_date)'),
    ('sleep_records', 'sleep_date', 'public.in_journal_year(sleep_date)'),
    ('gratitude_entries', 'entry_date', 'public.in_journal_year(entry_date)'),
    ('events', 'event_date', 'public.in_journal_year(event_date)'),
    ('memories', 'memory_date', 'public.in_journal_year(memory_date)'),
    ('tasks', 'task_date', 'public.in_journal_weeks(task_date)'),
    ('day_notes', 'note_date', 'public.in_journal_weeks(note_date)'),
    ('week_pages', 'week_start', 'public.in_journal_weeks(week_start) and extract(isodow from week_start) = 1'),
    ('week_items', 'week_start', 'public.in_journal_weeks(week_start) and extract(isodow from week_start) = 1'),
    ('reset_checks', 'week_start', 'public.in_journal_weeks(week_start) and extract(isodow from week_start) = 1'),
    ('month_pages', 'month_start', 'public.in_journal_year(month_start) and extract(day from month_start) = 1'),
    ('month_items', 'month_start', 'public.in_journal_year(month_start) and extract(day from month_start) = 1'),
    ('month_reflections', 'month_start', 'public.in_journal_year(month_start) and extract(day from month_start) = 1'),
    ('books', 'month_start', 'public.in_journal_year(month_start) and extract(day from month_start) = 1'),
    ('shows', 'month_start', 'public.in_journal_year(month_start) and extract(day from month_start) = 1')
  ) v(tab, col, rule) loop
    execute format('alter table public.%I drop constraint %I, add constraint %2$I check (%s)', r.tab, r.tab || '_' || r.col || '_check', r.rule);
  end loop;
end $$;

-- ───────────── settings ─────────────

alter table public.settings
  add column hidden_sections text[] not null default '{}',
  add column last_backup_at timestamptz;

-- ───────────── repeating tasks ─────────────
-- A rule, not a pile of copies. The days it falls on are worked out by the app, and only become rows of
-- `tasks` once they are ticked, edited or taken away. `dropped` remembers the days it was taken away.

create table public.task_repeats (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null check (title <> ''),
  -- 0 is Monday, 6 is Sunday. Empty when it repeats by day of the month.
  weekdays smallint[] not null default '{}' check (weekdays <@ array[0,1,2,3,4,5,6]::smallint[]),
  -- 31 means the last day in shorter months.
  month_day smallint check (month_day between 1 and 31),
  starts_on date not null check (public.in_journal_weeks(starts_on)),
  ends_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (cardinality(weekdays) > 0 or month_day is not null)
);
create index on public.task_repeats (user_id);

alter table public.tasks add column dropped boolean not null default false;

-- ───────────── receipts ─────────────
-- Unsent edits are also kept on the device. A page that closes cannot hear whether its last message
-- arrived, so the message carries a number, and the next visit asks whether that number was seen.

create table public.parting_receipts (
  id uuid not null,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

do $$
declare t text;
begin
  foreach t in array array['task_repeats', 'parting_receipts'] loop
    execute format('create trigger touch before update on public.%I for each row execute function public.touch_updated_at()', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy "owner only" on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
  end loop;
end $$;

-- As before, and now leaves a receipt in the same transaction.
drop function public.apply_writes(jsonb);
create function public.apply_writes(ops jsonb, batch uuid default null) returns void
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

  if batch is not null then
    insert into public.parting_receipts (id) values (batch) on conflict do nothing;
    delete from public.parting_receipts where user_id = auth.uid() and created_at < now() - interval '90 days';
  end if;
end $$;

revoke all on function public.apply_writes(jsonb, uuid) from public, anon;
grant execute on function public.apply_writes(jsonb, uuid) to authenticated;
