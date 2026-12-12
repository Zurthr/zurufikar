<script setup lang="ts">
import type { Post } from '~~/shared/types'
const { data: posts } = await useFetch<Omit<Post, 'body'>[]>('/api/posts')
usePageMeta({ title: 'Writing', description: 'Notes on building AI products and data systems.' })
</script>

<template>
  <div class="wrap page">
    <header class="page-head">
      <p class="label accent">Writing</p>
      <h1>Notes from the workbench</h1>
      <p class="lead">On building AI products and data systems. <a href="/rss.xml">RSS feed</a>.</p>
    </header>
    <div v-if="posts?.length" class="posts">
      <BlogCard v-for="p in posts" :key="p.id" :post="p" />
    </div>
    <p v-else class="lead">First posts are on the way.</p>
  </div>
</template>

<style scoped>
.page { padding-bottom: var(--s-8); }
.page-head { max-width: var(--w-prose); padding-block: var(--s-7) var(--s-6); }
.page-head h1 { font-size: var(--t-3xl); line-height: var(--lh-tight); letter-spacing: -0.035em; }
.lead { margin-top: var(--s-3); color: var(--c-muted); font-size: var(--t-lg); }
.posts { display: grid; gap: var(--s-4); }
@media (min-width: 52rem) { .posts { grid-template-columns: repeat(2, 1fr); } }
</style>
