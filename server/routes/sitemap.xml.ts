export default defineEventHandler(async (event) => {
  const site = useRuntimeConfig().public.siteUrl.replace(/\/$/, '')
  const [projects, posts] = await Promise.all([getProjects(), getPosts()])
  const urls = [
    { loc: '/', lastmod: undefined as string | undefined },
    { loc: '/experience' },
    { loc: '/blog' },
    ...projects.map((p) => ({ loc: `/work/${p.slug}` })),
    ...posts.map((p) => ({ loc: `/blog/${p.slug}`, lastmod: p.published_at ?? undefined })),
  ]
  setHeader(event, 'content-type', 'application/xml; charset=utf-8')
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${site}${u.loc}</loc>${'lastmod' in u && u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}</url>`).join('\n')}
</urlset>`
})
