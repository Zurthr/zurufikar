<script setup lang="ts">
defineProps<{ kicker: string; title: string; lead?: string; back: { to: string; label: string } }>()
</script>

<template>
  <article class="article">
    <header class="wrap article-head">
      <NuxtLink :to="back.to" class="label back">← {{ back.label }}</NuxtLink>
      <p class="label kicker">{{ kicker }}</p>
      <h1>{{ title }}</h1>
      <p v-if="lead" class="lead">{{ lead }}</p>
      <slot name="meta" />
    </header>
    <slot name="media" />
    <div class="wrap article-body">
      <slot />
    </div>
    <footer v-if="$slots.footer" class="wrap article-foot">
      <slot name="footer" />
    </footer>
  </article>
</template>

<style scoped>
.article-head { padding-block: var(--s-7) var(--s-6); max-width: calc(var(--w-prose) + 2 * var(--gutter)); margin-inline: auto; }
.back { display: inline-block; margin-bottom: var(--s-5); text-decoration: none; }
.back:hover { color: var(--c-accent); }
.kicker { color: var(--c-accent); margin-bottom: var(--s-2); }
.article-head h1 { font-size: var(--t-2xl); line-height: var(--lh-tight); }
.lead { margin-top: var(--s-3); font-size: var(--t-lg); color: var(--c-muted); line-height: var(--lh-snug); }
.article-body { max-width: calc(var(--w-prose) + 2 * var(--gutter)); margin-inline: auto; padding-bottom: var(--s-8); }
.article-foot { max-width: calc(var(--w-prose) + 2 * var(--gutter)); margin-inline: auto; padding-block: var(--s-5) var(--s-8); border-top: var(--b-dash); }
</style>
