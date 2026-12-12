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
.cover { margin-bottom: var(--s-6); }
.cover img { width: 100%; border: var(--b-line); }
</style>
