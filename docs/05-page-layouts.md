# 05 · Page layouts

L and R are the left and right page of a spread on wide screens. In single-page mode the same pages appear one after another in the same order.

## Before the book: cover and login

The closed book sits centred on the desk. Clicking it, or pressing Enter, brings up the bookplate login. After a successful login the cover swings open onto Today. If a session is already active, clicking opens the book straight away.

## Opening pages

| Spread | L | R |
| --- | --- | --- |
| 1 | **Title page** — 2027, editable subtitle, sprig | **Contents** — every section, linked |
| T | **Today** — last night's sleep, important dates, tasks, what is left from the past week, notes | **How today is going** — every visible tracker with one press each, gratitude |
| 2 | **Welcome** — editable long text | **2027 at a glance** — 12 mini calendars, 3 × 4 |
| 3 | **Yearly goals** — personal development, career, health and wellness | **Yearly goals** — financial goals, hobbies and interests, experiences |
| 4 | **Vision board** sheet 1 | **Vision board** sheet 2 |
| 5 | **Bucket list** | **Important dates** — grouped by month, with kind |
| 6 | **Letter to my future self** — ruled, long | **Year in Pixels** |

Today always shows the current day, which lasts until 3 in the morning (D23). In single-page mode its left page holds both halves and the right one is skipped.

The letter shares a spread with Year in Pixels, but each is a complete standalone page.

## A monthly section

The same for every month; January is the approved prototype.

| Spread | L | R |
| --- | --- | --- |
| M1 | **Month cover** — name, year, illustration, editable quote | **Calendar** — Monday to Sunday, week links |
| M2 | **Goals and priorities** | **Looking ahead** — things to look forward to, reminders, notes |
| M3 | **Habit tracker** | **Sleep tracker** |
| M4… | **Week** Monday–Thursday | **Week** Friday–Sunday |
| M-3 | **Books read** | **Shows and films** |
| M-2 | **Gratitude journal** | **Reflection** |
| M-1 | **Scrapbook** sheet 1 | **Scrapbook** sheet 2 |

A month has 12 pages plus two for each week filed under it (four or five), so 20 or 22 pages. The whole book has 276.

### Calendar

Seven columns, as many rows as the month needs. A leading column holds the week number and opens that week's spread. Days outside the month are left empty. Each day shows its number and up to two events, then "+n". Clicking a day opens a dialog with its events (add, edit, delete) and a link to that day's week.

### Habit tracker

Rows are days, 28 to 31 as needed. Columns are the visible habits, at first mood, anxiety, health, self-care, exercise, meditation, walk / outdoors and water. On phones, and with more than nine habits, their names stand upright. Below: the legends and the water target. Mood, anxiety, health and water open a small palette; the others cycle:

- Blank → done → partly → not done → blank

Habits, moods, health states, the anxiety scale and the water target are changed on the *Settings* page, linked from here.

### Year in Pixels

Opens with every tracker and sleep side by side, one row per month. Choosing one shows it large: 365 squares, a legend with counts, and each square leading to that day in its month. Hidden habits are left out until shown again.

### Sleep tracker

Rows are days; 24 columns run from 12 AM to 11 PM, with the total at the end of the row. A line of text explains that a row is the night you *woke from* on that date.

- Wide screens: clicking an hour toggles it. Clicking the date or total opens the editor.
- Narrow screens: the whole row opens the editor, whose 24 hour buttons are large enough to tap.
- Editor: fell asleep, woke up, live duration, hour buttons, clear.

Example: asleep 11 PM, awake 7 AM fills the 11 PM cell and the seven cells from 12 AM to 6 AM, 8 h in total.

### Books, and shows and films

Books: covers in a three-column shelf with title, author, rating and dates. Books without a cover get a typeset one. Shows: posters pinned at slight angles. "Add" and each entry open a dialog holding all fields and Delete.

### Gratitude

A writing box at the top, with date and an optional sticker (sun for joy, leaf for calm, heart for love, star for proud). Entries below, newest date first, editable in place.

### Reflection

At the top, the month in short: moods, average sleep, tasks done, habits and a few photographs, all read from the other pages. Then up to seven prompts, each with a ruled writing area that grows.

## A weekly spread

| L — Monday to Thursday | R — Friday to Sunday |
| --- | --- |
| Week number and dates, previous/next week | Friday |
| Weekly focus (one line) | Saturday |
| Priorities and important reminders, side by side | Sunday |
| Monday, Tuesday, Wednesday, Thursday | Weekly notes · Things to remember · Weekly reflection |

A day has its name, date, important dates, task list with an always-ready "add" line, a way to move each task to another day, and a small note beside the tasks (beneath them on phones). Today has a rose marker. Days outside 2027 show their month and year ("28 December 2026") in softer ink and work normally.

## After the months

| Spread | L | R |
| --- | --- | --- |
| B0 | **Search** — a word or several, newest first | **Repeating tasks** — by weekday or day of the month |
| B1 | **Memories of 2027** — chronological, first half | second half, with Add |
| B2 | **Sunday Reset** — the week's checklist | **Looking over the week** — unfinished tasks, next week's priorities |
| B3 | **Brain Dump** — list of notes | the open note |
| B4 | **Notes** — list | the open note |
| B5 | **Settings** — trackers, and what the pages ask | **Backup and account** |

B1 is a pair of pages that shows memories four at a time per page, with its own "earlier / later" control. Sunday Reset has its own week selector, initially the current week (or the nearest one that is open).

In single-page mode choosing a note on B3 or B4 turns to the writing page.

## Addresses

`/` cover · `/login` · `/journal/<slug>`, for example `contents`, `january`, `january-calendar`, `january-habits`, `january-sleep`, `week-1`, `week-1-weekend`, `year-in-pixels`, `memories`, `brain-dump`, `backup`.

## Navigation

| Action | How |
| --- | --- |
| Turn a page | Page edges, arrows, ←/→ or Page Up/Down, swipe |
| Today | The button beside Contents |
| Anything written | The search button, or Search in the contents |
| Any section | Contents drawer or contents page |
| Month | Tabs on the fore-edge, at a glance, or the drawer; ‹ › beside the calendar title |
| Week | ‹ › on the spread, calendar week numbers, or the drawer |
| Cover | "Close book" |

Arrow keys are ignored while typing, or while a dialog or tracker grid is in use.

## On paper

`/print` is not a page of the book. It lays out a month or the year on A5 for the browser's print window: title, welcome, goals, then each month with its trackers, weeks, books, films, gratitude, reflections and photographs, then Year in Pixels and the letter (D30). Printing waits until the photographs have loaded.
