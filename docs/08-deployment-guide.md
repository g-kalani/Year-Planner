# 08 · Deployment guide

## Run it locally

Needs Node 22 or newer and Docker Desktop (running).

```bash
npm install
npm run db:start          # local Supabase in Docker; the first run downloads images
npm run local:setup       # writes .env.local and creates your local login
npm run dev               # http://localhost:5173
```

`local:setup` prints the email and password of the local account. Local data stays in a Docker volume on this computer between restarts. `npm run db:stop` stops the database and keeps the data. **Do not** use `npm run db:reset` unless you want to erase the local journal.

## Environment variables

| Variable | Where | Secret? |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | `.env.local`, Vercel | No |
| `VITE_SUPABASE_ANON_KEY` | `.env.local`, Vercel | No, public by design; RLS protects the data |

The **service role / secret key must never** be given to Vercel, committed, or prefixed with `VITE_`. The app does not need it.

## 1. GitHub

1. Create a new **private** repository on github.com, without a README.
2. In the project folder:

```bash
git init
git add .
git commit -m "2027 journal"
git branch -M main
git remote add origin <repository address>
git push -u origin main
```

`.env.local` is ignored by git.

## 2. Supabase

1. Create a project at supabase.com. Choose the region nearest to you and store the database password in a password manager.
2. Apply the schema:

```bash
npx supabase login
npx supabase link --project-ref <project ref>
npx supabase db push
```

   This creates the tables, policies and the private `journal` bucket.
3. **Authentication → Sign In / Providers:** turn **off** "Allow new users to sign up" and leave anonymous sign-ins off. Keep the Email provider on.
4. **Authentication → Users → Add user:** your email, a long unique password, and "Auto confirm user". This is the only account.
5. **Authentication → URL Configuration:** set the Site URL to the Vercel address once you have it.
6. **Project Settings → API:** copy the project URL and the publishable (anon) key.

`supabase/config.jsonc` configures the *local* stack only; step 3 has to be done in the dashboard.

## 3. Vercel

1. **Add New → Project**, and import the GitHub repository. Vite is detected; keep the defaults (`npm run build`, output `dist`).
2. Add the two environment variables for Production.
3. Deploy. Later pushes to `main` deploy automatically.

`vercel.json` supplies the single-page rewrite and the security headers. The content security policy allows `*.supabase.co`; if you ever use a custom Supabase domain, add it there.

### On your phone

Open the site in the phone's browser and choose *Add to Home Screen* (Safari) or *Install app* (Chrome). It opens at Today. It still needs a connection to open.

### Moving what you wrote locally

On the local journal: *Backup and account* → **Export with photographs**. On the live site, sign in and restore that file on the same page.

## 4. Check production

- [ ] A private window shows only the cover, and `/journal/contents` leads to the login.
- [ ] Login works; a task survives a reload.
- [ ] A photograph uploads and displays.
- [ ] Sign-ups are off: this must return an error, not a user.

```bash
curl -X POST "<url>/auth/v1/signup" -H "apikey: <anon key>" -H "Content-Type: application/json" -d '{"email":"test@example.com","password":"a-long-test-password"}'
```

- [ ] Security Advisor in the Supabase dashboard reports no table without RLS.

## Changing the password

In the Supabase dashboard, under Authentication → Users. There is no reset link in the app, because a private site with one owner does not need to send email.

## Backups

The free Supabase plan does **not** include downloadable automatic backups, so the export is your backup.

1. *Backup and account* page → **Export with photographs**. Weekly is a good rhythm; Sunday Reset is a natural moment. After two weeks without one, the journal reminds you.
2. Keep the file somewhere other than this computer.
3. To restore: sign in, choose the file on the same page, and confirm. Entries in the file replace entries with the same identity; everything else is left alone.

The plain JSON export is small and holds all writing, trackers and layouts, but not the image files.

Before applying a new migration to production, export first.

## Free-tier limits to know

- Supabase pauses free projects after about a week without activity. Data is kept; resume it from the dashboard.
- Storage is 1 GB. At roughly 0.5–1 MB per resized photograph that is on the order of 1000–2000 pictures.
- Limits change; check the current pricing pages of both services.

## Rolling back

Vercel → Deployments → choose an earlier one → Promote. Database migrations are not rolled back with it. Some replace columns, so export a backup before applying one, and do not promote a version older than the latest migration.
