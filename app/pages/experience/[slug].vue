<script setup lang="ts">
/* One role's own page: what it was, the story (the body), photos, and the work and writing from it */
import type { Experience, ExperienceRef, Project } from '~~/shared/types'
import type { TocItem } from '~~/shared/pageDoc'

type RolePage = { experience: Experience; html: string; toc: TocItem[]; minutes: number; older: ExperienceRef | null; newer: ExperienceRef | null; projects: Project[] }
const route = useRoute()
const { data } = await useFetch<RolePage>(`/api/experiences/${route.params.slug}`)
if (!data.value) throw createError({ statusCode: 404, statusMessage: 'Role not found', fatal: true })
const e = computed(() => data.value!.experience)
const where = computed(() => [e.value.location, e.value.mode ? capitalize(e.value.mode) : ''].filter(Boolean).join(' · '))
const link = (r: ExperienceRef) => (r.has_page ? `/experience/${r.slug}` : `/experience#exp-${r.id}`)
usePageMeta({
  title: `${e.value.role}, ${e.value.organisation}`,
  description: e.value.bullets[0] ?? `${e.value.role} at ${e.value.organisation}, ${fmtMonth(e.value.start)} to ${fmtMonth(e.value.end)}.`,
  image: e.value.cover ?? e.value.media.find((m) => m.kind === 'image')?.src,
  type: 'article',
})
</script>

<template>
  <div>
    <ReadingProgress v-if="data!.minutes >= 3" />
    <ArticleLayout :kicker="`Experience · ${e.organisation}`" :title="e.role" :crumbs="[{ label: '.ZURU', to: '/' }, { label: 'Experience', to: '/experience' }, { label: e.organisation, to: `/experience#exp-${e.id}` }, { label: e.role }]">
      <template #meta>
        <p class="label meta">
          <span>{{ fmtMonth(e.start) }} → {{ fmtMonth(e.end) }}</span>
          <span aria-hidden="true">·</span>
          <span>{{ spanMonths(e.start, e.end) }}</span>
          <template v-if="where"><span aria-hidden="true">·</span><span>{{ where }}</span></template>
          <span v-if="e.tag" class="tag-chip" :style="{ '--tag': e.tag.color }">{{ e.tag.name }}</span>
        </p>
      </template>

      <template v-if="e.cover && !isVideo(e.cover)" #media>
        <div class="wrap cover"><img :src="e.cover" alt="" :style="e.cover_pos != null ? { objectPosition: `50% ${e.cover_pos}%` } : undefined"></div>
      </template>

      <template v-if="data!.toc.length >= 3 || e.projects?.length || e.posts?.length" #aside>
        <PageToc v-if="data!.toc.length >= 3" :toc="data!.toc" />
        <div v-if="e.posts?.length" class="side-block">
          <p class="label">Writing</p>
          <NuxtLink v-for="w in e.posts" :key="w.id" :to="`/blog/${w.slug}`">{{ w.title }} →</NuxtLink>
        </div>
      </template>

      <ul v-if="e.bullets.length" class="bullets">
        <li v-for="(b, i) in e.bullets" :key="i">{{ b }}</li>
      </ul>

      <ProseBody v-if="data!.html" class="body" :html="data!.html" :label="`${e.role}, ${e.organisation}`" />

      <section v-if="e.media.length" class="block" aria-labelledby="photos-title">
        <h2 id="photos-title" class="label">Photos <span class="muted">· {{ pad2(e.media.length) }}</span></h2>
        <MediaGallery :items="e.media" :layout="e.media.length >= 3 ? 'scroll' : 'auto'" :label="`${e.role}, ${e.organisation}`" />
      </section>

      <section v-if="data!.projects.length" class="block" aria-labelledby="built-title">
        <h2 id="built-title" class="label">Built in this role</h2>
        <ul class="projects">
          <li v-for="p in data!.projects" :key="p.id">
            <NuxtLink :to="`/work/${p.slug}`" class="proj">
              <div class="proj-media">
                <video v-if="isVideo(p.cover)" :src="p.cover!" muted loop playsinline autoplay preload="metadata" aria-hidden="true" />
                <img v-else-if="p.cover" :src="p.cover" alt="" loading="lazy">
                <span v-else class="proj-blank label" aria-hidden="true">{{ p.title.slice(0, 2) }}</span>
              </div>
              <div class="proj-text">
                <strong>{{ p.title }} →</strong>
                <span class="proj-sum">{{ p.summary }}</span>
                <span v-if="p.stack.length" class="proj-stack"><UiTag v-for="s in p.stack.slice(0, 4)" :key="s">{{ s }}</UiTag></span>
              </div>
            </NuxtLink>
          </li>
        </ul>
      </section>

      <template #footer>
        <nav class="pager" aria-label="Other roles">
          <NuxtLink v-if="data!.older" :to="link(data!.older)" class="pager-link">
            <span class="label">← Before this</span>
            <strong>{{ data!.older.role }}</strong>
            <span class="muted">{{ data!.older.organisation }}</span>
          </NuxtLink>
          <span v-else />
          <NuxtLink v-if="data!.newer" :to="link(data!.newer)" class="pager-link next">
            <span class="label">After this →</span>
            <strong>{{ data!.newer.role }}</strong>
            <span class="muted">{{ data!.newer.organisation }}</span>
          </NuxtLink>
        </nav>
      </template>
    </ArticleLayout>
  </div>
