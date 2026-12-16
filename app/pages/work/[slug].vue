<script setup lang="ts">
import type { Project } from '~~/shared/types'
const route = useRoute()
const { data } = await useFetch<{ project: Project; next: Project }>(`/api/projects/${route.params.slug}`)
if (!data.value) throw createError({ statusCode: 404, statusMessage: 'Project not found', fatal: true })
const p = computed(() => data.value!.project)
const { data: site } = await useSite()
const figNo = computed(() => {
  const f = site.value?.projects.filter((x) => x.featured).findIndex((x) => x.id === p.value.id) ?? -1
  return f >= 0 ? `FIG. ${pad2(f + 1)}` : `BUILD · ${p.value.year ?? ''}`
})
usePageMeta({ title: p.value.title, description: p.value.summary, image: p.value.cover, type: 'article' })
</script>

<template>
  <ArticleLayout :kicker="figNo" :title="p.title" :lead="p.summary" :back="{ to: '/#work', label: 'All work' }">
    <template #meta>
      <ul class="stack">
        <li v-for="s in p.stack" :key="s"><UiTag>{{ s }}</UiTag></li>
      </ul>
    </template>

    <template #media>
      <div v-if="p.cover" class="wrap media">
        <div class="media-frame">
          <CornerMarks />
          <video v-if="isVideo(p.cover)" :src="p.cover" controls muted loop playsinline preload="metadata" />
          <img v-else :src="p.cover" :alt="`${p.title} screenshot`">
        </div>
      </div>
    </template>

    <dl class="facts">
      <div v-if="p.problem"><dt class="label">Problem</dt><dd>{{ p.problem }}</dd></div>
      <div v-if="p.role"><dt class="label">My role</dt><dd>{{ p.role }}</dd></div>
      <div v-if="p.result"><dt class="label">Result</dt><dd>{{ p.result }}</dd></div>
      <div v-if="p.experience">
        <dt class="label">Built during</dt>
        <dd>
          <NuxtLink :to="`/experience#exp-${p.experience.id}`" class="exp-link">{{ p.experience.role }}, {{ p.experience.organisation }}</NuxtLink>
          <span class="exp-when label">{{ fmtMonth(p.experience.start) }} → {{ fmtMonth(p.experience.end) }}</span>
          <span v-if="p.experience.tag" class="tag-chip" :style="{ '--tag': p.experience.tag.color }">{{ p.experience.tag.name }}</span>
        </dd>
      </div>
      <div v-if="p.year"><dt class="label">Year</dt><dd>{{ p.year }}</dd></div>
      <div v-if="p.posts?.length">
        <dt class="label">Writing</dt>
        <dd class="writing">
          <NuxtLink v-for="w in p.posts" :key="w.id" :to="`/blog/${w.slug}`">{{ w.title }} →</NuxtLink>
        </dd>
      </div>
    </dl>

    <div v-if="p.images.length" class="gallery">
      <img v-for="src in p.images" :key="src" :src="src" alt="" loading="lazy">
    </div>

    <div v-if="p.links.length" class="links">
      <UiButton v-for="l in p.links" :key="l.url" :href="l.url" variant="ghost">{{ l.label }} ↗</UiButton>
    </div>

    <template #footer>
      <p class="label">Next</p>
      <NuxtLink :to="`/work/${data!.next.slug}`" class="next">{{ data!.next.title }} →</NuxtLink>
    </template>
  </ArticleLayout>
</template>

<style scoped>
.gallery { display: grid; gap: var(--s-3); margin-top: var(--s-6); }
.gallery img { border: var(--b-line); }
.stack { display: flex; flex-wrap: wrap; gap: var(--s-2); margin-top: var(--s-4); padding: 0; list-style: none; }
.media { margin-bottom: var(--s-7); }
.media-frame { position: relative; border: var(--b-line); background: var(--c-bg-deep); }
.media-frame video, .media-frame img { width: 100%; max-height: 80vh; object-fit: contain; }
.facts { display: grid; gap: var(--s-4); margin: 0; }
.facts > div { display: grid; gap: var(--s-1); padding-top: var(--s-3); border-top: var(--b-dash); }
@media (min-width: 40rem) { .facts > div { grid-template-columns: 8rem 1fr; } }
.facts dd { margin: 0; font-size: var(--t-lg); line-height: var(--lh-snug); }
.facts dd .tag-chip { margin-left: var(--s-2); vertical-align: middle; }
.exp-when { display: block; margin-top: var(--s-1); color: var(--c-muted); }
.writing { display: grid; gap: var(--s-1); }
.links { display: flex; flex-wrap: wrap; gap: var(--s-3); margin-top: var(--s-6); }
.next { display: inline-block; margin-top: var(--s-1); font-size: var(--t-xl); font-weight: 600; text-decoration: none; }
</style>
