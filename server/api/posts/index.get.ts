/* Every published post for the index, with its reading time, without the bodies */
export default defineEventHandler(async () => {
  const { posts } = await getLinked()
  return Promise.all(posts.map(async ({ body, body_json, ...p }) => ({ ...p, minutes: (await renderBody({ body, body_json })).minutes })))
})
