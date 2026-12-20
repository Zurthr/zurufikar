<script setup lang="ts">
/*
 * First-load screen: the ZURU wordmark with its star running back and forth
 * underneath, drawing a pixel line as the page's pictures come in. Once ~70%
 * are in (the rest keep loading behind), the star hops up into its place in
 * the logo and the screen steps away. A visitor whose pictures are already
 * cached (they've finished it once before) never sees it: a tiny script in the
 * head marks <html> before the first paint, and the screen stays hidden.
 */
import { cellsPath, wordmarkCells } from '~~/shared/wordmark'

const { word, star, width } = wordmarkCells()
const wordPath = cellsPath(word)
const starPath = cellsPath(star)
const STAR_X = width - 7 // where the star sits in the logo
const TRACK = width // how far it runs: the word's full width

const KEY = 'zuru-loaded'
useHead({ script: [{ key: 'zuru-loaded', innerHTML: `try{localStorage.getItem('${KEY}')&&document.documentElement.classList.add('zuru-seen')}catch(e){}` }] })

const st = usePreloadState()
const gone = ref(false)
const done = ref(false)
const leaving = ref(false)
const runner = ref<SVGGElement>()
const progress = computed(() => (st.value.total ? Math.min(1, st.value.done / st.value.total / 0.7) : 0))

let timer: ReturnType<typeof setTimeout> | undefined
function finish() {
  if (done.value) return
  done.value = true
  // freeze the runner where it is, then hop it up into the logo
  const g = runner.value
  if (g) {
    const m = new DOMMatrix(getComputedStyle(g).transform)
    g.style.animation = 'none'
    g.style.transform = `translate(${m.e}px, ${m.f}px)`
    void g.getBoundingClientRect()
    setTimeout(() => { g.style.transform = 'translate(0px, 0px)' }, 30)
  }
  setTimeout(() => { leaving.value = true }, 520)
  setTimeout(() => { gone.value = true; document.documentElement.style.overflow = '' }, 860)
  try { localStorage.setItem(KEY, '1') } catch {}
}

onMounted(async () => {
  // cached visit: nothing to show, the pictures keep loading in the background anyway
  if (document.documentElement.classList.contains('zuru-seen')) { gone.value = true; return }
  document.documentElement.style.overflow = 'hidden'
  await document.fonts?.ready
  // done when ~70% of the queued pictures are in, or after 8 s whatever happens
  watch(progress, (p) => { if (p >= 1) finish() }, { immediate: true })
  timer = setTimeout(finish, 8000)
  // nothing to wait for at all: go
  setTimeout(() => { if (!st.value.total) finish() }, 300)
})
onBeforeUnmount(() => { clearTimeout(timer); document.documentElement.style.overflow = '' })
</script>

<template>
  <div v-if="!gone" class="load" :class="{ done, leaving }" role="status" aria-live="polite" aria-label="Loading">
    <svg class="load-mark" :viewBox="`0 -1 ${width} 17`" shape-rendering="crispEdges" aria-hidden="true">
      <path :d="wordPath" class="w" />
      <!-- the line the star draws, filling as the pictures come in -->
      <rect x="0" y="13" :width="width" height="1" class="track" />
      <rect x="0" y="13" :width="width * progress" height="1" class="line" />
      <!-- the star: runs under the word, then hops into the logo -->
      <g ref="runner" class="runner" :style="{ '--track': `${TRACK}px`, '--home': `${-STAR_X}px` }">
        <path :d="starPath" class="s" />
      </g>
    </svg>
    <p class="load-pct">{{ Math.round(progress * 100) }}%</p>
  </div>
</template>

<style scoped>
.load {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: grid;
  place-content: center;
  justify-items: center;
  gap: var(--s-4);
  background: var(--c-bg);
  opacity: 0;
  animation: load-in 0.01s 0.35s forwards; /* only shows if loading takes a moment */
}
@keyframes load-in { to { opacity: 1; } }
:global(.zuru-seen .load) { display: none; }
.load.leaving { animation: none; opacity: 0; transition: opacity 0.3s steps(3); }
.load-mark { width: min(70vw, 22rem); height: auto; overflow: visible; }
.w { fill: var(--c-text); }
.track { fill: var(--c-line); }
.line { fill: var(--c-accent); }
.s { fill: var(--c-accent); }
/* under the word: from the left edge of the line to its right end, back and forth, in hard steps */
.runner {
  transform: translate(var(--home), 11px);
  animation: run 1.4s steps(20) infinite alternate;
  transition: transform 0.42s steps(5);
}
@keyframes run {
  from { transform: translate(var(--home), 11px); }
  to { transform: translate(calc(var(--home) + var(--track) - 7px), 11px); }
}
.load-pct { margin: 0; font-family: var(--f-mono); font-size: var(--t-xs); letter-spacing: var(--tracking-label); color: var(--c-muted); }
.done .load-pct { color: var(--c-accent); }
@media (prefers-reduced-motion: reduce) { .runner { animation: none; } }
</style>
