-- 2027 journal: complete schema. Explained in docs/02-database-schema.md.

-- ───────────────────────────── helpers ─────────────────────────────

create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create or replace function public.valid_minutes_by_hour(m smallint[]) returns boolean
language sql immutable set search_path = '' as $$
  select array_ndims(m) = 1
     and array_length(m, 1) = 24
     and array_position(m, null) is null
     and 0 <= all (m) and 60 >= all (m)
$$;

-- ───────────────────────────── settings and trackers ─────────────────────────────

create table public.settings (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  anxiety_max smallint not null default 5 check (anxiety_max between 3 and 10),
  water_target_ml integer not null default 2000 check (water_target_ml between 100 and 20000),
  water_glass_ml integer not null default 250 check (water_glass_ml between 10 and 5000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.mood_levels (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id text not null check (id <> ''),
  label text not null,
  colour text not null check (colour ~ '^#[0-9A-Fa-f]{6}$'),
  position double precision not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- One row per date. mood_id is the single source of truth for Year in Pixels.
create table public.day_entries (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  entry_date date not null check (entry_date between '2027-01-01' and '2027-12-31'),
  mood_id text,
  anxiety smallint check (anxiety between 1 and 10),
  health text check (health in ('done', 'partial', 'missed')),
  self_care boolean,
  exercise boolean,
  water_ml integer check (water_ml between 0 and 20000),
  water_target_ml integer check (water_target_ml between 100 and 20000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, entry_date),
  foreign key (user_id, mood_id) references public.mood_levels (user_id, id) on delete restrict
);

-- sleep_date is the day of waking. minutes_by_hour[1] is midnight to 1 AM.
create table public.sleep_records (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  sleep_date date not null check (sleep_date between '2027-01-01' and '2027-12-31'),
  slept_at time,
  woke_at time,
  minutes_by_hour smallint[] not null default array_fill(0::smallint, array[24])
    check (public.valid_minutes_by_hour(minutes_by_hour)),
  adjusted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, sleep_date)
);

-- ───────────────────────────── weekly planner ─────────────────────────────

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  task_date date not null check (task_date between '2026-12-28' and '2028-01-02'),
  title text not null default '',
  done boolean not null default false,
  position double precision not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.day_notes (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  note_date date not null check (note_date between '2026-12-28' and '2028-01-02'),
  body text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, note_date)
);

create table public.week_pages (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  week_start date not null
    check (week_start between '2026-12-28' and '2027-12-27' and extract(isodow from week_start) = 1),
  focus text not null default '',
  notes text not null default '',
  remember text not null default '',
  reflection text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, week_start)
);

create table public.week_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  week_start date not null
    check (week_start between '2026-12-28' and '2027-12-27' and extract(isodow from week_start) = 1),
  kind text not null check (kind in ('priority', 'reminder')),
  text text not null default '',
  done boolean not null default false,
  position double precision not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ───────────────────────────── monthly pages ─────────────────────────────

create table public.month_pages (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  month_start date not null
    check (month_start between '2027-01-01' and '2027-12-01' and extract(day from month_start) = 1),
  quote text,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, month_start)
);

create table public.month_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  month_start date not null
    check (month_start between '2027-01-01' and '2027-12-01' and extract(day from month_start) = 1),
  kind text not null check (kind in ('goal', 'priority', 'look_forward', 'reminder')),
  text text not null default '',
  done boolean not null default false,
  position double precision not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.month_reflections (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  month_start date not null
    check (month_start between '2027-01-01' and '2027-12-01' and extract(day from month_start) = 1),
  prompt text not null check (prompt in
    ('favourite_memory', 'accomplished', 'learned', 'happy', 'challenge', 'grateful', 'improve')),
  body text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, month_start, prompt)
);

