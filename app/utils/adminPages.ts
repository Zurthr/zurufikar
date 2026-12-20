import { tables, type TableDef } from '~/utils/adminSchema'

/*
 * The three kinds of page written in the block editor. Everything else (tags, skills…) stays a
 * plain form. Drafts and history are kept per page in the drafts and revisions tables.
 */
export type PageKind = 'posts' | 'projects' | 'experiences'

export interface PageCollection {
  key: PageKind
  def: TableDef
  label: string // Posts
  one: string // post
  titleKey: string // the column shown as the page title
  leadKey: string | null // a short summary under the title
  leadLabel: string
  icon: string // default icon in lists
  hasStatus: boolean // posts can be drafts; projects and roles are public once published
  path: (row: Record<string, unknown>) => string // the public address
  /** Shown big at the top of the page, or in their own section: not in the property list */
  placed: string[]
}

const def = (t: string) => tables.find((d) => d.table === t)!

export const PAGE_COLLECTIONS: PageCollection[] = [
  {
    key: 'posts', def: def('posts'), label: 'Posts', one: 'post', titleKey: 'title', leadKey: 'excerpt', leadLabel: 'Excerpt',
    icon: '✎', hasStatus: true, path: (r) => `/blog/${r.slug}`,
    placed: ['title', 'excerpt', 'body', 'body_json', 'icon', 'cover', 'cover_pos', 'seo_title', 'seo_description', 'og_image'],
  },
  {
    key: 'projects', def: def('projects'), label: 'Projects', one: 'project', titleKey: 'title', leadKey: 'summary', leadLabel: 'Summary',
    icon: '◆', hasStatus: false, path: (r) => `/work/${r.slug}`,
    placed: ['title', 'summary', 'body_json', 'icon', 'cover', 'cover_pos', 'media'],
  },
  {
    key: 'experiences', def: def('experiences'), label: 'Experience', one: 'role', titleKey: 'role', leadKey: null, leadLabel: '',
    icon: '◷', hasStatus: false, path: (r) => `/experience/${r.slug}`,
    placed: ['role', 'body_json', 'icon', 'cover', 'cover_pos', 'media'],
  },
]

export const pageCollection = (key: string) => PAGE_COLLECTIONS.find((c) => c.key === key)

/** A page's title as lists show it */
export function pageTitle(c: PageCollection, r: Record<string, unknown>) {
  const t = String(r[c.titleKey] ?? '').trim()
  if (c.key === 'experiences') return t ? `${t}${r.organisation ? `, ${r.organisation}` : ''}` : 'Untitled role'
  return t || `Untitled ${c.one}`
}

/** "3m ago", "2d ago", or a date */
export function ago(iso: string | null | undefined) {
  if (!iso) return ''
  const s = (Date.now() - new Date(iso).getTime()) / 1000
  if (s < 45) return 'just now'
  if (s < 3600) return `${Math.round(s / 60)}m ago`
  if (s < 86400) return `${Math.round(s / 3600)}h ago`
  if (s < 86400 * 14) return `${Math.round(s / 86400)}d ago`
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

/** A draft kept for a page (row_id below zero: a new page that isn't published yet) */
export interface DraftRow { collection: PageKind; row_id: number; data: Record<string, unknown>; updated_at: string }
export interface RevisionRow { id: number; collection: PageKind; row_id: number; data: Record<string, unknown>; reason: 'save' | 'publish' | 'restore'; created_at: string }

/** Database errors that mean the pages migration hasn't been run */
export const needsMigration = (msg: string | undefined) =>
  !!msg && /(drafts|revisions|body_json|cover_pos|icon|media|slug).*(does not exist|could not find|schema cache)|relation .* does not exist/i.test(msg)

/** One entry in the Ctrl+K list */
export interface CommandItem { id: string; title: string; sub?: string; icon: string; group: string; keywords?: string; run: () => void }
