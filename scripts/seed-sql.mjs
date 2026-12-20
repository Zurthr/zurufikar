// Prints supabase/seed.sql from shared/seed.ts. Run with: npm run seed:sql
import * as seed from '../shared/seed.ts'

const JSONB = ['links', 'palettes', 'media', 'body_json'] // jsonb columns, even when the value is an empty list
const lit = (v, col) => {
  if (v === null || v === undefined) return 'null'
  if (JSONB.includes(col)) return `${lit(JSON.stringify(v))}::jsonb`
  if (typeof v === 'boolean' || typeof v === 'number') return String(v)
  if (Array.isArray(v) && v.every((x) => typeof x === 'string')) return `array[${v.map(lit).join(', ')}]::text[]`
  if (typeof v === 'object') return `${lit(JSON.stringify(v))}::jsonb`
  return `'${String(v).replace(/'/g, "''")}'`
}
const insert = (table, rows, omit = ['id']) => {
  if (!rows.length) return ''
  const cols = Object.keys(rows[0]).filter((c) => !omit.includes(c))
  const q = (c) => (['end', 'group'].includes(c) ? `"${c}"` : c)
  return `insert into public.${table} (${cols.map(q).join(', ')}) values\n${rows
    .map((r) => `  (${cols.map((c) => lit(r[c], c)).join(', ')})`)
    .join(',\n')};\n\n`
}

let out = '-- Generated from shared/seed.ts. Safe to re-run: it clears content tables first.\n'
// drafts and revisions point at row ids, which restart here, so they go too
out += 'truncate public.tags, public.experiences, public.projects, public.posts, public.skills, public.certifications, public.recommendations, public.drafts, public.revisions restart identity;\ndelete from public.profile;\n\n'
out += insert('profile', [{ id: 1, ...seed.profile }], [])
out += insert('tags', seed.tags)
out += insert('experiences', seed.experiences, ['id', 'tag', 'projects', 'posts'])
out += insert('projects', seed.projects, ['id', 'experience', 'posts'])
out += insert('posts', seed.posts, ['id', 'project', 'experience'])
out += insert('skills', seed.skills)
out += insert('certifications', seed.certifications)
out += insert('recommendations', seed.recommendations)
process.stdout.write(out)
