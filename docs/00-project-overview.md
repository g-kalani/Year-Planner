# 00 · Project overview

## Product vision

*2027 — A Year of Becoming* is a private digital journal for one person, covering 1 January to 31 December 2027. It should feel like opening a well-made paper journal each morning: plan the day, colour a tracker, stick in a photograph, write a few lines. By the end of the year it is a complete personal archive.

It is **a journal first and a productivity tool second**. When the two pull in different directions, the journal wins.

## Target use case

| When | What happens |
| --- | --- |
| Every morning | Open the book at Today, record last night's sleep, tick or add tasks |
| During the day | Tick tasks, add a glass of water, jot something in Brain Dump (often on a phone) |
| Evening | On the same page: mood, anxiety, habits and a gratitude entry |
| Sunday | Sunday Reset, move what is unfinished, then plan next week's priorities |
| Month end | Monthly reflection, finish the photo spread |
| Any time | Look back at Year in Pixels, memories, books and shows |

## Design philosophy

1. **Paper, not dashboard.** Pages are composed like stationery: rules, margins, captions. No card grids, no charts-for-the-sake-of-charts.
2. **The book serves the writing.** The page turn is short and never blocks input; every page is also reachable directly.
3. **Nothing needs a Save button.** Writing is saved as you go and the page says so quietly.
4. **Enter things once.** One entry feeds both the tracker and Year in Pixels. One event feeds both Important Dates and the calendar.
5. **The past stays editable.** There are no locked days.

## Scope

### In scope

Opening pages · 12 monthly sections · 53 weekly spreads · Year in Pixels · Memories scrapbook · Vision board · Bucket list · Sunday Reset · Brain Dump · General notes · private login · autosave · backup and restore.

### Out of scope

Sharing one journal between people, public registration, notifications and email, calendar integrations, years other than 2027, native mobile apps.

### Approval gate

January was built first, revised once, and approved by the owner on 30 December 2026. February–December then opened in the same design. See [06-development-roadmap.md](06-development-roadmap.md).

## Functional requirements

| ID | Requirement | Detailed in |
| --- | --- | --- |
| F1 | Closed cover → login → book opens → today | 01, 05 |
| F2 | Two-page spread on wide screens, one page on narrow ones; page turning by edge click, buttons, keyboard and swipe | 03, 04 |
| F3 | Opening pages: title, welcome, at a glance, yearly goals, vision board, bucket list, important dates, letter | 05 |
| F4 | Monthly pages: cover, calendar, goals and intentions, habit tracker, sleep tracker, books, shows and films, gratitude, reflection, scrapbook | 05 |
| F5 | Weekly spreads Mon–Thu / Fri–Sun with unlimited tasks, notes, focus, priorities, reminders, things to remember, reflection | 05 |
| F6 | Mood, anxiety, health, self-care, exercise, meditation, walk / outdoors and water trackers, plus any habit the owner adds; all can be renamed, reordered or hidden | 02, 05 |
| F7 | 24-hour sleep timeline with automatic fill, duration and hand adjustment | 02, 05 |
| F8 | Year in Pixels for every tracker and for hours of sleep, derived from the monthly entries, with no storage of its own | 02 |
| F9 | Scrapbook with automatic collage, stable saved positions, drag, resize and rotate | 02, 04 |
| F10 | Sunday Reset with custom items and per-week completion | 02, 05 |
| F11 | Brain Dump and General Notes | 05 |
| F12 | Autosave with a subtle state indicator, retry and error messages | 01 |
| F13 | JSON export, ZIP export with photographs, restore | 01, 08 |
| F14 | Accounts added by the owner, each with a separate journal; password change; protected routes, row level security, private images | 01, 02 |
| F15 | Today: sleep, tasks, dates, trackers and gratitude of the current day in one place | 05 |
| F16 | Moving unfinished tasks to another day, and tasks that repeat | 02, 05 |
| F17 | Search across everything written | 05 |
| F18 | Parts of the weekly and monthly pages can be left out | 02, 05 |
| F19 | A public demo with sample entries, in which nothing is saved | 01 |
| F20 | Opening without a connection, where the owner switched it on | 01 |
| F21 | A weekly full backup into a chosen folder | 01, 08 |
| F22 | A month or the year laid out for paper or PDF | 05 |

## Non-functional requirements

| Area | Target |
| --- | --- |
| Reliability | An edit is shown immediately and reaches the database within about a second. Closing the tab with unsaved work triggers a warning. Failed saves are retried and never silently dropped. |
| Integrity | Natural keys prevent duplicates (one tracker row per date, one sleep row per date). |
| Security | Every table and storage object is owner-only. No secret ever ships to the browser. |
| Accessibility | Body text contrast of at least 4.5:1, full keyboard operation, visible focus, state never conveyed by colour alone, reduced-motion support. |
| Responsiveness | Usable from 360 px wide phones to large desktops. |
| Performance | Only the visible spread is mounted; photographs are resized before upload. |
| Cost | Runs within the Vercel and Supabase free tiers for personal use. |
| Maintainability | Months and weeks are data-driven. One component per page type, no per-month copies. |

