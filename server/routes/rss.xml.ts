const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

export default defineEventHandler(async (event) => {
  const site = useRuntimeConfig().public.siteUrl.replace(/\/$/, '')
  const posts = await getPosts()
  setHeader(event, 'content-type', 'application/rss+xml; charset=utf-8')
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>Zur · Writing</title>
  <link>${site}/blog</link>
  <atom:link href="${site}/rss.xml" rel="self" type="application/rss+xml"/>
  <description>Notes on building AI products and data systems.</description>
  <language>en</language>
${posts.map((p) => `  <item>
    <title>${esc(p.title)}</title>
    <link>${site}/blog/${p.slug}</link>
    <guid>${site}/blog/${p.slug}</guid>
    ${p.published_at ? `<pubDate>${new Date(p.published_at).toUTCString()}</pubDate>` : ''}
    <description>${esc(p.excerpt)}</description>
  </item>`).join('\n')}
</channel>
</rss>`
})
