const day = (iso?: string | null) => (iso ? iso.slice(0, 10) : undefined)

export default defineEventHandler(async (event) => {
  const site = useRuntimeConfig().public.siteUrl.replace(/\/$/, '')
  const { experiences, projects, posts } = await getLinked()
  const urls: { loc: string; lastmod?: string }[] = [
    { loc: '/' },
    { loc: '/experience' },
    { loc: '/blog', lastmod: day(posts[0]?.published_at) },
    ...experiences.filter((e) => e.has_page).map((e) => ({ loc: `/experience/${e.slug}`, lastmod: day(e.updated_at) })),
    ...projects.map((p) => ({ loc: `/work/${p.slug}`, lastmod: day(p.updated_at) })),
    ...posts.map((p) => ({ loc: `/blog/${p.slug}`, lastmod: day(p.updated_at ?? p.published_at) })),
  ]
  setHeader(event, 'content-type', 'application/xml; charset=utf-8')
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${site}${u.loc}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}</url>`).join('\n')}
</urlset>`
})
