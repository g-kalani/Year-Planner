# 07 · Testing strategy

A feature is marked completed in document 09 only after a test or a recorded manual check has exercised it against a real database.

## Layers

| Layer | Tool | Runs against | Command |
| --- | --- | --- | --- |
| Types | `tsc` | — | `npm run typecheck` |
| Lint | `oxlint` | — | `npm run lint` |
| Unit and component | Vitest, Testing Library | jsdom, fake backend | `npm test` |
| Database | Vitest | local Supabase | `npm run test:db` |
| End to end | Playwright with installed Chrome | production build + local Supabase | `npm run test:e2e` |

On GitHub, `.github/workflows/ci.yml` runs all of them on every push to `main` and every pull request, against a throwaway database inside the runner.

The database is never mocked in the last two layers. Each end-to-end test creates its own throwaway user, so tests run in parallel without touching each other or the owner's local journal. These suites refuse to run against anything but a local address. The preview server sends the headers from `vercel.json`, so the end-to-end tests run under the production content security policy.

## Unit tests

**Dates and calendar**
- 2027 has 365 days and 53 Monday–Sunday weeks covering every date exactly once.
- 1 January 2027 is a Friday; January's weeks are 28 Dec–3 Jan to 25–31 Jan.
- Month grids are correct for all 12 months.
- Results do not depend on the computer's time zone.
- "Today" is detected only inside the journal's range.

**Sleep**
- 11 PM–7 AM is 8 h, in the right eight cells. Half hours and quarter hours. Sleep starting after midnight. Naps. Equal times are refused. Manual changes alter the total.

**Collage**
- New pictures never change existing ones. Everything stays on the page. A full sheet leads to a new one. Sizes and angles vary.

**Store**
- Edits show at once; typing is merged into one write; order is kept; network errors retry; rejected writes surface; refresh does not overwrite unsent edits; paging beyond 1000 rows. New edits never overtake ones waiting after a network fault. Unsent edits are handed to the device and taken up again.

**Repeats, search and ZIP**
- Repeating tasks fall on the right days, once each, also in short months. Search ignores capitals and accents and leads to the right page. ZIP files can be read by other programs, and those from earlier versions and damaged ones are handled.

**Registry**
- Even page count, unique addresses, twelve months of the same shape, 53 weeks in order, a drawing for each month.

## Component tests

Checklist (add, edit, complete, delete, Enter), habit cell cycles, mood palette, sleep editor.

## Database tests

- Every table has RLS enabled with an owner policy.
- A second user, and an anonymous client, can neither read nor write the owner's rows or files.
- Duplicate day rows are impossible; dates outside range, non-Monday weeks and invalid values are rejected.
- A mood in use cannot be deleted; deleting a memory removes its photographs.
- Default content is created once and does not return after removal.
- Public sign-up is refused.

## End-to-end tests

| Area | Checks |
| --- | --- |
| Authentication | Wrong password, right password, redirect when signed out, return to the requested page, logout |
| Navigation | Edges, buttons, keys, swipe, month tab, calendar to week, week to week, the first and last week, every month from the tabs and Contents, every page of the book |
| Weekly | Tasks added, edited, ticked, deleted; notes; December dates; persistence after reload and after logout |
| Trackers | Every kind; adding, hiding, reordering and removing habits; persistence |
| Pixel sync | Every tracker and sleep reach Year in Pixels; change and clear a mood; click a pixel to return to its day and habit |
| Sleep | Times fill cells; hand adjustment; persistence |
| Logs | Books with a cover, shows with a poster, gratitude, reflection |
| Pictures | Multiple upload, saved position after a drag, earlier positions unchanged by a later upload, edit, delete |
| Everyday | A whole day on Today, before and during 2027; moving tasks; repeating tasks; search; hidden sections; the backup reminder; phone layout |
| Extras | Goals, bucket list, events, reset per week, notes |
| Backup | Export, then restore into an empty account |
| Every month | For each of the twelve: calendar, goals, trackers, sleep, tasks, books, shows, gratitude, reflection and a photograph are entered, checked in the database under the right date, reloaded, and found in Year in Pixels, Important dates and Memories |
| Full year | 365 days of every tracker and task load completely and quickly, and are all in the export |
| Resilience | Going offline while editing, then reconnecting; reloading or closing the page straight after writing, with a line half typed; closing the tab offline; an edit that arrived unheard is not sent twice |

## Responsive checks

`scripts/demo-account.mjs` fills a separate local account with a lived-in January, and `scripts/screens.mjs` captures pages from it. Representative pages are captured at 1440 × 900, 1280 × 720, 820 × 1180 and 390 × 844, checked automatically for horizontal overflow and reviewed by eye. An end-to-end test additionally opens every page on a wide screen and checks for errors and overflow.

## Accessibility checks

Keyboard-only use of the trackers and dialogs, visible focus, names on every control, contrast of text. `scripts/a11y.mjs` tabs through eighteen pages and reports any control that cannot be reached, has no name or shows no focus, and any text below 4.5:1 (3:1 when large).