## Decisions on ambiguous points

These were unclear, conflicting or missing in the brief. Each is resolved here and applied in every other document.

| # | Question | Decision |
| --- | --- | --- |
| D1 | StPageFlip, or another page turn? | A small custom page turn built with Framer Motion. StPageFlip takes ownership of the page DOM and captures pointer drags, which conflicts with text fields, tracker cells and draggable photographs. |
| D2 | Do January's weeks touch February? | No. 1 January 2027 is a Friday and 31 January is a Sunday, so January has five weeks: 28 Dec–3 Jan through 25–31 Jan. Only December 2026 dates spill in. |
| D3 | Can the December 2026 and January 2028 days in the edge weeks be used? | Yes, for tasks and notes, stored under their true dates and labelled with their own month. They never appear in trackers, the monthly calendar's own dates, or Year in Pixels. |
| D4 | A week that spans two months appears where? | Once in the book, filed under the month of its Monday (week 1 is filed under January). Both months' calendars link to it. |
| D5 | Which day does a night's sleep belong to? | The day you **woke up**. It is filled in the morning, and it keeps the night of 31 December 2026 inside 2027. The row wraps: 11 PM at the right-hand end is the previous evening. |
| D6 | What if sleep hours are adjusted by hand? | Minutes are stored per hour, and the total is always the sum of what is highlighted. Changing the times again refills the row. |
| D7 | Editable cover subtitle, but the cover is shown before login? | Before login the cover shows the default subtitle, because private data cannot be read. After login it shows the edited one. |
| D8 | Trackers: cycle or pick? | Mood, anxiety, health and water open a small palette, which also has Clear. Cycling through five or more states makes mistakes likely. Every other habit cycles on click: done, partly, not done, blank. |
| D9 | Where does a scrapbook photo's date default, if today is outside 2027? | To the nearest date in 2027. |
| D10 | Scrapbook pages fill up | A month gains further "leaves" inside its spread. Existing photographs are never moved to make room. |
| D11 | Original photographs | Resized to at most 2400 px on the long edge before upload, to stay inside the 1 GB free tier. The journal is not a backup of camera originals. |
| D12 | Water targets change over time | The target in force is stamped on each day's row, so past days keep their meaning. |
| D13 | Deleting a mood level that is in use | Refused, with an explanation. It can be renamed or recoloured instead. |
| D14 | Buttons for months not approved yet | Were shown disabled until January was approved. All months are now open. |
| D15 | Restore semantics | Merge: rows in the backup overwrite rows with the same key; nothing else is deleted. |
| D16 | Water in glasses (owner's review) | Whole glasses, with a daily target in glasses. The size of a glass is not asked. |
| D17 | Health states (owner's review) | A palette like mood: well, tired, sick, in pain, energetic, all editable. The former done / partly / not done marks have no counterpart and were not carried over. |
| D18 | Removing a habit that has entries | Refused; it can be hidden instead, which keeps its history. The four built-in kinds (mood, anxiety, health, water) can only be hidden. |
| D19 | Sleep in Year in Pixels | Shown to the nearest hour, with the exact time in the tooltip. The square belongs to the day of waking (D5). |
| D20 | Colours and doodles (owner's review) | The six original colours were made a little fresher, and honey, water blue and lavender added. Doodles sit beside titles and in space a page has left over, never where something is written. |
| D21 | What differs between months? | Only the cover drawing, its default quote and a few doodles, set in `src/config/months.ts`. Layout, type and colours are identical. |
| D22 | Date offered for a photograph added from a month's scrapbook | Today, or the nearest day of that month, so the picture appears on the page it was added from. |
| D23 | When does a day end? | At 3 in the morning. Until then "today" is still the evening before, so a late entry lands on the day it is about. |
| D24 | Is unsent writing kept on the device? | Yes, in local storage, and only until the database has it. This changed an earlier rule against storing journal content locally: losing writing was judged worse than a short-lived copy on the owner's own device. Logging out leaves none behind. |
| D25 | Hiding a section that has writing in it | It stays visible on the pages where something is written, and disappears from the rest. |
| D28 | Are entries kept on the device for offline use? | Only where the owner switches it on, because it is a readable copy of the whole journal. Off by default. Logging out, or someone else signing in, removes it. The program itself, which holds no entries, is always kept. |
| D29 | Where do automatic backups go? | Into a folder on the owner's computer. The same Supabase project would be lost together with the journal, and the code repository may be public. |
| D30 | What does the printed year leave out? | Buttons, empty days, weeks and months, repeating tasks that were never ticked, and the Brain Dump and Notes unless asked for. |
| D27 | Is the demo an account? | No. Its details are published, and a real account could then be taken over (by changing its password) or filled up by calling the database directly. The login page recognises the details itself and opens sample entries kept in the memory of the tab. |
| D26 | Repeating tasks | A rule, not copies. A day becomes a row only when it is ticked, edited, moved or removed. To change the days, stop one and add another, so the past stays as it was. |
