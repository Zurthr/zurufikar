import { marked } from 'marked'

export default defineEventHandler(async (event) => {
  const slug = getRouterParam(event, 'slug')
  const post = (await getLinked()).posts.find((p) => p.slug === slug)
  if (!post) throw createError({ statusCode: 404, statusMessage: 'Post not found' })
  // Bodies are written only by the signed-in admin, so the rendered HTML is trusted.
  return { ...post, html: await marked.parse(post.body) }
})
