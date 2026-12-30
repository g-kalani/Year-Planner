# 01 · Architecture

## Technology stack

| Concern | Choice | Notes |
| --- | --- | --- |
| UI | React 19, TypeScript (strict) | |
| Build | Vite | Static output, no server of our own |
| Styling | Tailwind CSS 4 plus a small set of component classes | Tokens defined once in `src/styles/index.css` |
| Motion | Framer Motion | Book opening and page turning |
| Page turn | Custom `PageTurner` | Replaces StPageFlip, see D1 in 00 |
| Routing | React Router | Every page has its own address |
| Data | Supabase PostgreSQL through `@supabase/supabase-js` | |
| Auth | Supabase Auth, email and password | Sign-ups disabled |
| Files | Supabase Storage, private bucket | Signed URLs |
| Archive | `fflate` | ZIP export with photographs |
| Tests | Vitest, Testing Library, Playwright | Against a local Supabase stack |
| Hosting | Vercel (static), GitHub | |

There is no custom backend. The browser talks directly to Supabase and **row level security is the security boundary**.

## System overview

```mermaid
flowchart LR
  subgraph Browser
    UI[Pages and components]
    Store[Journal store<br/>rows + save queue]
    UI -- read --> Store
    UI -- edit --> Store
  end
  subgraph Supabase
    Auth[Auth]
    REST[PostgREST]
    DB[(PostgreSQL + RLS)]
    ST[Storage<br/>private bucket]
    REST --> DB
    ST -. policies .-> DB
  end
  Vercel[Vercel static hosting] --> UI
  UI -- sign in --> Auth
  Store -- queries and writes with JWT --> REST
  UI -- upload / signed URLs --> ST
```

## Frontend structure

```
src/
  main.tsx, App.tsx          entry, routes, guards
  config/
    journal.ts               the year and the default subtitle
    sections.ts              parts of pages that can be left out
    months.ts                per-month theme: quote, illustration, doodles
  lib/
    dates.ts                 all calendar logic (pure)
    sleep.ts                 sleep timeline maths (pure)
    collage.ts               automatic placement (pure)
    images.ts                resize, upload, signed URLs
    repeats.ts               which days a repeating task falls on (pure)
    search.ts                finding words, and the page they are on (pure)
    zip.ts                   ZIP files written and read piece by piece
    backup.ts                export and restore
    supabase.ts              client
  data/
    schema.ts                row types and table keys
    store.ts                 journal store and save queue
    hooks.ts                 useRows, useRow, useTables, useSaveState
    tasks.ts                 tasks with the repeating ones filled in; moving them
    unsent.ts                the copy of unsent edits on this device
    auth.tsx                 session provider
  book/                      cover, login, open book, page turner, navigation
  components/                shared building blocks
  pages/
    registry.tsx           ordered list of every page in the book
    today/ opening/ month/ week/ extras/
  styles/index.css
supabase/
  config.jsonc, migrations/
tests/                       db, e2e
```

**Dependency rule:** `lib` knows nothing about React or the store; `data` knows nothing about pages; pages use both. Nothing imports from `pages` except the registry.

## The book as data

`pages/registry.tsx` builds one flat, ordered array of pages. Each has a slug, a title and a render function.

- Pages `2i` and `2i + 1` always form a spread, so the array length is always even.
- On a wide screen the route `/journal/<slug>` shows the spread containing that page. On a narrow one it shows only that page. The same link works on both.
- Monthly and weekly pages are produced by functions of a month or a week. The registry calls them for all twelve months; no page is copied.

## Authentication flow

```mermaid
sequenceDiagram
  actor Owner
  participant App
  participant Auth as Supabase Auth
  participant DB as PostgreSQL
  Owner->>App: visits any address
  App->>Auth: restore session
  alt no session
    App-->>Owner: closed cover
    Owner->>App: clicks the book, enters email and password
    App->>Auth: signInWithPassword
    Auth-->>App: session (JWT)
  end
  App->>DB: ensure_journal_defaults()
  App-->>Owner: book opens on today
  Note over Owner,App: Log out first writes any pending changes, then clears the session and all data in memory
```

- `RequireSession` wraps every `/journal` route. Without a session it redirects to the login, remembering the page asked for.
- Route guards are a convenience. The data is protected by RLS even if the guard is bypassed.
- The only keys in the frontend are the project URL and the publishable (anon) key, both public by design.

## Data flow and saving

The journal store holds rows per table, normalised by primary key.

```mermaid
flowchart LR
  E[Edit] --> L[Row changes in memory<br/>all pages redraw]
  L --> Q[Queue, merged per row]
  Q -- text: 600 ms after last key<br/>clicks: at once --> W[Write to PostgreSQL]
  W -- ok --> S[Saved]
  W -- network fault --> R[Keep, retry with back-off] --> W
  W -- rejected --> X[Keep on screen, show message and Retry]
```

Rules:

