<script setup lang="ts">
import type { Project } from '~~/shared/types'
import type { TocItem } from '~~/shared/pageDoc'

const route = useRoute()
const { data } = await useFetch<{ project: Project; html: string; toc: TocItem[]; minutes: number; next: Project }>(`/api/projects/${route.params.slug}`)
if (!data.value) throw createError({ statusCode: 404, statusMessage: 'Project not found', fatal: true })
const p = computed(() => data.value!.project)
const next = computed(() => data.value!.next)
const { data: site } = await useSite()
const figNo = computed(() => {
  const f = site.value?.projects.filter((x) => x.featured).findIndex((x) => x.id === p.value.id) ?? -1
  return f >= 0 ? `FIG. ${pad2(f + 1)}` : `BUILD · ${p.value.year ?? ''}`
})
const roleLink = computed(() => {
  const e = p.value.experience
  return e ? (e.has_page ? `/experience/${e.slug}` : `/experience#exp-${e.id}`) : ''
})
/* .ZURU / Work / <where it was built> / <project>: the role links to its page, or its place on the timeline */
const crumbs = computed(() => [
  { label: '.ZURU', to: '/' },
  { label: 'Work', to: '/#work' },
  ...(p.value.experience ? [{ label: p.value.experience.organisation, to: roleLink.value }] : []),
  { label: p.value.title },
])
usePageMeta({ title: p.value.title, description: p.value.summary, image: p.value.cover, type: 'article' })
</script>

<template>
  <div>
    <ReadingProgress v-if="data!.minutes >= 3" />
    <ArticleLayout :kicker="figNo" :title="p.title" :lead="p.summary" :crumbs="crumbs" split>
      <template #meta>
        <ul class="stack">
          <li v-for="s in p.stack" :key="s"><UiTag>{{ s }}</UiTag></li>
        </ul>
      </template>

      <template #media>
        <!-- the preview player: interactive demo, video or image, whichever the project has first -->
        <div class="wrap media"><ProjectPreview :p="p" /></div>
      </template>

      <!-- details beside the text on wide screens, above it on phones -->
      <template #aside>
        <!-- wide screens only: the header has scrolled away by the time this column is all you see -->
        <div class="side-head">
          <p class="side-title"><span v-if="p.icon" class="side-icon" aria-hidden="true">{{ p.icon }}</span>{{ p.title }}</p>
          <p class="side-sum">{{ p.summary }}</p>
        </div>
        <dl class="details">
          <div v-if="p.year"><dt class="label">Year</dt><dd>{{ p.year }}</dd></div>
          <div v-if="p.experience">
            <dt class="label">Built during</dt>
            <dd>
              <NuxtLink :to="roleLink" class="exp-link">{{ p.experience.role }}, {{ p.experience.organisation }}</NuxtLink>
              <span class="exp-when label">{{ fmtMonth(p.experience.start) }} → {{ fmtMonth(p.experience.end) }}</span>
              <span v-if="p.experience.tag" class="tag-chip" :style="{ '--tag': p.experience.tag.color }">{{ p.experience.tag.name }}</span>
            </dd>
          </div>
          <div v-if="p.links.length">
            <dt class="label">Links</dt>
            <dd class="links">
              <a v-for="l in p.links" :key="l.url" :href="l.url" target="_blank" rel="noopener">{{ l.label }} ↗</a>
            </dd>
          </div>
          <div v-if="p.posts?.length">
            <dt class="label">Writing</dt>
            <dd class="links">
              <NuxtLink v-for="w in p.posts" :key="w.id" :to="`/blog/${w.slug}`">{{ w.title }} →</NuxtLink>
            </dd>
          </div>
        </dl>
        <PageToc v-if="data!.toc.length >= 3" class="toc" :toc="data!.toc" />
      </template>

      <dl v-if="p.problem || p.role || p.result" class="facts">
        <div v-if="p.problem"><dt class="label">Problem</dt><dd>{{ p.problem }}</dd></div>
        <div v-if="p.role"><dt class="label">My role</dt><dd>{{ p.role }}</dd></div>
        <div v-if="p.result"><dt class="label">Result</dt><dd>{{ p.result }}</dd></div>
      </dl>

      <ProseBody v-if="data!.html" class="body" :html="data!.html" :label="p.title" />

      <section v-if="p.media.length" class="gallery" aria-labelledby="gallery-title">
        <h2 id="gallery-title" class="label gallery-head">Gallery <span class="muted">· {{ pad2(p.media.length) }}</span></h2>
        <MediaGallery :items="p.media" :layout="p.media.length >= 3 ? 'scroll' : 'auto'" :label="p.title" />
      </section>

      <template #footer>
        <NuxtLink :to="`/work/${next.slug}`" class="next">
          <div class="next-media">
            <video v-if="isVideo(next.cover)" :src="next.cover!" muted loop playsinline autoplay preload="metadata" aria-hidden="true" />
            <img v-else-if="next.cover" :src="next.cover" alt="" loading="lazy">
            <span v-else class="next-blank label" aria-hidden="true">{{ next.title.slice(0, 2) }}</span>
          </div>
          <div class="next-text">
            <span class="label">Next project</span>
            <strong>{{ next.title }} →</strong>
            <span class="next-sum">{{ next.summary }}</span>
          </div>
        </NuxtLink>
      </template>
    </ArticleLayout>
  </div>
