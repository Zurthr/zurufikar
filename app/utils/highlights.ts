import type { Experience, Project, Rarity } from '~~/shared/types'

/** One entry in the Highlights showcase: a highlighted project or experience. */
export interface Highlight {
  key: string
  kind: 'project' | 'experience'
  kindLabel: string // the eyebrow word: Project, Experience, or one set in the admin
  rarity: Rarity // its colour on the inventory
  title: string
  summary: string
  cover: string | null // the small square (and the picture when there's no gallery)
  /** the gallery, in the admin's order: the first is shown large, the rest beside it */
  images: string[]
  facts: { label: string; value: string }[]
  stack: string[]
  href: string
  more: string // link text
  date: string // YYYY-MM, for ordering (newest first)
  tag?: { name: string; color: string } | null
  /** a project made during a role: it belongs to that role's "set" */
  set?: { name: string; when: string } | null
}

export const MAX_HIGHLIGHTS = 5

export function fromProject(p: Project): Highlight {
  const e = p.experience
  return {
    key: `p${p.id}`,
    kind: e ? 'experience' : p.kind, // tied to a role: always an experience
    kindLabel: p.kind_label?.trim() || (e || p.kind === 'experience' ? 'Experience' : 'Project'),
    rarity: p.rarity || (e || p.kind === 'experience' ? 'radiant' : 'legendary'),
    title: p.title,
    summary: p.summary,
    cover: p.cover ?? p.images?.[0] ?? null,
    images: p.images ?? [],
    facts: [
      { label: 'Problem', value: p.problem ?? '' },
      { label: 'Role', value: p.role ?? '' },
      { label: 'Result', value: p.result ?? '' },
    ].filter((f) => f.value),
    set: e ? { name: e.organisation, when: `${fmtMonth(e.start)} → ${fmtMonth(e.end)}` } : null,
    stack: p.stack,
    tag: e?.tag ?? null,
    href: `/work/${p.slug}`,
    more: 'Read the case study →',
    date: `${p.year ?? 0}-12`,
  }
}

export function fromExperience(e: Experience): Highlight {
  const now = new Date()
  return {
    key: `e${e.id}`,
    kind: 'experience',
    kindLabel: e.kind_label?.trim() || 'Experience',
    rarity: e.rarity || 'radiant',
    title: e.organisation, // short, one or two words
    summary: e.bullets[0] ?? e.role,
    cover: e.cover ?? e.images?.[0] ?? null,
    images: e.images ?? [],
    facts: [
      { label: 'Role', value: e.role },
      { label: 'When', value: `${fmtMonth(e.start)} → ${fmtMonth(e.end)}` },
      { label: 'Where', value: [e.location, e.mode && capitalize(e.mode)].filter(Boolean).join(', ') },
    ].filter((f) => f.value),
    stack: [],
    href: `/experience#exp-${e.id}`,
    tag: e.tag ?? null,
    more: 'See the experience →',
    date: e.end ?? `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`,
  }
}

/** Highlighted projects and experiences together, newest first, at most five. */
export function buildHighlights(projects: Project[], experiences: Experience[]): Highlight[] {
  return [...projects.filter((p) => p.featured).map(fromProject), ...experiences.filter((e) => e.featured).map(fromExperience)]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, MAX_HIGHLIGHTS)
}
