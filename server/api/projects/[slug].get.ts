export default defineEventHandler(async (event) => {
  const slug = getRouterParam(event, 'slug')
  const all = (await getLinked()).projects
  const i = all.findIndex((p) => p.slug === slug)
  if (i === -1) throw createError({ statusCode: 404, statusMessage: 'Project not found' })
  return { project: all[i], next: all[(i + 1) % all.length] }
})
