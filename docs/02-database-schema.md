# 02 · Database schema

The executable source of truth is `supabase/migrations/`. This document explains it.

## Conventions

- Every table has `user_id uuid not null default auth.uid()` referencing `auth.users`, with `on delete cascade`.
- Every table has `created_at` and `updated_at` (`timestamptz`); a trigger maintains `updated_at`.
- **Calendar days are `date`, never timestamps**, so a time zone can never move an entry to another day. Times of day are `time`.
- Months are identified by their first day (`month_start`), weeks by their Monday (`week_start`). Check constraints enforce both.
- Where a real-world thing can exist only once (a day, a month's page), that identity **is** the primary key. Duplicates are impossible rather than merely avoided.
- Lists have a client-generated `uuid` key, so repeating a write is harmless.

## Relationships

```mermaid
erDiagram
  USERS ||--|| settings : has
  USERS ||--o{ mood_levels : defines
  mood_levels ||--o{ day_entries : "colours"
  health_levels ||--o{ day_entries : "colours"
  habits ||--o{ habit_entries : "one per date"
  USERS ||--o{ day_entries : "one per date"
  USERS ||--o{ sleep_records : "one per date"
  USERS ||--o{ tasks : plans
  USERS ||--o{ task_repeats : repeats
  USERS ||--o{ day_notes : "one per date"
  USERS ||--o{ week_pages : "one per week"
  USERS ||--o{ week_items : lists
  USERS ||--o{ month_pages : "one per month"
  USERS ||--o{ month_items : lists
  USERS ||--o{ month_reflections : "one per month and prompt"
  USERS ||--o{ events : marks
  USERS ||--o{ books : reads
  USERS ||--o{ shows : watches
  USERS ||--o{ gratitude_entries : writes
  USERS ||--o{ yearly_goals : sets
  USERS ||--o{ bucket_items : dreams
  USERS ||--o{ vision_images : pins
  USERS ||--o{ memories : keeps
  memories ||--o{ memory_photos : contains
  USERS ||--o{ reset_items : customises
  reset_items ||--o{ reset_checks : "ticked per week"
  USERS ||--o{ notes : writes
  USERS ||--o{ journal_texts : writes
```

## Tables

`user_id`, `created_at` and `updated_at` are omitted below. PK columns are shown after `user_id`.

### Trackers

| Table | Primary key | Columns |
| --- | --- | --- |
| `settings` | `user_id` | `anxiety_max smallint` 3–10, default 5 · `water_target smallint` glasses, 1–40, default 8 · `hidden_sections text[]` · `last_backup_at` |
| `mood_levels` | `user_id, id text` | `label` · `colour` (hex) · `position` |
| `day_entries` | `user_id, entry_date` | `mood_id text` → `mood_levels` · `anxiety smallint` · `health_id text` → `health_levels` · `water_glasses smallint` · `water_target smallint` |
| `health_levels` | `user_id, id text` | `label` · `colour` (hex) · `position` |
| `habits` | `user_id, id text` | `label` · `kind` (`mood`, `anxiety`, `health`, `water`, `check`) · `position` · `hidden` |
| `habit_entries` | `user_id, entry_date, habit_id` → `habits` | `state` (`done`, `partial`, `missed`) |
| `sleep_records` | `user_id, sleep_date` | `slept_at time` · `woke_at time` · `minutes_by_hour smallint[24]`, each 0–60 · `adjusted bool` |

A habit of kind `check` keeps its entries in `habit_entries`, so adding one needs no change to the schema. The other kinds are columns of `day_entries`. A habit, mood or health state that is in use cannot be deleted.

`null`, or no row, means *not recorded*, which is different from *not done*. `entry_date` and `sleep_date` must lie in the journal's year.

`minutes_by_hour[1]` is midnight to 1 AM, `[24]` is 11 PM to midnight. Total sleep is the sum of the array and is not stored separately, so the total and the highlighted cells cannot disagree. `sleep_date` is the day of waking (D5).

### Weekly planner

| Table | Primary key | Columns |
| --- | --- | --- |
| `tasks` | `id uuid` | `task_date` (28 Dec 2026 – 2 Jan 2028) · `title` · `done` · `position` · `dropped` |
| `task_repeats` | `id uuid` | `title` · `weekdays smallint[]` (0 is Monday) or `month_day` 1–31 · `starts_on` · `ends_on` |
| `day_notes` | `user_id, note_date` | `body` |
| `week_pages` | `user_id, week_start` | `focus` · `notes` · `remember` · `reflection` |
| `week_items` | `id uuid` | `week_start` · `kind` (`priority`, `reminder`) · `text` · `done` · `position` |

Tasks belong to a **date**, not a week or month. The week is a query over seven dates, so a date can never appear in the wrong week.

A repeating task is one row of `task_repeats`. The app works out its days and shows them like any other task. When one is ticked, edited or removed it is written to `tasks` with an id made from the rule's id and the date, so two devices always mean the same row. `dropped` remembers a day it was taken away from.

### Monthly pages

| Table | Primary key | Columns |
| --- | --- | --- |
| `month_pages` | `user_id, month_start` | `quote` · `notes` |
| `month_items` | `id uuid` | `month_start` · `kind` (`goal`, `priority`, `look_forward`, `reminder`) · `text` · `done` · `position` |
| `month_reflections` | `user_id, month_start, prompt` | `body` |
| `gratitude_entries` | `id uuid` | `entry_date` · `body` · `marker` (optional) |
| `books` | `id uuid` | `month_start` · `title` · `author` · `cover_path` · `started_on` · `finished_on` · `rating` 1–5 · `review` |
| `shows` | `id uuid` | `month_start` · `title` · `kind` (`movie`, `tv`) · `poster_path` · `watched_on` · `rating` 1–5 · `thoughts` · `season` · `episode` |

Books and shows carry an explicit `month_start` because their dates are optional, or may fall in another month.

### Year pages

| Table | Primary key | Columns |
| --- | --- | --- |
| `events` | `id uuid` | `event_date` · `title` · `kind` (`birthday`, `anniversary`, `holiday`, `milestone`, `custom`) · `notes` |
| `yearly_goals` | `id uuid` | `category` (six values) · `text` · `done` · `position` |
| `bucket_items` | `id uuid` | `text` · `done` · `done_on` · `position` |
| `journal_texts` | `user_id, key` | `body` — keys `cover_subtitle`, `welcome`, `letter` |
| `notes` | `id uuid` | `kind` (`brain_dump`, `general`) · `title` · `body` |

### Pictures

| Table | Primary key | Columns |
| --- | --- | --- |
| `vision_images` | `id uuid` | `path` · `width` · `height` · `caption` · layout |
| `memories` | `id uuid` | `memory_date` · `title` · `caption` · `description` |
| `memory_photos` | `id uuid` | `memory_id` → `memories`, cascade · `path` · `width` · `height` · layout |

**Layout columns**, identical in both: `sheet int`, `x`, `y`, `w` (`real`), `rotation real`, `z int`, `decoration` (`none`, `tape`, `corners`, `pin`).

### Sunday Reset

| Table | Primary key | Columns |
| --- | --- | --- |
| `reset_items` | `user_id, id text` | `label` · `position` · `archived bool` |
| `reset_checks` | `user_id, week_start, item_id` | `done bool` |

Removing an item archives it, so earlier weeks keep their history.

## Mood synchronisation

There is exactly one place a mood is stored: `day_entries.mood_id`.

- The monthly tracker reads and writes `day_entries` and `habit_entries` for its month.
- Year in Pixels reads the same rows, and `sleep_records`, for the year. It has no table, no copy and no write path. Both pages turn a row into a colour through `trackerMarks.ts`.
- Clearing a mood sets the column to `null`, so the square becomes blank while the day's other trackers are kept.
- In the browser both pages read the same in-memory rows, so an edit appears in both without a reload.

```sql
create table day_entries (
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  entry_date date not null check (in_journal_year(entry_date)),
  mood_id    text,
  anxiety    smallint check (anxiety between 1 and 10),
  health_id  text,
  water_glasses smallint check (water_glasses between 0 and 60),
  water_target smallint,
  primary key (user_id, entry_date),
  foreign key (user_id, mood_id) references mood_levels (user_id, id) on delete restrict
);
```

## Collage persistence

- Positions are stored **on the photograph**, as fractions of the page: `x`, `w` and `y` are all measured in page *widths*. The collage therefore looks the same on every screen, only scaled.
- `sheet` counts pages within the month's scrapbook: 0 and 1 are the first spread, 2 and 3 the next leaf, and so on. The month comes from `memories.memory_date`.
- The automatic layout runs once, for new photographs only, using the saved positions of the existing ones as obstacles. It never writes to an existing row. When nothing fits, it starts a new sheet.
- If a memory's date moves to another month, its photographs are placed afresh in that month and nothing else moves.

## The year

`journal_year()` returns 2027, and every date check goes through `in_journal_year()` or `in_journal_weeks()`. A journal for another year is a separate database and deployment: before anything is written there, change the number in a new migration and `JOURNAL_YEAR` in `src/config/journal.ts`, then review the texts that name the year (cover, manifest, `index.html`). Never change it in a journal that is in use.

## Indexes

Primary keys cover the date-keyed tables. The list tables add:

```sql
create index on tasks (user_id, task_date);
create index on week_items (user_id, week_start);
create index on month_items (user_id, month_start);
create index on books (user_id, month_start);
create index on shows (user_id, month_start);
create index on gratitude_entries (user_id, entry_date);
create index on events (user_id, event_date);
create index on memories (user_id, memory_date);
create index on memory_photos (memory_id);
```

## Row Level Security

Enabled on every table, with one policy each and no access for `anon`:

```sql
alter table tasks enable row level security;
create policy "owner only" on tasks for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
```

`memory_photos` has a composite foreign key `(user_id, memory_id)`, so a photograph cannot be attached to someone else's memory. An automated test signs in as a second user and confirms that it can neither read nor write anything.

## Default content

`ensure_journal_defaults()` runs at sign-in. If the account has no `settings` row it inserts one along with five mood levels and five Sunday Reset items. Because it is gated on `settings`, defaults that were later edited or removed never come back.

## Saving as the page closes

`apply_writes(ops, batch)` takes a list of inserts, updates and removals and applies them in order. It runs with the caller's rights, so row level security applies to every one of them. An entry the constraints refuse is skipped without affecting the others. `batch` is noted in `parting_receipts` in the same transaction, and receipts older than 90 days are cleared.

## Storage

One private bucket, `journal`, limited to 15 MB per file and image types.

```
<user id>/vision/<uuid>.jpg
<user id>/memories/<uuid>.jpg
<user id>/covers/<uuid>.jpg      book covers and posters
```

Policies on `storage.objects` allow select, insert, update and delete only when the first folder equals `auth.uid()`.
