# 2027: A Year of Becoming

A private digital journal and planner for the year 2027 that looks and behaves like a paper book. You open the cover, turn the pages, tick off the day's tasks, colour in your habits and stick in photographs. Everything you write is saved to a real database.

It is a personal project for its owner and a few friends. Each person has a private journal of their own, and there is no public sign-up.

Anyone can try the **demo**: its email and password are on the login page. It opens a sample journal in which nothing you change is saved.

![The closed journal: a terracotta cover with a gold sprig and the title 2027](docs/screenshots/cover.jpg)

The book opens at **Today**: last night's sleep, the day's tasks and dates, every tracker and a line of gratitude, all in one place.

## A look inside

The people, books and pictures in these screenshots are sample data.

### Plan the week

Each of the 53 weeks is a two-page spread, Monday to Sunday, with tasks, important dates and notes for each day, plus a focus, priorities, reminders and a short look back.

![Week 3 open across two pages, with tasks for each day](docs/screenshots/week.jpg)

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
| ![A gratitude journal beside monthly reflection prompts](docs/screenshots/gratitude-and-reflection.jpg) | ![A collage of pictures on the vision board](docs/screenshots/vision-board.jpg) |

There are also monthly and yearly goals, a bucket list, important dates, a letter to your future self, a weekly Sunday Reset checklist, repeating tasks, a Brain Dump, general notes, and a search across all of it.

### On a phone

Small screens show one page at a time, and you swipe to turn it.

![The cover, habit tracker, week and scrapbook on a phone](docs/screenshots/phone.jpg)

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

To put your own copy online with Supabase and Vercel, follow the [deployment guide](docs/08-deployment-guide.md). Use a new, strong password there, not the local one.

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
- **You can take your data with you.** The journal exports to JSON, or to a ZIP with photographs, and can be restored from either. In Chrome and Edge on a computer it can save a full copy to a folder every week.
- **It can become a paper book.** A month or the whole year is laid out for printing, or for saving as a PDF.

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
