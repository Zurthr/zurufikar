<script setup lang="ts">
/*
 * A post, project or role page. With an aside (contents, details) the body gets a side column on wide screens.
 * crumbs: the trail on top, .ZURU / Work / Huawei / Harbor; every step but the last is a link.
 * split: on wide screens the lead and meta (skills) sit in a column beside the kicker and title.
 */
export interface Crumb { label: string; to?: string }
defineProps<{ kicker: string; title: string; lead?: string; crumbs: Crumb[]; split?: boolean }>()
</script>

<template>
  <article class="article" :class="{ 'has-aside': $slots.aside }">
    <header class="wrap article-head" :class="{ split }">
      <nav class="crumbs" aria-label="Breadcrumb">
        <ol>
          <li v-for="(c, i) in crumbs" :key="i">
            <span v-if="i" class="sep" aria-hidden="true">/</span>
            <NuxtLink v-if="c.to && i < crumbs.length - 1" :to="c.to">{{ c.label }}</NuxtLink>
            <span v-else aria-current="page">{{ c.label }}</span>
          </li>
        </ol>
      </nav>
      <div class="head-main">
        <p class="label kicker">{{ kicker }}</p>
        <h1 class="display">{{ title }}</h1>
      </div>
      <div v-if="lead || $slots.meta" class="head-side">
        <p v-if="lead" class="lead">{{ lead }}</p>
        <slot name="meta" />
      </div>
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
/* the trail: .ZURU / Work / Huawei / Harbor, in the mono label face */
.crumbs { margin-bottom: var(--s-5); font-family: var(--f-mono); font-size: var(--t-sm); }
.crumbs ol { display: flex; flex-wrap: wrap; gap: 0 var(--s-2); margin: 0; padding: 0; list-style: none; }
.crumbs li { display: flex; gap: var(--s-2); min-width: 0; }
.crumbs a { color: var(--c-muted); text-decoration: none; transition: color var(--d-fast) var(--ease); }
.crumbs a:hover, .crumbs a:focus-visible { color: var(--c-accent); }
.crumbs li:first-child a { color: var(--c-text); }
.crumbs .sep { color: var(--c-line); }
.crumbs [aria-current] { overflow: hidden; color: var(--c-accent); white-space: nowrap; text-overflow: ellipsis; }
@media (min-width: 60rem) {
  .article-head.split { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 0 var(--s-7); max-width: var(--w-article); }
  .article-head.split > * { max-width: none; }
  .article-head.split .crumbs { grid-column: 1 / -1; }
  .article-head.split .head-side { align-self: end; padding-left: var(--s-5); border-left: var(--b-dash); }
  .article-head.split .lead { margin-top: 0; font-size: var(--t-md); line-height: var(--lh-body); }
}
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
