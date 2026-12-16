import type { Experience } from '~~/shared/types'

/** Roles at one organisation, newest first, like a LinkedIn company block. */
export interface ExperienceGroup {
  key: string
  organisation: string
  location: string | null
  start: string // earliest role
  end: string | null // latest role; null while any role is current
  roles: Experience[]
}

export function groupExperiences(list: Experience[]): ExperienceGroup[] {
  const m = new Map<string, Experience[]>()
  for (const e of list) {
    const k = e.organisation.trim().toLowerCase()
    m.set(k, [...(m.get(k) ?? []), e])
  }
  return [...m]
    .map(([key, roles]) => {
      roles = [...roles].sort((a, b) => b.start.localeCompare(a.start) || (b.end ?? '9999').localeCompare(a.end ?? '9999'))
      const ends = roles.map((r) => r.end)
      return {
        key,
        organisation: roles[0]!.organisation,
        location: roles[0]!.location,
        start: roles.map((r) => r.start).sort()[0]!,
        end: ends.includes(null) ? null : (ends as string[]).sort().at(-1)!,
        roles,
      }
    })
    .sort((a, b) => b.roles[0]!.start.localeCompare(a.roles[0]!.start))
}
