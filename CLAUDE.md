# zurfolio

Zur's portfolio: a Nuxt 4 + Vue 3.5 site with a Supabase back end, an admin at `/admin`, and a bundled seed as the fallback content. Hosted on Hostinger as a Node app.

## Read first

- [docs/wiki.html](docs/wiki.html): the full manual. It covers the repo map, data flow, database and security, the admin and block editor, home page anatomy, galleries, design rules, deploy, git and "how do I…". It's HTML, so search it by section id (`#data`, `#admin`, `#home`…).
- [docs/HANDOFF.md](docs/HANDOFF.md): work in progress, decisions and their reasons, what's verified and what isn't, and what Zur still has to do by hand.
- [README.md](README.md): setup and the migration list.

## House rules

- **Secrets:** `.env` holds only the three `NUXT_PUBLIC_*` values (Supabase URL, anon key, site URL). Never put the Supabase secret key or the database password in `.env`, code or the repo.
- **Passwords and sign-in:** never type a password or sign in to `/admin` for Zur. Test admin features on a temporary page with a fake client, then delete the page.
- **Git:** commit, push or open a PR only when asked. Don't rewrite history, and don't use a bare `git stash`. Commits are authored by Zur, with no "Co-Authored-By Claude" line.
- **Another session may be editing the same checkout,** mostly the home page (`pages/index.vue`, `layouts/default.vue`, `ExperienceTV.vue`, `ExperiencePhone.vue`, `LoadScreen.vue`, `usePreload.ts`, `plugins/preload.client.ts`). Don't edit or commit its files unless asked, and check `git status` before touching shared ones (`docs/wiki.html`, `README.md`).
- **Database changes:** add a new file in `supabase/migrations/`, mirror it in `supabase/schema.sql`, then update `shared/types.ts`, `app/utils/adminSchema.ts` and `shared/seed.ts`, and run `npm run seed:sql`. Zur runs migrations in the Supabase SQL Editor; you can't. The site has to keep working on a database that hasn't been migrated yet: read new columns as optional.
- **Docs:** when something in the wiki or the handoff stops being true, update it in the same change.
- **Design:** use the variables in `app/assets/css/tokens.css` only; the house style is a dark, pixel-edged look. Keep reduced motion and keyboard use working.

## Running and checking

- Dev server: the "zurfolio" config in `D:\Codingan\.claude\launch.json` (port 3100). Zur usually has one running already; it lands on 3101 when 3100 is taken. Reuse it, don't start extra servers, and stop the ones you start.
- Type check: `npx nuxi typecheck`. It has 22 older errors in `BlockWorld.vue`, `ZoneBar.vue`, `composables/format.ts` and `nuxt.config.ts`; anything else is new. `vue-tsc` isn't in `package.json`, so run `npm i --no-save vue-tsc typescript` first if it's missing.
- There are no automated tests. Check changes in the browser, at desktop and phone width.
