<script setup lang="ts">
import type { Post } from '~~/shared/types'
const route = useRoute()
const { data: post } = await useFetch<Post & { html: string }>(`/api/posts/${route.params.slug}`)
if (!post.value) throw createError({ statusCode: 404, statusMessage: 'Post not found', fatal: true })
usePageMeta({ title: post.value.title, description: post.value.excerpt, image: post.value.cover, type: 'article' })
useHead({ meta: [{ property: 'article:published_time', content: post.value.published_at ?? '' }] })
</script>

<template>
  <ArticleLayout kicker="Writing" :title="post!.title" :lead="post!.excerpt" :back="{ to: '/blog', label: 'All posts' }">
    <template #meta>
      <p class="label meta">
        <time :datetime="post!.published_at ?? undefined">{{ fmtDate(post!.published_at) }}</time>
        <UiTag v-for="t in post!.tags" :key="t">{{ t }}</UiTag>
      </p>
      <p v-if="post!.project || post!.experience" class="label about">
        About
        <NuxtLink v-if="post!.project" :to="`/work/${post!.project.slug}`" class="tag-chip">{{ post!.project.title }}</NuxtLink>
        <NuxtLink v-if="post!.experience" :to="`/experience#exp-${post!.experience.id}`" class="tag-chip" :style="post!.experience.tag ? { '--tag': post!.experience.tag.color } : undefined">{{ post!.experience.role }}, {{ post!.experience.organisation }}</NuxtLink>
      </p>
    </template>
    <template #media>
      <div v-if="post!.cover" class="wrap cover"><img :src="post!.cover" alt=""></div>
    </template>
    <!-- eslint-disable-next-line vue/no-v-html -- admin-authored Markdown -->
    <div class="prose" v-html="post!.html" />
  </ArticleLayout>
</template>

<style scoped>
.meta { display: flex; flex-wrap: wrap; align-items: center; gap: var(--s-2); margin-top: var(--s-4); }
.about { display: flex; flex-wrap: wrap; align-items: center; gap: var(--s-2); margin-top: var(--s-2); }
.about a { text-decoration: none; color: var(--c-text); }
.about a:hover { color: var(--c-accent); }
.cover { margin-bottom: var(--s-6); }
.cover img { width: 100%; border: var(--b-line); }
</style>
