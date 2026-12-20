<div align="center">

<img src="docs/readme/banner.svg" alt="ZURUTORU.DEV — I handle the scaling of smart AI products with ease." width="100%">

<br>

![Nuxt](https://img.shields.io/badge/Nuxt_4-1e252b?style=flat-square&logo=nuxt&logoColor=ff6a2b)
![Vue](https://img.shields.io/badge/Vue_3-1e252b?style=flat-square&logo=vuedotjs&logoColor=ff6a2b)
![Supabase](https://img.shields.io/badge/Supabase-1e252b?style=flat-square&logo=supabase&logoColor=ff6a2b)
![Node](https://img.shields.io/badge/Node_22+-1e252b?style=flat-square&logo=nodedotjs&logoColor=ff6a2b)
![Hostinger](https://img.shields.io/badge/Hostinger-1e252b?style=flat-square&logo=hostinger&logoColor=ff6a2b)

**Zur's portfolio, built like a little pixel machine.**
<br>
Highlights as an RPG inventory · experiences fed into a TV as tickets · projects as cartridges · a blog with RSS · one-login admin.

</div>

<img src="docs/readme/divider.svg" width="100%" alt="">

## ◆ What's inside

| | |
|---|---|
| **Hero** | A browser window with a layered photo: dot bits that breathe, stray pixels, and a detection box that locks on with `zur 99.3%`. Rotating headline, glitch-swapping "Where I've been" logos, and a full-width roles marquee. |
| **Highlights** | Five featured projects or roles as inventory items with rarity colours (Legendary, Radiant, Mythic). Desktop holds the scroll and steps through them; phones swipe an infinite carousel. Galleries show the first image large. |
| **Experiences** | Tickets fed into a CRT "Now playing" TV, photos popping up as windows. The rest hide behind a corrupted *View full changelog* ticket. |
| **Projects** | Cartridges that open case studies at `/work/[slug]`. |
| **Section bar** | One platformer track: a tiny Zur runs along it as you scroll and grabs each section's icon. |
| **Writing, work and roles** | Posts, case studies and role pages with contents that follow your scroll, reading time, highlighted code, galleries with a lightbox, related posts, and tag filters. |
| **Admin** | `/admin`: a Notion-style workspace. Pages with a cover, properties and a block editor (`/` for blocks, `@` to link pages), autosaved drafts, publish, version history, <kbd>Ctrl K</kbd> search, a media library, highlights and colour palettes. |

<img src="docs/readme/divider.svg" width="100%" alt="">

## ◆ Run it

```bash
npm install
npm run dev        # http://localhost:3000
```

Without Supabase credentials the site runs on the bundled content in `shared/seed.ts`, and `/admin` shows a setup notice.

| Script | Does |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` · `npm start` | Production build, then `node .output/server/index.mjs` |
| `npm run seed:sql` | Regenerate `supabase/seed.sql` from `shared/seed.ts` |
| `npm run og` | Render `public/og.png`, the social preview |
| `npm run typecheck` | Type-check the app |

<img src="docs/readme/divider.svg" width="100%" alt="">

## ◆ Connect Supabase

1. Create a project at supabase.com.
2. SQL Editor: run `supabase/schema.sql`, then `supabase/seed.sql` (re-running the seed clears and refills every content table).
3. Authentication › Sign In / Providers: turn off **Allow new users to sign up**.
4. Authentication › Users › Add user: create your admin login.
5. SQL Editor: `insert into public.admins (user_id) values ('<that user id>');`
6. Copy `.env.example` to `.env` and fill in the project URL and anon key (Settings › API).

Already set up from an older version? Run the files in `supabase/migrations/` you haven't run yet, oldest first. The admin's drafts, history and block editor need `2026-12-20-pages.sql`. The project page's interactive demo and preview video fields need `2026-12-20-project-preview.sql`.

> [!IMPORTANT]
> The site only needs the **anon/publishable** key. Never put the secret key or the database password in `.env`, code or the repo.

> [!TIP]
> A free Supabase project pauses after about a week idle. Add a daily cron job that runs `curl -fsS https://<your-domain>/api/ping`. If Supabase is down anyway, the site keeps serving the last content it loaded (or the bundled seed), so it never breaks.

<img src="docs/readme/divider.svg" width="100%" alt="">

## ◆ Deploy on Hostinger

Needs a plan with **Node.js web apps**.

1. hPanel › Websites › Add website › Node.js web app; connect this repo and branch.
2. Node 22+. Build `npm run build`, start `npm start`, entry `.output/server/index.mjs`.
3. Add the variables from `.env.example` as environment variables.
4. Attach the domain to the app, then install the free SSL.

<img src="docs/readme/divider.svg" width="100%" alt="">

## ◆ Where things live

```text
app/
├─ assets/css/tokens.css   every colour, size, space and motion value
├─ components/             HeroArt, HighlightInventory, ExperienceTV, ZoneBar, AdminPage, PageEditor, MediaGallery, …
├─ pages/                  home, /experience(/[slug]), /work/[slug], /blog, /admin
├─ composables/            useSite, useZone, useScrollSteps, useSupabase
└─ utils/                  highlights.ts, adminSchema.ts, editorKit.ts, upload.ts
server/
├─ api/                    /api/site, /api/ping, projects, posts, experiences
├─ routes/                 sitemap.xml, rss.xml
├─ utils/content.ts        Supabase reads with timeout, last-good cache, seed fallback
└─ utils/render.ts         page bodies to HTML, with Shiki code highlighting
shared/                    types, page renderer, seed content, palettes, ZURU wordmark
supabase/                  schema with row level security, migrations, seed
docs/wiki.html             the full guide
```

<img src="docs/readme/divider.svg" width="100%" alt="">

## ◆ The wiki

**[`docs/wiki.html`](docs/wiki.html)** is the source of truth for how everything works: data flow, database and security, every home-page piece, design rules, deploy, and how-tos. Open it in a browser before changing things, and update it in the same commit when behaviour changes.

<br>

<div align="center">
<sub>Built in pixels by <b>Zur</b> · Jakarta</sub>
</div>
