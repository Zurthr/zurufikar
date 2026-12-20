import type { Post, PostRef } from '~~/shared/types'

/*
 * One post, rendered: its body as HTML (code highlighted here), the contents list, reading
 * time, the posts before and after it, and up to three related ones (same project or role,
 * then shared tags). Bodies are written only by the signed-in admin; text is escaped anyway.
 */
type Linked = Awaited<ReturnType<typeof getLinked>>['posts'][number]
const ref = (p: Linked | undefined): PostRef | null => (p ? { id: p.id, slug: p.slug, title: p.title, published_at: p.published_at } : null)
const card = ({ body: _b, body_json: _d, ...p }: Linked): Omit<Post, 'body'> => p

function related(post: Linked, all: Linked[]) {
  const score = (p: Linked) =>
    (post.project_id && p.project_id === post.project_id ? 4 : 0)
    + (post.experience?.id && p.experience?.id === post.experience.id ? 3 : 0)
    + p.tags.filter((t) => post.tags.includes(t)).length
  return all
    .filter((p) => p.id !== post.id)
    .map((p) => [score(p), p] as const)
    .filter(([s]) => s > 0)
    .sort((a, b) => b[0] - a[0])
    .slice(0, 3)
    .map(([, p]) => card(p))
}

export default defineEventHandler(async (event) => {
  const slug = getRouterParam(event, 'slug')
  const { posts } = await getLinked()
  const i = posts.findIndex((p) => p.slug === slug)
  const post = posts[i]
  if (!post) throw createError({ statusCode: 404, statusMessage: 'Post not found' })
  const body = await renderBody(post)
  return {
    ...card(post),
    html: body.html,
    toc: body.toc,
    minutes: body.minutes,
    // newest first: the next post is the newer one
    newer: ref(posts[i - 1]),
    older: ref(posts[i + 1]),
    related: related(post, posts),
  }
})
