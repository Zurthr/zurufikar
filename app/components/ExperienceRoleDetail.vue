<script setup lang="ts">
import type { Experience } from '~~/shared/types'
defineProps<{ item: Experience; compact?: boolean }>()
</script>

<template>
  <!-- display: contents, so it doesn't change the layout; phones may turn it into a scroll area -->
  <div class="role-more">
    <ul v-if="item.bullets.length" class="bullets" :class="{ small: compact }">
      <li v-for="(b, i) in item.bullets" :key="i">{{ b }}</li>
    </ul>

    <!-- projects built in this role -->
    <template v-if="item.projects?.length">
      <p v-if="compact" class="built label">
        Built:
        <NuxtLink v-for="p in item.projects" :key="p.id" :to="`/work/${p.slug}`">{{ p.title }}</NuxtLink>
      </p>
      <ul v-else class="projects" aria-label="Projects from this role">
        <li v-for="p in item.projects" :key="p.id">
          <NuxtLink :to="`/work/${p.slug}`" class="proj">
            <div class="proj-media">
              <video v-if="isVideo(p.cover)" :src="p.cover!" muted loop playsinline autoplay preload="metadata" aria-hidden="true" />
              <img v-else-if="p.cover" :src="p.cover" alt="" loading="lazy">
              <span v-else class="proj-blank label" aria-hidden="true">{{ p.title.slice(0, 2) }}</span>
            </div>
            <div class="proj-text">
              <span class="label proj-eyebrow">Project<template v-if="p.year"> · {{ p.year }}</template><template v-if="p.featured"> · Highlight</template></span>
              <strong>{{ p.title }}</strong>
              <span class="proj-sum">{{ p.summary }}</span>
              <span v-if="p.stack.length" class="proj-stack"><UiTag v-for="s in p.stack.slice(0, 4)" :key="s">{{ s }}</UiTag></span>
            </div>
          </NuxtLink>
        </li>
      </ul>
    </template>

    <!-- writing about this role -->
    <p v-if="item.posts?.length" class="writing label">
      Writing:
      <NuxtLink v-for="p in item.posts" :key="p.id" :to="`/blog/${p.slug}`">{{ p.title }}</NuxtLink>
    </p>
  </div>
</template>

<style scoped>
.role-more { display: contents; }
.bullets { margin-top: var(--s-2); padding-left: var(--s-3); color: var(--c-text); font-size: var(--t-sm); }
.bullets.small { font-size: 0.75rem; } /* the home page tickets */
.bullets li + li { margin-top: var(--s-1); }
.bullets li::marker { color: var(--c-accent); content: '– '; }

.projects { display: grid; gap: var(--s-3); margin-top: var(--s-3); padding: 0; list-style: none; }
.proj {
  display: grid;
  grid-template-columns: 8rem 1fr;
  gap: var(--s-3);
  padding: var(--s-2);
  border: var(--b-line);
  background: var(--c-card);
  color: var(--c-text);
  text-decoration: none;
  transition: border-color var(--d-fast) ease;
}
.proj:hover, .proj:focus-visible { border-color: var(--c-accent); }
.proj-media { aspect-ratio: 4 / 3; overflow: hidden; border: var(--b-line); background: var(--c-bg-deep); }
.proj-media img, .proj-media video { width: 100%; height: 100%; object-fit: cover; }
.proj-blank { display: grid; place-items: center; height: 100%; font-size: var(--t-xl); color: var(--c-line); text-transform: uppercase; }
.proj-text { display: grid; align-content: start; gap: var(--s-1); min-width: 0; }
.proj-eyebrow { color: var(--c-accent); }
.proj-sum { color: var(--c-muted); font-size: var(--t-sm); line-height: var(--lh-snug); }
.proj-stack { display: flex; flex-wrap: wrap; gap: var(--s-1); margin-top: var(--s-1); }
@media (max-width: 30rem) { .proj { grid-template-columns: 1fr; } }

.built, .writing { display: flex; flex-wrap: wrap; gap: var(--s-1) var(--s-3); margin-top: var(--s-2); color: var(--c-muted); }
.built a, .writing a { color: var(--c-text); text-underline-offset: 0.2em; }
.built a:hover, .writing a:hover { color: var(--c-accent); }
</style>
