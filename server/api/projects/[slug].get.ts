/* One project, rendered, and the next one (with its cover, for the link at the bottom) */
export default defineEventHandler(async (event) => {
  const slug = getRouterParam(event, 'slug')
  const all = (await getLinked()).projects
  const i = all.findIndex((p) => p.slug === slug)
  if (i === -1) throw createError({ statusCode: 404, statusMessage: 'Project not found' })
  const { body_json, ...project } = all[i]!
  const body = await renderBody({ body_json })
  const { body_json: _b, ...next } = all[(i + 1) % all.length]!
  return { project, html: body.html, toc: body.toc, minutes: body.minutes, next }
})