</template>

<style scoped>
.muted { color: var(--c-muted); }
.meta { display: flex; flex-wrap: wrap; align-items: center; gap: var(--s-2); margin-top: var(--s-4); }
.cover { margin-bottom: var(--s-6); }
.cover img { width: 100%; max-height: 28rem; object-fit: cover; border: var(--b-line); }
.side-block { display: grid; gap: var(--s-1); margin-top: var(--s-5); font-size: var(--t-sm); }
.side-block:first-child { margin-top: 0; }
.side-block a { color: var(--c-text); text-decoration: none; }
.side-block a:hover { color: var(--c-accent); }
.bullets { padding-left: var(--s-4); font-size: var(--t-lg); line-height: var(--lh-snug); }
.bullets li + li { margin-top: var(--s-2); }
.bullets li::marker { color: var(--c-accent); content: '– '; }
.body { margin-top: var(--s-6); }
.bullets + .body { padding-top: var(--s-5); border-top: var(--b-line); }
.block { display: grid; gap: var(--s-3); margin-top: var(--s-7); }
.block h2 { font-weight: 400; }
.projects { display: grid; gap: var(--s-3); padding: 0; list-style: none; }
.proj { display: grid; grid-template-columns: 9rem 1fr; gap: var(--s-3); padding: var(--s-2); border: var(--b-line); background: var(--c-card); color: var(--c-text); text-decoration: none; transition: border-color var(--d-fast) var(--ease); }
.proj:hover { border-color: var(--c-accent); }
.proj-media { display: grid; place-items: center; aspect-ratio: 16 / 10; overflow: hidden; background: var(--c-bg-deep); }
.proj-media :is(img, video) { width: 100%; height: 100%; object-fit: cover; }
.proj-blank { color: var(--c-muted); text-transform: uppercase; }
.proj-text { display: grid; gap: var(--s-1); align-content: start; min-width: 0; }
.proj-sum { color: var(--c-muted); font-size: var(--t-sm); }
.proj-stack { display: flex; flex-wrap: wrap; gap: var(--s-1); }
.pager { display: grid; grid-template-columns: 1fr 1fr; gap: var(--s-3); }
.pager-link { display: grid; gap: 2px; padding: var(--s-3); border: var(--b-line); color: var(--c-text); text-decoration: none; transition: border-color var(--d-fast) var(--ease); }
.pager-link:hover { border-color: var(--c-accent); }
.pager-link.next { text-align: right; }
@media (max-width: 40rem) { .pager { grid-template-columns: 1fr; } .pager-link.next { text-align: left; } .proj { grid-template-columns: 1fr; } }
</style>
