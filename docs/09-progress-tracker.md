# 09 · Progress tracker

Statuses: **Not started** · **In progress** · **Needs review** (built, but not fully tested or waiting for the owner) · **Completed** (built and tested).

Last updated: 30 December 2026, after January was approved and February–December were built.

## Phases

| Phase | Status |
| --- | --- |
| 0 Documentation | Completed |
| 1 Foundation | Completed |
| 2 January planner | Completed |
| 3 Additional journal features | Completed |
| 4 January integration and QA | Completed |
| 4a First review round: glasses, health states, own habits, Year in Pixels for all, colours, doodles | Completed |
| **Approval gate** | **Approved by the owner, 30 December 2026** |
| 5 February–December | Completed |
| 6 Final testing and deployment | In progress: tested locally; going online needs the owner's accounts |

## Phase 1 — Foundation

| Feature | Status |
| --- | --- |
| Project setup and folder structure | Completed |
| Design tokens, fonts, paper texture | Completed |
| Database schema, RLS, storage policies | Completed |
| Journal store, autosave, save indicator | Completed |
| Book cover and opening animation | Completed |
| Login, logout, protected routes | Completed |
| Open book, spine, page edges | Completed |
| Page turning: edges, buttons, keyboard, swipe | Completed |
| Contents drawer, month tabs, page numbers | Completed |
| Responsive modes | Completed |
| Title page with editable subtitle | Completed |
| Contents page | Completed |
| Welcome | Completed |
| 2027 at a glance | Completed |
| Yearly goals | Completed |
| Important dates | Completed |
| Letter to my future self | Completed |

## Phase 2 — January planner

| Feature | Status |
| --- | --- |
| Month cover with editable quote | Completed |
| Calendar with events and week links | Completed |
| Goals and priorities | Completed |
| Looking ahead: look forward, reminders, notes | Completed |
| Mood tracker | Completed |
| Anxiety tracker | Completed |
| Health tracker | Completed |
| Self-care tracker | Completed |
| Exercise tracker | Completed |
| Meditation and walk / outdoors trackers | Completed |
| Adding, renaming, reordering and hiding habits | Completed |
| Water tracker | Completed |
| Configurable scales and target | Completed |
| Sleep tracker | Completed |
| Weekly spreads, five weeks | Completed |
| Daily tasks and notes | Completed |
| Focus, priorities, reminders | Completed |
| Weekly notes, things to remember, reflection | Completed |
| Week navigation | Completed |
| Books read | Completed |
| Shows and films | Completed |
| Gratitude journal | Completed |
| Monthly reflection | Completed |

## Phase 3 — Additional journal features

| Feature | Status |
| --- | --- |
| Year in Pixels for every tracker and sleep, synchronised | Completed |
| Photo upload, single and multiple | Completed |
| Automatic collage | Completed |
| Manual move, resize, rotate | Completed |
| January scrapbook spread | Completed |
| Memories of 2027 collection and large view | Completed |
| Vision board | Completed |
| Bucket list | Completed |
| Sunday Reset | Completed |
| Brain Dump | Completed |
| General notes | Completed |
| JSON export | Completed |
| ZIP export with photographs | Completed |
| Restore | Completed |

## Phase 4 — January QA

| Check | Status |
| --- | --- |
| Unit and component tests | Completed |
| Database and RLS tests | Completed |
| End-to-end tests | Completed |
| Visual review at four sizes | Completed |
| Keyboard and contrast review | Completed |

## Phase 5 — February–December

| Feature | Status |
| --- | --- |
| Eleven month sections from the January components | Completed |
| Cover drawing, quote and doodles for each month | Completed |
| Weeks 6–53 | Completed |
| Navigation across the year; Contents by month | Completed |
| Year in Pixels linked to every month | Completed |
| Scrapbook spread for every month | Completed |
| Every kind of entry tested in every month | Completed |

## Everyday improvements

| Feature | Status |
| --- | --- |
| Today page, and the book opening at it | Completed |
| Moving unfinished tasks; repeating tasks | Completed |
| Important dates in the weekly pages | Completed |
| Pages opening at today; the day lasting until 3 AM | Completed |
| Sections that can be hidden | Completed |
| The month in short above the reflection | Completed |
| Search | Completed |
| Save order after a network fault; safe-keeping on the closed cover | Completed |
| Unsent edits kept on the device | Completed |
| Backup reminder; ZIP written and read in pieces | Completed |
| Public demo that saves nothing | Completed |
| Password change in the app | Completed |
| Opening without a connection | Completed |
| Weekly backup into a folder | Completed |
| Printing a month or the year | Completed |
| Email: reminders and password reset | Put off by the owner |
| Home-screen installation | Built; needs a check on a real phone once online |
| Automatic checks on GitHub, linter | Completed |

## Phase 6 — Final testing and deployment

| Step | Status |
| --- | --- |
| Full test run on the local database | Completed |
| Supabase and Vercel projects | Not started |
| Sign-ups confirmed closed in production | Not started |
| Backup and restore rehearsed in production | Not started |

## Known limitations

- Sign-ups are disabled for the local database by configuration. In production this is a dashboard setting and must be done by hand (document 08, step 2.3).
- Not yet deployed. Tested in Chrome only, with phone and tablet sizes emulated.
- Opening without a connection has to be switched on for each device, and does not include photographs.
- Weekly backups are made only while the journal is open, in Chrome or Edge on a computer.
- An edit made offline that is sent days later still wins over a newer one to the same field from another device.
- HEIC photographs open only in browsers that can decode them, such as Safari.
- Photographs are stored at up to 2400 px, not at original size.
- If the same field is edited on two devices at once, the later save wins.
