<script setup lang="ts">
import type { Post, PostRef } from '~~/shared/types'
import type { TocItem } from '~~/shared/pageDoc'

type PostPage = Omit<Post, 'body'> & { html: string; toc: TocItem[]; minutes: number; newer: PostRef | null; older: PostRef | null; related: Omit<Post, 'body'>[] }
const route = useRoute()
const { data: post } = await useFetch<PostPage>(`/api/posts/${route.params.slug}`)
if (!post.value) throw createError({ statusCode: 404, statusMessage: 'Post not found', fatal: true })
const p = computed(() => post.value!)
usePageMeta({
  title: p.value.seo_title || p.value.title,
  description: p.value.seo_description || p.value.excerpt,
  image: p.value.og_image || p.value.cover,
  type: 'article',
})
useHead({ meta: [
  { property: 'article:published_time', content: p.value.published_at ?? '' },
  ...(p.value.updated_at ? [{ property: 'article:modified_time', content: p.value.updated_at }] : []),
  ...p.value.tags.map((t) => ({ property: 'article:tag', content: t })),
] })
const roleLink = computed(() => {
  const e = p.value.experience
  return e ? (e.has_page ? `/experience/${e.slug}` : `/experience#exp-${e.id}`) : ''
})
</script>

<template>
  <div>
    <ReadingProgress />
    <ArticleLayout kicker="Writing" :title="p.title" :lead="p.excerpt" :crumbs="[{ label: '.ZURU', to: '/' }, { label: 'Writing', to: '/blog' }, { label: p.title }]">
      <template #meta>
        <p class="label meta">
          <time :datetime="p.published_at ?? undefined">{{ fmtDate(p.published_at) }}</time>
          <span v-if="p.minutes" aria-hidden="true">·</span>
          <span v-if="p.minutes">{{ p.minutes }} min read</span>
          <UiTag v-for="t in p.tags" :key="t">{{ t }}</UiTag>
          <CopyLink class="copy" />
        </p>
        <p v-if="p.project || p.experience" class="label about">
          About
          <NuxtLink v-if="p.project" :to="`/work/${p.project.slug}`" class="tag-chip">{{ p.project.title }}</NuxtLink>
          <NuxtLink v-if="p.experience" :to="roleLink" class="tag-chip" :style="p.experience.tag ? { '--tag': p.experience.tag.color } : undefined">{{ p.experience.role }}, {{ p.experience.organisation }}</NuxtLink>
        </p>
      </template>
      <template #media>
        <div v-if="p.cover" class="wrap cover"><img :src="p.cover" alt="" :style="p.cover_pos != null ? { objectPosition: `50% ${p.cover_pos}%` } : undefined"></div>
      </template>
      <template v-if="p.toc.length >= 2" #aside>
        <PageToc :toc="p.toc" />
      </template>

      <ProseBody :html="p.html" :label="p.title" />

      <template #footer>
        <nav v-if="p.newer || p.older" class="pager" aria-label="More posts">
          <NuxtLink v-if="p.older" :to="`/blog/${p.older.slug}`" class="pager-link">
            <span class="label">← Older</span>
            <strong>{{ p.older.title }}</strong>
          </NuxtLink>
          <span v-else />
          <NuxtLink v-if="p.newer" :to="`/blog/${p.newer.slug}`" class="pager-link next">
            <span class="label">Newer →</span>
            <strong>{{ p.newer.title }}</strong>
          </NuxtLink>
        </nav>
        <section v-if="p.related.length" class="related" aria-labelledby="related-title">
          <h2 id="related-title" class="label">Related</h2>
          <div class="related-list">
            <BlogCard v-for="r in p.related" :key="r.id" :post="r" />
          </div>
        </section>
      </template>
    </ArticleLayout>
  </div>
</template>

<style scoped>
.meta { display: flex; flex-wrap: wrap; align-items: center; gap: var(--s-2); margin-top: var(--s-4); }
.copy { margin-left: auto; }
.about { display: flex; flex-wrap: wrap; align-items: center; gap: var(--s-2); margin-top: var(--s-2); }
.about a { text-decoration: none; color: var(--c-text); }
.about a:hover { color: var(--c-accent); }
.cover { margin-bottom: var(--s-6); }
.cover img { width: 100%; max-height: 32rem; object-fit: cover; border: var(--b-line); }
.pager { display: grid; grid-template-columns: 1fr 1fr; gap: var(--s-3); }
.pager-link { display: grid; gap: var(--s-1); padding: var(--s-3); border: var(--b-line); text-decoration: none; color: var(--c-text); transition: border-color var(--d-fast) var(--ease); }
.pager-link:hover { border-color: var(--c-accent); }
.pager-link.next { text-align: right; }
.pager-link strong { font-weight: 600; }
.related { margin-top: var(--s-6); }
.related h2 { margin-bottom: var(--s-3); color: var(--c-muted); font-weight: 400; }
.related-list { display: grid; gap: var(--s-3); }
@media (min-width: 52rem) { .related-list { grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr)); } }
@media (max-width: 40rem) { .pager { grid-template-columns: 1fr; } .pager-link.next { text-align: left; } }
</style>
