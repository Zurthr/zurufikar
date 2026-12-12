<script setup lang="ts">
import type { Project } from '~~/shared/types'
const props = defineProps<{ project: Project; n: number }>()
const fig = computed(() => `FIG. ${pad2(props.n)}`)
</script>

<template>
  <article v-reveal class="fig">
    <CornerMarks />
    <NuxtLink :to="`/work/${project.slug}`" class="fig-media" :aria-label="`${project.title}, case study`" tabindex="-1">
      <video v-if="isVideo(project.cover)" :src="project.cover!" muted loop playsinline autoplay preload="metadata" aria-hidden="true" />
      <img v-else-if="project.cover" :src="project.cover" alt="" loading="lazy">
      <div v-else class="fig-placeholder" aria-hidden="true">
        <span class="display">{{ project.title.slice(0, 1) }}</span>
      </div>
      <span class="fig-label label">{{ fig }}</span>
    </NuxtLink>

    <div class="fig-body">
      <h3 class="display"><NuxtLink :to="`/work/${project.slug}`">{{ project.title }}</NuxtLink></h3>
      <p class="fig-summary">{{ project.summary }}</p>
      <dl class="fig-facts">
        <template v-if="project.problem"><dt class="label">Problem</dt><dd>{{ project.problem }}</dd></template>
        <template v-if="project.role"><dt class="label">Role</dt><dd>{{ project.role }}</dd></template>
        <template v-if="project.result"><dt class="label">Result</dt><dd>{{ project.result }}</dd></template>
      </dl>
      <div class="fig-foot">
        <ul class="fig-stack" aria-label="Stack">
          <li v-for="s in project.stack" :key="s"><UiTag>{{ s }}</UiTag></li>
        </ul>
        <NuxtLink :to="`/work/${project.slug}`" class="fig-more label">Read →</NuxtLink>
      </div>
    </div>
  </article>
</template>

<style scoped>
.fig {
  position: relative;
  display: grid;
  border: var(--b-line);
  background: var(--c-card);
}
@media (min-width: 52rem) {
  .fig { grid-template-columns: 1.1fr 1fr; }
  .fig:nth-child(even) .fig-media { order: 2; border-left: var(--b-line); border-right: 0; }
}
.fig-media {
  position: relative;
  display: block;
  aspect-ratio: 16 / 10;
  overflow: hidden;
  border-bottom: var(--b-line);
  background: var(--c-bg-deep);
}
@media (min-width: 52rem) {
  .fig-media { aspect-ratio: auto; min-height: 22rem; border-bottom: 0; border-right: var(--b-line); }
}
.fig-media video,
.fig-media img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform var(--d-slow) var(--ease);
}
.fig:hover .fig-media video,
.fig:hover .fig-media img { transform: scale(1.03); }
.fig-placeholder {
  display: grid;
  place-items: center;
  height: 100%;
  min-height: 14rem;
  background-image: radial-gradient(var(--c-line) var(--b-width), transparent var(--b-width));
  background-size: var(--s-3) var(--s-3);
}
.fig-placeholder span {
  font-size: var(--t-3xl);
  color: var(--c-line);
}
.fig-label {
  position: absolute;
  left: var(--s-3);
  top: var(--s-3);
  padding: 0 var(--s-2);
  background: var(--c-bg);
  border: var(--b-line);
  color: var(--c-accent);
}
.fig-body {
  display: flex;
  flex-direction: column;
  gap: var(--s-3);
  padding: var(--s-5);
}
.fig-body h3 { font-size: var(--t-2xl); }
.fig-body h3 a { text-decoration: none; }
.fig-summary { color: var(--c-muted); font-size: var(--t-lg); line-height: var(--lh-snug); }
.fig-facts {
  display: grid;
  grid-template-columns: max-content 1fr;
  gap: var(--s-2) var(--s-3);
  margin: 0;
  padding-top: var(--s-3);
  border-top: var(--b-dash);
  font-size: var(--t-sm);
}
.fig-facts dt { padding-top: 0.15em; }
.fig-facts dd { margin: 0; }
.fig-foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--s-3);
  margin-top: auto;
  padding-top: var(--s-3);
}
.fig-stack { display: flex; flex-wrap: wrap; gap: var(--s-2); padding: 0; list-style: none; }
.fig-more { color: var(--c-text); text-decoration: none; }
.fig-more:hover { color: var(--c-accent); }
</style>
