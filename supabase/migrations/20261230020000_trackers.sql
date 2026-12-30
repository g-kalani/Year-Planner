-- Habits become rows, so they can be added, renamed, reordered and hidden.
-- Health gains its own list of states, like moods. Water is counted in glasses.

-- ───────────── new tables ─────────────

create table public.health_levels (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id text not null check (id <> ''),
  label text not null,
  colour text not null check (colour ~ '^#[0-9A-Fa-f]{6}$'),
  position double precision not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- One row per column of the habit tracker. Only kind 'check' keeps its entries in habit_entries;
-- the other four are columns of day_entries.
create table public.habits (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id text not null check (id <> ''),
  label text not null,
  kind text not null default 'check' check (kind in ('mood', 'anxiety', 'health', 'water', 'check')),
  position double precision not null default 0,
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- No row means "not recorded".
create table public.habit_entries (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  entry_date date not null check (entry_date between '2027-01-01' and '2027-12-31'),
  habit_id text not null,
  state text not null check (state in ('done', 'partial', 'missed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, entry_date, habit_id),
  foreign key (user_id, habit_id) references public.habits (user_id, id) on delete restrict
);
create index on public.habit_entries (user_id, habit_id);

do $$
declare t text;
begin
  foreach t in array array['health_levels', 'habits', 'habit_entries'] loop
    execute format('create trigger touch before update on public.%I for each row execute function public.touch_updated_at()', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy "owner only" on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
  end loop;
end $$;

-- ───────────── default content, for new and existing journals ─────────────

create function public.default_health_levels() returns table (id text, label text, colour text, "position" double precision)
language sql immutable set search_path = '' as $$
  values ('well', 'Well', '#B3B896', 1::double precision),
         ('tired', 'Tired', '#C4BBC6', 2),
         ('sick', 'Sick', '#C9A27E', 3),
         ('in_pain', 'In pain', '#9A5F55', 4),
         ('energetic', 'Energetic', '#E8C77E', 5)
$$;

create function public.default_habits() returns table (id text, label text, kind text, "position" double precision)
language sql immutable set search_path = '' as $$
  values ('mood', 'Mood', 'mood', 1::double precision),
         ('anxiety', 'Anxiety', 'anxiety', 2),
         ('health', 'Health', 'health', 3),
         ('self_care', 'Self-care', 'check', 4),
         ('exercise', 'Exercise', 'check', 5),
         ('meditation', 'Meditation', 'check', 6),
         ('outdoors', 'Walk / outdoors', 'check', 7),
         ('water', 'Water', 'water', 8)
$$;

insert into public.health_levels (user_id, id, label, colour, position)
  select s.user_id, d.id, d.label, d.colour, d.position from public.settings s cross join public.default_health_levels() d;
insert into public.habits (user_id, id, label, kind, position)
  select s.user_id, d.id, d.label, d.kind, d.position from public.settings s cross join public.default_habits() d;

create or replace function public.ensure_journal_defaults() returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;

  insert into public.settings (user_id) values (auth.uid()) on conflict do nothing;
  if not found then
    return; -- already prepared; never bring back defaults the owner removed
  end if;

  insert into public.mood_levels (id, label, colour, position) values
    ('joyful', 'Joyful', '#D9B9B5', 1),
    ('good', 'Good', '#A5A58B', 2),
    ('okay', 'Okay', '#E3CC9F', 3),
    ('low', 'Low', '#B99B83', 4),
    ('difficult', 'Difficult', '#7A6256', 5)
  on conflict do nothing;

  insert into public.health_levels (id, label, colour, position)
    select d.id, d.label, d.colour, d.position from public.default_health_levels() d on conflict do nothing;
  insert into public.habits (id, label, kind, position)
    select d.id, d.label, d.kind, d.position from public.default_habits() d on conflict do nothing;

  insert into public.reset_items (id, label, position) values
    ('space', 'Organise my space', 1),
    ('prepare', 'Prepare for the upcoming week', 2),
    ('review', 'Review unfinished tasks', 3),
    ('priorities', 'Plan my priorities', 4),
    ('personal', 'Personal reset', 5)
  on conflict do nothing;
end $$;

revoke all on function public.default_health_levels(), public.default_habits() from public, anon;
grant execute on function public.default_health_levels(), public.default_habits() to authenticated;

-- ───────────── moving what was already written ─────────────

insert into public.habit_entries (user_id, entry_date, habit_id, state)
  select e.user_id, e.entry_date, v.habit_id, case when v.done then 'done' else 'missed' end
  from public.day_entries e
  cross join lateral (values ('self_care', e.self_care), ('exercise', e.exercise)) v(habit_id, done)
  where v.done is not null
    and exists (select 1 from public.habits h where h.user_id = e.user_id and h.id = v.habit_id);

alter table public.settings add column water_target smallint not null default 8 check (water_target between 1 and 40);
alter table public.day_entries
  add column health_id text,
  add column water_glasses smallint check (water_glasses between 0 and 60),
  add column water_target smallint check (water_target between 1 and 40),
  add foreign key (user_id, health_id) references public.health_levels (user_id, id) on delete restrict;
create index on public.day_entries (user_id, health_id);

update public.day_entries e set
  water_glasses = least(60, round(e.water_ml::numeric / s.water_glass_ml)),
  water_target = greatest(1, least(40, round(e.water_target_ml::numeric / s.water_glass_ml)))
  from public.settings s where s.user_id = e.user_id and e.water_ml is not null;
update public.settings set water_target = greatest(1, least(40, round(water_target_ml::numeric / water_glass_ml)));

-- The old done / partly / not done health marks say nothing about how the day felt, so they have no
-- counterpart among the new states and are not carried over.
alter table public.day_entries drop column health, drop column self_care, drop column exercise, drop column water_ml, drop column water_target_ml;
alter table public.settings drop column water_target_ml, drop column water_glass_ml;
