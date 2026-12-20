// Prints supabase/harbor.sql from shared/seed.ts: an upsert of the Harbor project for a live database.
// Run with: npm run harbor:sql
import { projects } from '../shared/seed.ts'
const h = projects.find((p) => p.slug === 'harbor')
const q = (v) => v == null ? 'null' : `'${String(v).replace(/'/g, "''")}'`
const j = (v) => v == null ? 'null' : `${q(JSON.stringify(v))}::jsonb`
const arr = (a) => `array[${a.map(q).join(', ')}]::text[]`
const cols = {
  slug: q(h.slug), title: q(h.title), summary: q(h.summary), problem: q(h.problem), role: q(h.role), result: q(h.result),
  stack: arr(h.stack), cover: q(h.cover), cover_pos: h.cover_pos ?? 'null', icon: q(h.icon),
  media: j(h.media), images: arr(h.media.map((m) => m.src)), links: j(h.links), year: h.year,
  featured: 'false', rarity: q(h.rarity), kind: q(h.kind), kind_label: q(h.kind_label),
  experience_id: "(select id from public.experiences where slug = 'huawei-ai-ops-engineer')",
  sort: '(select coalesce(min(sort), 1) - 1 from public.projects)', body_json: j(h.body_json),
}
const names = Object.keys(cols)
console.log(`-- Harbor: one project page, written from shared/seed.ts. Run once in the Supabase SQL Editor.
-- Running it again updates the same row (matched by slug). It goes first in the project list.
-- Not a highlight: all five slots are taken. To swap it in, tick Highlight in the admin and untick another.
-- Pictures are served from public/Assets/Images/Harbor/, so the live site shows them after the next deploy.
insert into public.projects (${names.join(', ')})
values (
  ${names.map((n) => cols[n]).join(',\n  ')}
)
on conflict (slug) do update set
  ${names.filter((n) => n !== 'slug' && n !== 'sort' && n !== 'featured').map((n) => `${n} = excluded.${n}`).join(',\n  ')};`)
