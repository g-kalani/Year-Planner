# 2027: A Year of Becoming

**[Open the live demo](https://year-planner-one.vercel.app)** and choose *Try the demo* on the cover. No account needed.

A private digital journal and planner for the year 2027 that looks and behaves like a paper book. You open the cover, turn the pages, tick off the day's tasks, colour in your habits and stick in photographs. Everything you write is saved to a real database.

It is a personal project for its owner and a few friends. Each person has a private journal of their own, and there is no public sign-up.

I decided what it should do and how it should feel, and built it with [Claude Code](https://claude.com/claude-code), an AI coding assistant that wrote the code with me.

![The closed journal: a terracotta cover with a gold sprig and the title 2027](docs/screenshots/cover.jpg)

The book opens at **Today**: last night's sleep, the day's tasks and dates, every tracker and a line of gratitude, all in one place.

![The Today page: tasks, tasks left from earlier days and notes on the left, trackers and gratitude on the right](docs/screenshots/today.jpg)

## Try the demo

Open the [live site](https://year-planner-one.vercel.app) and choose **Try the demo** on the cover. The login page takes these details as well:

| Email | Password |
| --- | --- |
| `demo@example.com` | `demo-2027` |

The demo is a sample journal with invented entries. Change whatever you like: nothing is saved, and reloading the page starts it afresh. In the demo it is always **14 January 2027**, so that there are filled-in days to look back on and plans still to come. A real journal opens on the actual date.

## A look inside

These screenshots come from the demo, so the people, entries and pictures are sample data.

### Plan the week

Each of the 53 weeks is a two-page spread, Monday to Sunday, with tasks, important dates and notes for each day, plus a focus, priorities, reminders and a short look back.

![Week 3 open across two pages, with today marked, a birthday and a repeating task](docs/screenshots/week.jpg)

### Track habits and sleep

Mood, anxiety, health, self-care, exercise, meditation, time outdoors and water share one hand-coloured grid. You can rename, reorder or hide habits, or add your own. Sleep has its own 24-hour timeline, which fills in from the times you fell asleep and woke up.

![The habit tracker on the left page and the sleep timeline on the right](docs/screenshots/trackers.jpg)

### See the whole year

Year in Pixels shows every tracker with one small square per day. It reads the same entries as the monthly pages, so nothing is entered twice, and clicking a square in the larger view opens that day.

![Year in Pixels, with a small grid for each tracker](docs/screenshots/year-in-pixels.jpg)

### Keep the memories

Photographs arrange themselves into a scrapbook for each month. You can then move, resize and rotate them, and adding new ones never disturbs the old.

![The January scrapbook, with photographs taped and pinned to the page](docs/screenshots/scrapbook.jpg)

### Every month, the same chapters

| Calendar and cover | Books and films |
| --- | --- |
| ![The May cover and calendar](docs/screenshots/month.jpg) | ![Books read, and shows and films watched](docs/screenshots/books-and-films.jpg) |
| **Gratitude and reflection** | **Vision board, for the whole year** |
| ![A gratitude journal beside the monthly reflection, which begins with a recap of the month](docs/screenshots/gratitude-and-reflection.jpg) | ![A collage of pictures on the vision board](docs/screenshots/vision-board.jpg) |

There are also monthly and yearly goals, a bucket list, important dates, a letter to your future self, a weekly Sunday Reset checklist, a Brain Dump and general notes.

### Made for every day

- **Start at Today.** Fill in the whole day on one page instead of turning to several. Until 3 in the morning it is still the same day, for late-night writing.
- **Unfinished tasks are not lost.** Those from the past seven days wait on Today, and any task can be moved to another day.
- **Repeating tasks** appear by themselves on the weekdays you choose.
- **Search** everything you have written.
- **A recap of the month** sits beside the monthly reflection: moods, average sleep, tasks done, habits and photographs, so you need not write from memory.
- **Leave out what you don't use.** Notes, reminders and reflection questions can be hidden, as habits can.

### Yours to keep

- **Write without internet.** Switch it on for a device of your own, and the journal opens and saves there without a connection, then sends your changes later.
- **Weekly backups.** Choose a folder once, and Chrome or Edge on a computer saves a full copy there every week the journal is opened. Otherwise the journal reminds you to make one.
- **Print it.** Turn a month or the whole year into a paper book or a PDF.
- **Change your password** in the journal itself.

### On a phone

Small screens show one page at a time, and you swipe to turn it.

![The cover, Today, habit tracker and week on a phone](docs/screenshots/phone.jpg)

## Run it on your computer

You need [Node.js](https://nodejs.org) 22 or newer and [Docker Desktop](https://www.docker.com/products/docker-desktop/), which must be running.

```bash
npm install
npm run db:start       # starts a local database; the first run downloads it
npm run local:setup    # creates your login and prints it
npm run dev            # then open http://localhost:5173
```

To look around a journal that already has something in it, use the demo details on the login page.

> `npm run db:reset` erases the local journal. Use `npm run db:stop` to simply stop the database.

## Put it online

The journal runs on the free plans of [Supabase](https://supabase.com) (database, login and photographs) and [Vercel](https://vercel.com) (the website). In short:

1. Create a Supabase project and apply the database structure with `npx supabase db push --remote`.
2. Turn off public sign-ups in Supabase, then add yourself as a user with a new, strong password.
3. Import the repository in Vercel and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.

The [deployment guide](docs/08-deployment-guide.md) has every step, and explains how to add friends, check the result and make backups. After that, each push to `main` updates the site.

> Never put the Supabase secret or service role key in Vercel or in this repository. The journal does not need it.

## How it works

| Part | Built with |
| --- | --- |
| Interface | React, TypeScript, Vite, Tailwind CSS |
| Page turning | Framer Motion |
| Database, login, photo storage | Supabase (PostgreSQL) |
| Tests | Vitest, Testing Library, Playwright |

- **The book is a list of pages.** All twelve months come from the same components, and calendars, weeks and trackers are worked out from the date.
- **Saving is automatic.** Edits appear at once and are sent to the database in order. If the connection drops, they are kept on your device and sent later, even if the tab was closed.
- **Entries are private.** Row Level Security limits every table and photograph to the signed-in owner. Whoever runs the database can still read it: entries are not end-to-end encrypted.
- **You can take your data with you.** The journal exports to JSON, or to a ZIP with photographs, and can be restored from either.

```text
src/book         cover, login, page turning, contents
src/pages        the pages themselves: today, opening, month, week, extras
src/components   shared pieces: checklists, collage, doodles
src/data         saving, loading and login
src/offline      keeps the program on the device
src/demo         the demo journal and its sample entries
src/lib          dates, sleep, collage and backup logic
supabase         database structure and access rules
tests            unit, database and browser tests
docs             design and planning documents
```

`node scripts/readme-screenshots.mjs` takes the pictures on this page and the link preview again, while `npm run dev` is running.

## Tests

```bash
npm run lint         # common mistakes
npm test             # logic and components
npm run test:db      # database rules and privacy
npm run test:e2e     # the whole app in a browser
```

GitHub runs all of them on every push to `main`. The last two need the local database running, and the browser tests also need Google Chrome.

## Good to know

- It covers 2027 only and accounts are added by hand.
- It needs a connection to open, unless *Open without internet on this device* is switched on under *Backup and account*. Photographs always need one.
- It can be added to a phone's home screen.
- Photographs are reduced to 2400 px on the long side, so keep your originals.
- It has been tested in Chrome, with phone and tablet sizes simulated.

## More detail

- [Project overview and design decisions](docs/00-project-overview.md)
- [Architecture](docs/01-architecture.md)
- [Database](docs/02-database-schema.md)
- [Design system](docs/03-design-system.md)
- [Deployment and backups](docs/08-deployment-guide.md)
- [Progress and known limitations](docs/09-progress-tracker.md)
