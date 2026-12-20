import type { ExperienceRef } from '~~/shared/types'

/* One role's own page: the role, its body, photos, and the work and writing from it */
export default defineEventHandler(async (event) => {
  const slug = getRouterParam(event, 'slug')
  const { experiences, projects } = await getLinked()
  const i = experiences.findIndex((e) => e.slug === slug)
  if (i === -1) throw createError({ statusCode: 404, statusMessage: 'Role not found' })
  const { body_json, ...experience } = experiences[i]!
  const body = await renderBody({ body_json })
  const ref = (n: number): ExperienceRef | null => {
    const e = experiences[n]
    return e ? { id: e.id, slug: e.slug, role: e.role, organisation: e.organisation, start: e.start, end: e.end, tag: e.tag ?? null, has_page: e.has_page } : null
  }
  return {
    experience,
    html: body.html,
    toc: body.toc,
    minutes: body.minutes,
    // the timeline is newest first: the role before this one is older
    older: ref(i + 1),
    newer: ref(i - 1),
    // the projects with their covers, for cards
    projects: projects.filter((p) => p.experience_id === experience.id).map(({ body_json: _b, ...p }) => p),
  }
})
