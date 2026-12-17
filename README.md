# Zur · portfolio

Nuxt 4 site with a Supabase backend: home, case studies (`/work/[slug]`), experience changelog, blog with RSS, and an admin at `/admin`.

Replaces the Laravel "Spacefolio" build, which stays on `master`.

## Run locally

```bash
npm install
npm run dev        # http://localhost:3000
```

Without Supabase credentials the site runs on the bundled content in `shared/seed.ts` and `/admin` shows a setup notice.

## Connect Supabase

1. Create a project at supabase.com.
2. SQL Editor: run `supabase/schema.sql`, then `supabase/seed.sql`.
3. Authentication > Sign In / Providers: turn off **Allow new users to sign up**.
4. Authentication > Users > Add user: create your admin login.
5. SQL Editor: `insert into public.admins (user_id) values ('<that user id>');`
6. Copy `.env.example` to `.env` and fill in the project URL and anon key (Settings > API).

Edit `shared/seed.ts` and run `npm run seed:sql` to regenerate `supabase/seed.sql`.
Re-running `seed.sql` clears and refills every content table.

### Keep it awake

A free Supabase project pauses after about a week with no requests. Add a daily
Hostinger cron job (hPanel > Advanced > Cron Jobs) that runs:

    curl -fsS https://zurufikar.dev/api/ping

`/api/ping` reads one row, so it counts as database activity, and answers 503 if the
database didn't respond. If Supabase is down or paused anyway, the site keeps serving
the last content it loaded (or the bundled seed), so it never breaks.

## Deploy on Hostinger

This needs a plan with **Node.js web apps** (Business or Cloud hosting).

1. hPanel > Websites > Add website > Node.js web app; connect this GitHub repo and branch.
2. Node version 22 or newer. Build command `npm run build`. Start command `npm start`. Entry `.output/server/index.mjs`.
3. Add the three variables from `.env.example` as environment variables.
4. Point zurufikar.dev at the app.

## Where things live

| Path | What |
| --- | --- |
| `app/assets/css/tokens.css` | Every colour, size, space, border and motion value |
| `app/components/` | Nav, button, tag, figure card, timeline entry, blog card, article layout, form field, footer title block, block world |
| `app/pages/` | Routes |
| `server/utils/content.ts` | Reads from Supabase, or seed content when not configured |
| `server/routes/` | `sitemap.xml`, `rss.xml` |
| `supabase/` | Schema with row level security, generated seed |
| `scripts/og.mjs` | `npm run og` renders `public/og.png`, the default social preview |
| `shared/wordmark.ts` | The ZURU pixel wordmark grid, used by the site and the preview image |

## Wiki

`docs/wiki.html` is the source of truth for how everything works: open it in a browser before changing things, and update it in the same commit when behaviour changes.
