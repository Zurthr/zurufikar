<script setup lang="ts">
/* The page's sections. On wide screens it sits beside the text and marks the one you're reading; on phones it folds into "Contents". */
import type { TocItem } from '~~/shared/pageDoc'

const props = defineProps<{ toc: TocItem[] }>()
const active = ref('')
let raf = 0
function spy() {
  raf = 0
  let current = props.toc[0]?.id ?? ''
  for (const t of props.toc) {
    const el = document.getElementById(t.id)
    if (el && el.getBoundingClientRect().top < 140) current = t.id
  }
  active.value = current
}
const onScroll = () => { if (!raf) raf = requestAnimationFrame(spy) }
onMounted(() => { spy(); window.addEventListener('scroll', onScroll, { passive: true }) })
onBeforeUnmount(() => { window.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf) })
</script>

<template>
  <nav class="toc" aria-label="Contents">
    <details class="toc-fold">
      <summary class="label">Contents · {{ toc.length }}</summary>
      <ol>
        <li v-for="t in toc" :key="t.id" :class="`l${t.level}`"><a :href="`#${t.id}`">{{ t.text }}</a></li>
      </ol>
    </details>
    <div class="toc-side">
      <p class="label">On this page</p>
      <ol>
        <li v-for="t in toc" :key="t.id" :class="`l${t.level}`">
          <a :href="`#${t.id}`" :aria-current="active === t.id ? 'location' : undefined">{{ t.text }}</a>
        </li>
      </ol>
    </div>
  </nav>
</template>

<style scoped>
.toc ol { margin: var(--s-2) 0 0; padding: 0; list-style: none; }
.toc li + li { margin-top: var(--s-1); }
.toc li.l3 { padding-left: var(--s-3); }
.toc a { display: block; padding: 2px 0 2px var(--s-2); border-left: 2px solid transparent; color: var(--c-muted); font-size: var(--t-sm); line-height: 1.35; text-decoration: none; }
.toc a:hover { color: var(--c-text); }
.toc a[aria-current] { border-left-color: var(--c-accent); color: var(--c-text); }
.toc-fold { padding: var(--s-2) var(--s-3); border: var(--b-line); background: var(--c-card); }
.toc-fold summary { cursor: pointer; }
.toc-side { display: none; }
@media (min-width: 72rem) {
  .toc-fold { display: none; }
  .toc-side { display: block; }
}
</style>