</template>

<style scoped>
.muted { color: var(--c-muted); }
.stack { display: flex; flex-wrap: wrap; gap: var(--s-2); margin-top: var(--s-4); padding: 0; list-style: none; }
.media { margin-bottom: var(--s-7); }
.media:empty { display: none; }

.side-head { display: none; }
@media (min-width: 72rem) {
  .side-head { display: grid; gap: var(--s-1); margin-bottom: var(--s-4); }
}
.side-title { font-size: var(--t-lg); font-weight: 600; line-height: 1.2; }
.side-icon { margin-right: var(--s-2); }
.side-sum { color: var(--c-muted); font-size: var(--t-sm); line-height: var(--lh-snug); }
.details { display: grid; gap: var(--s-3); margin: 0; }
.details > div { display: grid; gap: var(--s-1); padding-top: var(--s-2); border-top: var(--b-dash); }
.details dd { margin: 0; font-size: var(--t-sm); }
.details .tag-chip { margin-top: var(--s-1); }
.exp-link { color: var(--c-text); }
.exp-when { display: block; margin-top: 2px; color: var(--c-muted); }
.links { display: grid; gap: var(--s-1); }
.links a { color: var(--c-text); text-decoration: none; }
.links a:hover { color: var(--c-accent); }
.toc { margin-top: var(--s-5); }
@media (max-width: 71.99rem) {
  .details { grid-template-columns: repeat(auto-fill, minmax(12rem, 1fr)); }
}

.facts { display: grid; gap: var(--s-4); margin: 0; }
.facts > div { display: grid; gap: var(--s-1); padding-top: var(--s-3); border-top: var(--b-dash); }
@media (min-width: 40rem) { .facts > div { grid-template-columns: 8rem 1fr; } }
.facts dd { margin: 0; font-size: var(--t-lg); line-height: var(--lh-snug); }
.body { margin-top: var(--s-6); }
.facts + .body { padding-top: var(--s-5); border-top: var(--b-line); }
.gallery { display: grid; gap: var(--s-3); margin-top: var(--s-6); }
.gallery-head { font-weight: 400; }

.next { display: grid; grid-template-columns: 10rem 1fr; gap: var(--s-4); align-items: center; padding: var(--s-3); border: var(--b-line); background: var(--c-card); color: var(--c-text); text-decoration: none; transition: border-color var(--d-fast) var(--ease); }
.next:hover { border-color: var(--c-accent); }
.next-media { aspect-ratio: 16 / 10; overflow: hidden; border: var(--b-line); background: var(--c-bg-deep); display: grid; place-items: center; }
.next-media :is(img, video) { width: 100%; height: 100%; object-fit: cover; }
.next-blank { font-size: var(--t-lg); color: var(--c-muted); text-transform: uppercase; }
.next-text { display: grid; gap: var(--s-1); min-width: 0; }
.next-text strong { font-size: var(--t-xl); font-weight: 600; }
.next-sum { color: var(--c-muted); font-size: var(--t-sm); }
@media (max-width: 40rem) { .next { grid-template-columns: 1fr; } }
</style>