1. **Reads.** A page declares what it needs as a table plus conditions. The same conditions are sent to the server and applied to memory, so an edit made on one page is immediately visible on any other page that includes the row. This is how a January mood reaches Year in Pixels.
2. **Writes are patches.** Only changed columns are sent, so two devices editing different trackers on the same day do not overwrite each other. For the same column, the last write wins.
3. **Order is preserved.** Writes go out one at a time in the order made, so a photograph never arrives before the memory it belongs to. After a network fault the whole queue waits, new edits included, so none can overtake.
4. **Refreshes never clobber edits.** Data is re-read when the window regains focus; rows with unsent changes keep the local version.
5. **Leaving.** When the page is hidden, reloaded or closed, everything unsent goes out in one request that outlives the page. The database function `apply_writes` applies it in order, and repeating it is harmless. The browser asks before closing only when this cannot work: while offline, after a refused save, or with an unusually large amount unsent.
6. **Unsent edits are also kept on the device** (D24), in local storage, one entry per tab, and removed once the database has them. The next visit takes up what a closed tab left behind. A page that is closing cannot hear whether its last message arrived, so the message carries a number that `apply_writes` records in the same transaction. The next visit asks for that number first, and does not send an edit again that did arrive, because it could overwrite something newer from another device.
7. **Reads are paged** in blocks of 1000 rows, because PostgREST caps responses.

## Images

1. The browser decodes the file, resizes it to at most 2400 px, and encodes it as JPEG (PNG and WebP with transparency become WebP).
2. It is uploaded to `<user id>/<area>/<uuid>.<ext>` in the private `journal` bucket.
3. Its row, with natural dimensions and layout, is written to the database. If that fails the upload is removed.
4. Images are displayed through signed URLs, requested in batches, cached in memory and renewed before expiry.

HEIC files work where the browser can decode them (Safari). Elsewhere the uploader says so and suggests exporting as JPEG.

## Backup and restore

- **JSON**: every table, with a format version and the export date.
- **ZIP**: the same `journal.json` plus the photographs. It is written and read piece by piece, so a year of photographs never has to fit in memory at once.
- The date of the last ZIP is kept in `settings`. After two weeks, Today and Sunday Reset ask for a new one.
- **Restore** accepts either, re-homes rows to the signed-in account, and merges by primary key (D15).

## Error handling

| Situation | Behaviour |
| --- | --- |
| Page data cannot be read | A quiet note on that page with "Try again". Editing on that page is held back so an empty view cannot be mistaken for an empty record. |
| Save fails, network | Automatic retry; indicator reads "Waiting to save" |
| Save rejected | Message naming the problem, with Retry |
| Upload fails | Message per file; other files continue |
| Session expired | Return to login; unsent changes trigger the leave warning |
| Missing configuration | A plain setup message instead of a blank page |
| Unexpected render error | Error boundary with a way back to the contents page |

## Deployment architecture

```mermaid
flowchart LR
  Dev[Local: Vite + Supabase in Docker] -- git push --> GH[GitHub]
  GH -- automatic build --> V[Vercel]
  Dev -- supabase db push --remote --> SB[(Supabase project)]
  V -. publishable key .-> SB
```

Vercel serves static files, rewrites unknown paths to `index.html`, and sets security headers including a content security policy. Details in [08-deployment-guide.md](08-deployment-guide.md).

## The demo journal

`src/demo/mode.ts` holds the published login and whether this tab is showing the demo. While it is:

- the store reads and writes `src/demo/backend.ts`, which is plain memory filled from `sample.ts`, instead of Supabase;
- pictures are drawn by `paintings.ts`, and added ones stay in the tab;
- today is always 14 January 2027, in the middle of the sample entries;
- sign-ins in other tabs are ignored, and nothing is kept on the device;
- export, restore and password change are not offered.

A reload keeps the demo open but starts its entries afresh. The browser tests check that the demo sends no request to the database.

## Opening without a connection

- **The program.** `src/offline/sw.js` is a service worker. The build (`vite.config.ts`) gives it the list of files to keep. Pages come from the network if it answers within four seconds, otherwise from the device. A new version takes over once every tab of the old one is closed.
- **The entries** (D28). `src/data/deviceCopy.ts` wraps the database backend. Everything read or written is noted in IndexedDB too, and the whole journal is copied again shortly after each visit begins. If the database cannot be reached, reads come from the copy.
- **The login.** A login that lapsed while offline cannot be renewed. The copy opens regardless, since it exists only until its owner logs out, and the login is renewed when a connection returns.
- **Edits** wait in the ordinary queue. An edit left by an earlier page that may or may not have arrived is marked `doubt`, and looked up before it is sent.

## Weekly backups

`src/data/autoBackup.ts` writes the same ZIP as the export into a folder chosen once, half a minute into a visit, when seven days have passed. The browser may ask for permission again after a restart; the Today page then shows *Save it now*. It keeps its four newest files and touches nothing else in the folder.
