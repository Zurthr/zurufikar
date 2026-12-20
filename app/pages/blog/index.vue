<script setup lang="ts">
import type { Post } from '~~/shared/types'

type Card = Omit<Post, 'body'> & { minutes?: number }
const { data: posts } = await useFetch<Card[]>('/api/posts')
usePageMeta({ title: 'Writing', description: 'Notes on building AI products and data systems.' })

/* Filter by tag (kept in the address: /blog?tag=ai) */
const route = useRoute()
const router = useRouter()
const tag = computed(() => (typeof route.query.tag === 'string' ? route.query.tag : ''))
const setTag = (t: string) => router.replace({ query: t && t !== tag.value ? { tag: t } : {} })
const tags = computed(() => {
  const n = new Map<string, number>()
  for (const p of posts.value ?? []) for (const t of p.tags) n.set(t, (n.get(t) ?? 0) + 1)
  return [...n].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
})
const list = computed(() => (posts.value ?? []).filter((p) => !tag.value || p.tags.includes(tag.value)))

/* The newest post leads, large; the rest by year */
const featured = computed(() => (tag.value ? null : list.value[0] ?? null))
const years = computed(() => {
  const rest = featured.value ? list.value.slice(1) : list.value
  const m = new Map<string, Card[]>()
  for (const p of rest) {
    const y = p.published_at?.slice(0, 4) ?? 'Undated'
    m.set(y, [...(m.get(y) ?? []), p])
  }
  return [...m]
})
</script>

<template>
  <div class="wrap page">
    <header class="page-head">
      <p class="label accent">Writing</p>
      <h1 class="display">Notes from the workbench</h1>
      <p class="lead">On building AI products and data systems. <a href="/rss.xml">RSS feed</a>.</p>
    </header>

    <template v-if="posts?.length">
      <div v-if="tags.length > 1" class="filters" role="group" aria-label="Filter by tag">
        <button type="button" class="chip" :aria-pressed="!tag" @click="setTag('')">All <span class="n">{{ posts.length }}</span></button>
        <button v-for="[t, n] in tags" :key="t" type="button" class="chip" :aria-pressed="tag === t" @click="setTag(t)">{{ t }} <span class="n">{{ n }}</span></button>
      </div>

      <article v-if="featured" class="featured" :class="{ 'has-cover': !!featured.cover }">
        <NuxtLink :to="`/blog/${featured.slug}`" class="featured-link">
          <div v-if="featured.cover" class="featured-media"><img :src="featured.cover" alt="" :style="featured.cover_pos != null ? { objectPosition: `50% ${featured.cover_pos}%` } : undefined"></div>
          <div class="featured-text">
            <p class="label">Latest · <time :datetime="featured.published_at ?? undefined">{{ fmtDate(featured.published_at) }}</time><template v-if="featured.minutes"> · {{ featured.minutes }} min read</template></p>
            <h2>{{ featured.title }}</h2>
            <p class="featured-excerpt">{{ featured.excerpt }}</p>
            <span class="label read">Read →</span>
          </div>
        </NuxtLink>
      </article>

      <section v-for="[y, ps] in years" :key="y" class="year" :aria-labelledby="`y-${y}`">
        <h2 :id="`y-${y}`" class="label year-head">{{ y }} <span class="n">· {{ ps.length }}</span></h2>
        <div class="posts">
          <BlogCard v-for="p in ps" :key="p.id" :post="p" />
        </div>
      </section>
      <p v-if="!list.length" class="lead">No posts tagged {{ tag }}.</p>
    </template>
    <p v-else class="lead">First posts are on the way.</p>
  </div>
</template>

<style scoped>
.page { padding-bottom: var(--s-8); }
.page-head { max-width: var(--w-prose); padding-block: var(--s-7) var(--s-5); }
.page-head h1 { font-size: calc(var(--t-3xl) * 1.25); }
.lead { margin-top: var(--s-3); color: var(--c-muted); font-size: var(--t-lg); }
.filters { display: flex; flex-wrap: wrap; gap: var(--s-2); margin-bottom: var(--s-5); }
.chip { padding: var(--s-1) var(--s-3); border: var(--b-line); background: none; color: var(--c-muted); font-family: var(--f-mono); font-size: var(--t-xs); cursor: pointer; }
.chip:hover { color: var(--c-text); }
.chip[aria-pressed='true'] { border-color: var(--c-accent); color: var(--c-text); }
.n { color: var(--c-line); }
.featured { margin-bottom: var(--s-6); border: var(--b-line); background: var(--c-card); transition: border-color var(--d-fast) var(--ease); }
.featured:hover, .featured:focus-within { border-color: var(--c-accent); }
.featured-link { display: grid; color: var(--c-text); text-decoration: none; }
@media (min-width: 52rem) { .featured.has-cover .featured-link { grid-template-columns: 1.2fr 1fr; } }
.featured-media { aspect-ratio: 16 / 9; overflow: hidden; background: var(--c-bg-deep); }
.featured-media img { width: 100%; height: 100%; object-fit: cover; }
.featured-text { display: flex; flex-direction: column; gap: var(--s-2); padding: var(--s-5); }
.featured-text h2 { font-size: var(--t-xl); line-height: 1.15; }
.featured-excerpt { color: var(--c-muted); }
.read { margin-top: auto; padding-top: var(--s-2); color: var(--c-accent); }
.year + .year { margin-top: var(--s-6); }
.year-head { margin-bottom: var(--s-3); padding-bottom: var(--s-2); border-bottom: var(--b-dash); font-weight: 400; }
.posts { display: grid; gap: var(--s-4); }
@media (min-width: 52rem) { .posts { grid-template-columns: repeat(2, 1fr); } }
</style>
