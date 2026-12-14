import type { Experience, Project } from '~~/shared/types'

/** One entry in the Highlights showcase: a highlighted project or experience. */
export interface Highlight {
  key: string
  kind: 'project' | 'experience'
  title: string
  summary: string
  cover: string | null
  facts: { label: string; value: string }[]
  stack: string[]
  href: string
  more: string // link text
  date: string // YYYY-MM, for ordering (newest first)
  tag?: { name: string; color: string } | null
}

export const MAX_HIGHLIGHTS = 5

export function fromProject(p: Project): Highlight {
  return {
    key: `p${p.id}`,
    kind: p.kind,
    title: p.title,
    summary: p.summary,
    cover: p.cover,
    facts: [
      { label: 'Problem', value: p.problem ?? '' },
      { label: 'Role', value: p.role ?? '' },
      { label: 'Result', value: p.result ?? '' },
    ].filter((f) => f.value),
    stack: p.stack,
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
    title: e.organisation, // short, one or two words
    summary: e.bullets[0] ?? e.role,
    cover: e.cover,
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
