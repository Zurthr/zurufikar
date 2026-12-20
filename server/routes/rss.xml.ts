const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
// the whole post as HTML; links and pictures made absolute so feed readers can follow them
const cdata = (s: string) => `<![CDATA[${s.replace(/]]>/g, ']]]]><![CDATA[>')}]]>`

export default defineEventHandler(async (event) => {
  const site = useRuntimeConfig().public.siteUrl.replace(/\/$/, '')
  const posts = await getPosts()
  const items = await Promise.all(posts.map(async (p) => {
    const html = (await renderBody(p)).html
      .replace(/ (href|src)="\/(?!\/)/g, ` $1="${site}/`)
      .replace(/<a class="h-anchor"[^>]*>#<\/a>/g, '')
    return `  <item>
    <title>${esc(p.title)}</title>
    <link>${site}/blog/${p.slug}</link>
    <guid>${site}/blog/${p.slug}</guid>
    ${p.published_at ? `<pubDate>${new Date(p.published_at).toUTCString()}</pubDate>` : ''}
    ${p.tags.map((t) => `<category>${esc(t)}</category>`).join('')}
    <description>${esc(p.excerpt)}</description>
    <content:encoded>${cdata(html)}</content:encoded>
  </item>`
  }))
  setHeader(event, 'content-type', 'application/rss+xml; charset=utf-8')
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/">
<channel>
  <title>Zur · Writing</title>
  <link>${site}/blog</link>
  <atom:link href="${site}/rss.xml" rel="self" type="application/rss+xml"/>
  <description>Notes on building AI products and data systems.</description>
  <language>en</language>
${items.join('\n')}
</channel>
</rss>`
})
