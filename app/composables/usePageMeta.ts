export function usePageMeta(o: { title?: string; description: string; image?: string | null; type?: 'website' | 'article' }) {
  const site = useRuntimeConfig().public.siteUrl.replace(/\/$/, '')
  const route = useRoute()
  const url = `${site}${route.path === '/' ? '' : route.path}`
  const image = o.image && !o.image.endsWith('.mp4')
    ? (o.image.startsWith('http') ? o.image : `${site}${o.image}`)
    : `${site}/og.png`
  useSeoMeta({
    title: o.title,
    description: o.description,
    ogTitle: o.title ? `${o.title} · Zur` : 'Zur · AI products, built for real life',
    ogDescription: o.description,
    ogUrl: url,
    ogType: o.type ?? 'website',
    ogImage: image,
    twitterImage: image,
  })
  useHead({ link: [{ rel: 'canonical', href: url }] })
}
