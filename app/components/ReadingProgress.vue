<script setup lang="ts">
/* How far through the page you are: a row of blocks across the top that fills in steps */
const props = defineProps<{ target?: string }>() // the element being read; default the article body
const pct = ref(0)
const show = ref(false) // only on pages long enough to need it
const STEPS = 48
let raf = 0
function measure() {
  raf = 0
  const el = document.querySelector<HTMLElement>(props.target ?? '.article-main')
  if (!el) return
  const r = el.getBoundingClientRect()
  const total = r.height - window.innerHeight * 0.6
  show.value = r.height > window.innerHeight * 1.5
  const done = -r.top + window.innerHeight * 0.3
  pct.value = Math.round(Math.min(1, Math.max(0, total > 0 ? done / total : 1)) * STEPS) / STEPS
}
const onScroll = () => { if (!raf) raf = requestAnimationFrame(measure) }
onMounted(() => { measure(); window.addEventListener('scroll', onScroll, { passive: true }); window.addEventListener('resize', onScroll) })
onBeforeUnmount(() => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); cancelAnimationFrame(raf) })
</script>

<template>
  <div v-show="show" class="progress" role="progressbar" aria-label="Reading progress" :aria-valuenow="Math.round(pct * 100)" aria-valuemin="0" aria-valuemax="100">
    <span :style="{ width: `${pct * 100}%` }" />
  </div>
</template>

<style scoped>
.progress { position: fixed; inset: 0 0 auto; z-index: 60; height: 4px; pointer-events: none; }
.progress span {
  display: block;
  height: 100%;
  background: repeating-linear-gradient(90deg, var(--c-accent) 0 10px, transparent 10px 12px);
}
</style>