create table public.gratitude_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  entry_date date not null check (entry_date between '2027-01-01' and '2027-12-31'),
  body text not null default '',
  marker text check (marker in ('sun', 'leaf', 'heart', 'star')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.books (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  month_start date not null
    check (month_start between '2027-01-01' and '2027-12-01' and extract(day from month_start) = 1),
  title text not null check (title <> ''),
  author text not null default '',
  cover_path text,
  started_on date,
  finished_on date,
  rating smallint check (rating between 1 and 5),
  review text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (finished_on >= started_on)
);

create table public.shows (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  month_start date not null
    check (month_start between '2027-01-01' and '2027-12-01' and extract(day from month_start) = 1),
  title text not null check (title <> ''),
  kind text not null default 'movie' check (kind in ('movie', 'tv')),
  poster_path text,
  watched_on date,
  rating smallint check (rating between 1 and 5),
  thoughts text not null default '',
  season text not null default '',
  episode text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ───────────────────────────── year pages ─────────────────────────────

create table public.events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  event_date date not null check (event_date between '2027-01-01' and '2027-12-31'),
  title text not null check (title <> ''),
  kind text not null default 'custom'
    check (kind in ('birthday', 'anniversary', 'holiday', 'milestone', 'custom')),
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.yearly_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  category text not null check (category in
    ('personal', 'career', 'health', 'financial', 'hobbies', 'experiences')),
  text text not null default '',
  done boolean not null default false,
  position double precision not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.bucket_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  text text not null default '',
  done boolean not null default false,
  done_on date,
  position double precision not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.journal_texts (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  key text not null check (key in ('cover_subtitle', 'welcome', 'letter')),
  body text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);

create table public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  kind text not null check (kind in ('brain_dump', 'general')),
  title text not null default '',
  body text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ───────────────────────────── pictures ─────────────────────────────
-- x, y and w are fractions of the page WIDTH, so a collage scales with the page.

create table public.vision_images (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  path text not null,
  width integer not null check (width > 0),
  height integer not null check (height > 0),
  caption text not null default '',
  sheet integer not null default 0 check (sheet >= 0),
  x real not null,
  y real not null,
  w real not null check (w > 0),
  rotation real not null default 0,
  z integer not null default 0,
  decoration text not null default 'none' check (decoration in ('none', 'tape', 'corners', 'pin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.memories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  memory_date date not null check (memory_date between '2027-01-01' and '2027-12-31'),
  title text not null default '',
  caption text not null default '',
  description text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, id)
);

create table public.memory_photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  memory_id uuid not null,
  path text not null,
  width integer not null check (width > 0),
  height integer not null check (height > 0),
  sheet integer not null default 0 check (sheet >= 0),
  x real not null,
  y real not null,
  w real not null check (w > 0),
  rotation real not null default 0,
  z integer not null default 0,
  decoration text not null default 'none' check (decoration in ('none', 'tape', 'corners', 'pin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (user_id, memory_id) references public.memories (user_id, id) on delete cascade
);

-- ───────────────────────────── sunday reset ─────────────────────────────

create table public.reset_items (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id text not null check (id <> ''),
  label text not null default '',
  position double precision not null default 0,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table public.reset_checks (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  week_start date not null
    check (week_start between '2026-12-28' and '2027-12-27' and extract(isodow from week_start) = 1),
  item_id text not null,
  done boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, week_start, item_id),
  foreign key (user_id, item_id) references public.reset_items (user_id, id) on delete cascade
);

-- ───────────────────────────── indexes ─────────────────────────────

create index on public.day_entries (user_id, mood_id);
create index on public.tasks (user_id, task_date);
create index on public.week_items (user_id, week_start);
create index on public.month_items (user_id, month_start);
create index on public.gratitude_entries (user_id, entry_date);
create index on public.books (user_id, month_start);
create index on public.shows (user_id, month_start);
create index on public.events (user_id, event_date);
create index on public.yearly_goals (user_id);
create index on public.bucket_items (user_id);
create index on public.notes (user_id, kind);
create index on public.vision_images (user_id);
create index on public.memories (user_id, memory_date);
create index on public.memory_photos (user_id, memory_id);
create index on public.reset_checks (user_id, item_id);

-- ───────────────────────────── triggers, grants, row level security ─────────────────────────────

do $$
declare t text;
begin
  foreach t in array array[
    'settings','mood_levels','day_entries','sleep_records','tasks','day_notes','week_pages','week_items',
    'month_pages','month_items','month_reflections','gratitude_entries','books','shows','events',
    'yearly_goals','bucket_items','journal_texts','notes','vision_images','memories','memory_photos',
    'reset_items','reset_checks'
  ] loop
    execute format('create trigger touch before update on public.%I for each row execute function public.touch_updated_at()', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy "owner only" on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
  end loop;
end $$;

-- ───────────────────────────── default content ─────────────────────────────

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

  insert into public.reset_items (id, label, position) values
    ('space', 'Organise my space', 1),
    ('prepare', 'Prepare for the upcoming week', 2),
    ('review', 'Review unfinished tasks', 3),
    ('priorities', 'Plan my priorities', 4),
    ('personal', 'Personal reset', 5)
  on conflict do nothing;
end $$;

revoke all on function public.ensure_journal_defaults() from public, anon;
grant execute on function public.ensure_journal_defaults() to authenticated;

-- ───────────────────────────── storage ─────────────────────────────

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('journal', 'journal', false, 15728640,
        array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "journal owner reads" on storage.objects for select to authenticated
  using (bucket_id = 'journal' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "journal owner adds" on storage.objects for insert to authenticated
  with check (bucket_id = 'journal' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "journal owner replaces" on storage.objects for update to authenticated
  using (bucket_id = 'journal' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'journal' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "journal owner removes" on storage.objects for delete to authenticated
  using (bucket_id = 'journal' and (storage.foldername(name))[1] = (select auth.uid())::text);
