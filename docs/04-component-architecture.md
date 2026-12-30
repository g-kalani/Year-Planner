# 04 · Component architecture

## Tree

```mermaid
flowchart TD
  App --> AuthProvider --> Routes
  Routes --> CoverRoute[CoverScreen]
  CoverRoute --> BookCover
  CoverRoute --> LoginPage
  Routes --> RequireSession --> OpenBook
  OpenBook --> PageNavigation
  OpenBook --> MonthTabs
  OpenBook --> SaveIndicator
  OpenBook --> PageTurner
  OpenBook --> ContentsDrawer
  PageTurner --> Page
  Page --> Registry[Page from registry]
  Registry --> Opening[Opening pages]
  Registry --> Monthly[Monthly pages]
  Registry --> WeeklySpread
  Registry --> Extras[Year pages]
```

## Book shell (`src/book`)

| Component | Responsibility |
| --- | --- |
| `CoverScreen` | Closed book, the opening animation, and where to go next |
| `BookCover` | Drawing of the cover. Presentational |
| `LoginPage` | Email and password form styled as a bookplate. Reports errors plainly |
| `RequireSession` | Redirects to the cover when signed out; runs `ensure_journal_defaults` |
| `OpenBook` | Turns the address into a page index; wide or single mode; keyboard, swipe and edge clicks |
| `PageTurner` | Animates between two page indexes. Knows nothing about content |
| `Page` | One sheet: paper, margins, internal scroll, page number, error boundary |
| `useSafeKeeping` | Saves as the page is hidden or closed, and warns when it cannot. Runs for the whole app, the closed cover included |
| `useShowToday` | Scrolls a long page to today once, when it opens |
| `PageNavigation` | Top line: contents, today, search, page name, previous/next page, cover, log out |
| `MonthTabs` | Twelve tabs on the fore-edge; months not opened are disabled and say why |
| `ContentsDrawer` | Full index: sections, months, weeks |
| `SaveIndicator` | Saving, Saved, Waiting to save, or Couldn't save with Retry |

### PageTurner contract

`<PageTurner index={n} mode="spread | single" renderPage={(i) => node} />`

When `index` changes, the outgoing and incoming pages are both rendered while the leaf turns; outgoing pages are `inert`. At rest only the visible pages are mounted. Because edits enter the store synchronously, pages can be unmounted and mounted at any moment without losing writing.

## Shared building blocks (`src/components`)

| Component | Responsibility | Used by |
| --- | --- | --- |
| `PageHeader` | Title, optional note and ornament | all pages |
| `TextLine`, `WritingArea` | Autosaving single and multi-line text bound to a value and `onChange` | all writing |
| `CheckList` | Add, edit, complete and delete list rows. Enter adds the next | tasks, goals, priorities, reminders, bucket list, reset |
| `listOf` | Everything a `CheckList` needs to work on one table | goals, priorities, reminders, bucket list |
| `DayTasks`, `TaskMove` | The tasks of a day; sending one to another day | week, Today, Sunday Reset |
| `BackupReminder` | A line when a new copy is due | Today, Sunday Reset |
| `Checkbox` | The hand-drawn tick | `CheckList` |
| `Dialog` | Native `<dialog>`: focus trap, Escape, labelled | entry forms |
| `Popover` | Small anchored palette | trackers |
| `Doodle`, `TitleDoodle`, `CornerDoodles` | Margin drawings, chosen by page | page headings, `Page` |
| `ConfirmButton` | Two-step delete, without a browser prompt | all deletes of written content |
| `RatingInput` | 1–5, keyboard operable, clearable | books, shows |
| `PhotoUploader` | Choose or drop files, resize, upload, progress and per-file errors | memories, vision board, covers |
| `StoredImage` | Resolves a storage path to a signed URL, with placeholder and retry | every picture |
| `CollagePage` | Positions pictures on a sheet. In its Arrange mode: drag, resize, rotate, bring to front, move to the facing page, keyboard nudge. Outside it, choosing a picture opens it, so nothing moves by accident | `MemoryCollage`, `VisionBoard` |
| `Loadable` | Loading and error states for a page's data | pages with data |
| `Sprig` | Botanical ornaments | decoration |

## Pages (`src/pages`)

| Component | Data | Notes |
| --- | --- | --- |
| `TitlePage`, `WelcomePage`, `LetterPage` | `journal_texts` | |
| `ContentsPage` | registry | |
| `TodayPage`, `TodayEvening` | `tasks`, `events`, `day_notes`, `sleep_records`, trackers, `gratitude_entries` | The page shown after login. Stores nothing of its own |
| `AtAGlancePage` | dates | Twelve small calendars |
| `YearlyGoalsPage` | `yearly_goals` | Takes three categories; used twice |
| `VisionBoard` | `vision_images` | Two sheets over a spread, more when needed |
| `BucketList` | `bucket_items` | Completion date |
| `ImportantDatesPage` | `events` | |
| `MonthlySection` | — | Function returning a month's pages, in order |
| `MonthCover` | `month_pages`, `config/months` | |
| `MonthlyCalendar` | `events` | Week links |
| `MonthlyGoals`, `MonthlyOutlook` | `month_items`, `month_pages` | |
| `HabitTracker` | `habits`, `habit_entries`, `day_entries`, `settings`, `mood_levels`, `health_levels` | Lays out one column per visible habit |
| `MoodTracker`, `HealthCell`, `AnxietyCell`, `WaterCell`, `CheckCell` | one cell each | Chosen by the habit's `kind`; `CheckCell` serves every added habit |
| `trackerMarks.ts` | the same | Turns an entry into its colour, number and name, for the tracker and Year in Pixels alike |
| `SleepTracker` | `sleep_records` | Grid plus `SleepEditor` |
| `BookLog`, `ShowLog` | `books`, `shows` | |
| `GratitudeJournal` | `gratitude_entries` | |
| `ReflectionPage` | `month_reflections` | Below `MonthRecap`, which sums up the month from its other pages |
| `WeeklySpread` | `tasks`, `events`, `day_notes`, `week_pages`, `week_items` | Left and right page |
| `DailyTaskList` | `tasks`, `day_notes` | One day |
| `YearInPixels` | as `HabitTracker`, and `sleep_records` | Read-only. All trackers side by side, or one large |
| `MemoryCollage` | `memories`, `memory_photos` | Month spread |
| `MemoriesCollection` | same | Whole year, chronological |
| `SundayReset`, `WeekReview` | `reset_items`, `reset_checks`, `tasks`, `week_items` | |
| `NotebookList`, `NotebookPage` | `notes` | `BrainDump` and general notes: one notebook, two kinds |
| `TrackerSettings` | `habits`, `settings`, `mood_levels`, `health_levels` | Add, rename, reorder, hide and remove; which parts pages show |
| `SearchPage` | all tables with writing | Reads the rows in memory |
| `RepeatingTasks` | `task_repeats` | |
| `BackupPage` | all | Export, restore, account |

## Data hooks (`src/data`)

```ts
useRows('tasks', [['task_date', 'gte', monday], ['task_date', 'lte', sunday]])
  // → { rows, status: 'loading' | 'ready' | 'error', reload }
store.save('tasks', key, patch, { typing: true })   // edit; typing waits for a pause
store.create('tasks', row)
store.remove('tasks', key)
store.flush()                                       // resolves when the queue is empty
useSaveState()                                // for the indicator
```

Components never call Supabase directly, except authentication and image upload.
