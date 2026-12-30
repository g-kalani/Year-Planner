# 06 · Development roadmap

```mermaid
flowchart LR
  P0[0 Documentation] --> P1[1 Foundation] --> P2[2 January] --> P3[3 Journal features] --> P4[4 January QA] --> G{Owner approves<br/>January?}
  G -- revisions --> P4
  G -- explicit yes --> P5[5 February–December] --> P6[6 Final testing and deployment]
```

A phase is finished when its acceptance criteria have been **tested**, not when its pages look right. The progress tracker is updated at the end of each.

## Phase 0 — Documentation

- **Objective:** a specification detailed enough to build from.
- **Deliverables:** documents 00–09, checked against each other.
- **Acceptance:** every feature in the brief appears in 05 and 09; ambiguities are recorded in 00.

## Phase 1 — Foundation

- **Objectives:** a book you can open, privately, and leaf through.
- **Features:** project setup, tokens, fonts, cover, login, logout, route protection, page turning, navigation, responsive modes, journal store with autosave.
- **Dependencies:** Phase 0.
- **Components:** everything in `book/`, the shared text and list components.
- **Database:** complete schema, RLS and storage policies; default content.
- **Acceptance:** login works with the right password and fails with a wrong one; signed-out visits are redirected; the book opens; pages turn by all four methods; design matches 03.
- **Testing:** date logic and store unit tests; RLS tests with two users; auth and navigation end to end.
- **Deliverables:** running app with opening pages.

## Phase 2 — January planner

- **Objectives:** the approval prototype, complete and persistent.
- **Features:** M1–M3, five weekly spreads, books, shows, gratitude, reflection.
- **Dependencies:** Phase 1.
- **Components:** `pages/month`, `pages/week`, `Dialog`, `Popover`, `RatingInput`, `PhotoUploader`.
- **Database:** `tasks`, `day_notes`, `week_*`, `month_*`, `day_entries`, `sleep_records`, `books`, `shows`, `gratitude_entries`, `events`.
- **Acceptance:** everything can be added, edited, cleared or deleted and survives reload and logout; 31 tracker rows; 28–31 December 2026 appear in week 1 but in no January tracker; 11 PM to 7 AM gives 8 h.
- **Testing:** sleep unit tests; tracker and checklist component tests; persistence end to end.
- **Deliverables:** complete January section.

## Phase 3 — Additional journal features

- **Objectives:** the year-long pages.
- **Features:** Year in Pixels, scrapbook, uploads, automatic and manual collage, vision board, bucket list, Sunday Reset, Brain Dump, notes, settings, backup.
- **Dependencies:** Phase 2, for mood data.
- **Components:** `Collage`, `StoredImage`, `pages/extras`.
- **Database:** `memories`, `memory_photos`, `vision_images`, `reset_*`, `notes`; the storage bucket.
- **Acceptance:** setting, changing and clearing a January mood is reflected in Year in Pixels; adding photographs leaves earlier positions unchanged; reset ticks are separate per week; an export restores into an empty account.
- **Testing:** collage unit tests; mood sync, upload, layout and restore end to end.
- **Deliverables:** all year pages working.

## Phase 4 — January integration and quality assurance

- **Objectives:** find and fix what the phases missed.
- **Work:** full test run; visual check of every page at desktop, tablet and phone sizes; keyboard and contrast checks; production build and headers.
- **Acceptance:** all tests pass; no known defect that loses data or blocks a feature.
- **Deliverables:** screenshots, testing instructions, list of limitations.

## Approval gate

Development **stops** here. Silence, a new conversation or a finished task is not approval. Requested revisions are made and shown again until the owner explicitly approves January.

The owner approved January on 30 December 2026, and the code that kept the other months closed was removed.

## Phase 5 — February–December

- **Objectives:** eleven more chapters of the same book.
- **Work:** open the months, add each month's quote and illustration, and review long months (May and August have six weekly rows). No layout, type or colour changes.
- **Dependencies:** explicit approval.
- **Components and database:** nothing new.
- **Acceptance:** every date of 2027 appears exactly once in the trackers and once in the weekly spreads; 53 weeks; weeks spanning months are filed once (D4); all 365 pixels link to their month.
- **Testing:** the date tests across all months; every kind of entry written, stored and reloaded in each of the twelve months; every page opened; a completely filled year.
- **Deliverables:** complete year.

## Phase 6 — Final testing and deployment

- **Objectives:** a dependable private site.
- **Work:** full regression, production Supabase and Vercel, backup and restore rehearsal against production.
- **Acceptance:** all tests pass; sign-ups are confirmed disabled in production; a second account cannot read anything.
- **Deliverables:** the live site and an updated deployment guide.

> Because 2027 begins before Phase 6 would normally run, the journal should go online first and be rehearsed there straight after, following document 08.
