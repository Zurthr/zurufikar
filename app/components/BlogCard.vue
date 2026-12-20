<script setup lang="ts">
import type { Post } from '~~/shared/types'
defineProps<{ post: Omit<Post, 'body'> & { minutes?: number } }>()
</script>

<template>
  <article v-reveal class="card">
    <p class="label"><time :datetime="post.published_at ?? undefined">{{ fmtDate(post.published_at) }}</time><template v-if="post.minutes"> · {{ post.minutes }} min read</template></p>
    <h3><NuxtLink :to="`/blog/${post.slug}`" class="card-link">{{ post.title }}</NuxtLink></h3>
    <p class="card-excerpt">{{ post.excerpt }}</p>
    <ul v-if="post.tags.length || post.project || post.experience" class="card-tags" aria-label="Tags">
      <li v-if="post.project"><span class="tag-chip">{{ post.project.title }}</span></li>
      <li v-if="post.experience"><span class="tag-chip" :style="post.experience.tag ? { '--tag': post.experience.tag.color } : undefined">{{ post.experience.organisation }}</span></li>
      <li v-for="t in post.tags" :key="t"><UiTag>{{ t }}</UiTag></li>
    </ul>
  </article>
</template>

<style scoped>
.card {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--s-2);
  padding: var(--s-4);
  border: var(--b-line);
  background: var(--c-card);
  transition: border-color var(--d-fast) var(--ease);
}
.card:hover, .card:focus-within { border-color: var(--c-accent); }
.card h3 { font-size: var(--t-lg); }
.card-link { text-decoration: none; }
.card-link::after { content: ''; position: absolute; inset: 0; }
.card-excerpt { color: var(--c-muted); font-size: var(--t-sm); }
.card-tags { display: flex; flex-wrap: wrap; gap: var(--s-2); padding: 0; margin-top: auto; padding-top: var(--s-2); list-style: none; }
</style>
