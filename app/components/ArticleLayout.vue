<script setup lang="ts">
/* A post, project or role page. With an aside (contents, details) the body gets a side column on wide screens. */
defineProps<{ kicker: string; title: string; lead?: string; back: { to: string; label: string } }>()
</script>

<template>
  <article class="article" :class="{ 'has-aside': $slots.aside }">
    <header class="wrap article-head">
      <NuxtLink :to="back.to" class="label back">← {{ back.label }}</NuxtLink>
      <p class="label kicker">{{ kicker }}</p>
      <h1 class="display">{{ title }}</h1>
      <p v-if="lead" class="lead">{{ lead }}</p>
      <slot name="meta" />
    </header>
    <slot name="media" />
    <div class="wrap article-body">
      <aside v-if="$slots.aside" class="article-aside">
        <div class="aside-inner"><slot name="aside" /></div>
      </aside>
      <div class="article-main">
        <slot />
      </div>
    </div>
    <footer v-if="$slots.footer" class="wrap article-foot">
      <slot name="footer" />
    </footer>
  </article>
</template>

<style scoped>
.article { --w-article: calc(var(--w-prose) + 2 * var(--gutter)); }
.article.has-aside { --w-article: calc(var(--w-prose) + 15rem + var(--s-7) + 2 * var(--gutter)); }
.article-head { padding-block: var(--s-7) var(--s-6); max-width: var(--w-article); margin-inline: auto; }
.article-head > * { max-width: var(--w-prose); }
.back { display: inline-block; margin-bottom: var(--s-5); text-decoration: none; }
.back:hover { color: var(--c-accent); }
.kicker { color: var(--c-accent); margin-bottom: var(--s-2); }
.article-head h1 { font-size: calc(var(--t-2xl) * 1.4); }
.lead { margin-top: var(--s-3); font-size: var(--t-lg); color: var(--c-muted); line-height: var(--lh-snug); }
.article-body { max-width: var(--w-article); margin-inline: auto; padding-bottom: var(--s-8); }
.article-main { min-width: 0; max-width: var(--w-prose); }
.article-aside { max-width: var(--w-prose); margin-bottom: var(--s-6); }
@media (min-width: 72rem) {
  .has-aside .article-body { display: grid; grid-template-columns: minmax(0, var(--w-prose)) 15rem; gap: var(--s-7); align-items: start; }
  .article-aside { grid-column: 2; grid-row: 1; max-width: none; margin: 0; align-self: stretch; }
  .aside-inner { position: sticky; top: calc(var(--nav-h) + var(--s-4)); max-height: calc(100vh - var(--nav-h) - var(--s-6)); overflow-y: auto; }
  .article-main { grid-column: 1; grid-row: 1; }
}
.article-foot { max-width: var(--w-article); margin-inline: auto; padding-block: var(--s-5) var(--s-8); border-top: var(--b-dash); }
</style>
