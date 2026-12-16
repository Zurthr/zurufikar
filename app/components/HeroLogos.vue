<script setup lang="ts">
/**
 * "Where I've been" as a fixed set of four logo tiles. Every few seconds one
 * tile corrupts (pixel blocks, colour split, slice jitter) and comes back as
 * the next logo not already on screen.
 */
const props = withDefaults(defineProps<{
  logos: { src: string; alt: string }[]
  /** 'grid' is 2x2, 'row' is 1x4 (2x2 on phones) */
  layout?: 'grid' | 'row'
  every?: number
}>(), { layout: 'grid', every: 2400 })

const N = 4
const shown = ref<number[]>(props.logos.slice(0, N).map((_, i) => i))
const corrupting = ref(-1)
let next = N % Math.max(props.logos.length, 1)
let slot = 0
let timer: ReturnType<typeof setTimeout> | undefined
let swap: ReturnType<typeof setTimeout> | undefined

function tick() {
  if (props.logos.length > N && !document.hidden) {
    const s = slot
    corrupting.value = s
    // swap halfway through the glitch, while the tile is unreadable
    swap = setTimeout(() => {
      while (shown.value.includes(next)) next = (next + 1) % props.logos.length
      shown.value[s] = next
      next = (next + 1) % props.logos.length
    }, 260)
    setTimeout(() => { if (corrupting.value === s) corrupting.value = -1 }, 560)
    slot = (slot + 1) % N
  }
  timer = setTimeout(tick, props.every)
}
onMounted(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  timer = setTimeout(tick, props.every)
})
onBeforeUnmount(() => { clearTimeout(timer); clearTimeout(swap) })
</script>

<template>
  <ul class="logos" :class="layout" aria-label="Where I've been">
    <li v-for="(li, s) in shown" :key="s" class="tile" :class="{ corrupt: corrupting === s }">
      <span class="idx" aria-hidden="true">{{ String(s + 1).padStart(2, '0') }}</span>
      <img :src="logos[li]!.src" :alt="logos[li]!.alt" loading="lazy">
      <span class="noise" aria-hidden="true" />
    </li>
  </ul>
</template>

<style scoped>
.logos { display: grid; gap: 4px; margin: 0; padding: 0; list-style: none; }
.grid { grid-template-columns: repeat(2, 1fr); }
.row { grid-template-columns: repeat(2, 1fr); }
@media (min-width: 52rem) { .row { grid-template-columns: repeat(4, 1fr); } }

.tile {
  position: relative;
  display: grid;
  place-items: center;
  aspect-ratio: 1;
  overflow: hidden;
  background:
    conic-gradient(from 270deg at 2px 2px, var(--c-line) 90deg, transparent 0) 0 0 / 12px 12px,
    var(--c-bg-deep);
  border: 2px solid var(--c-line);
  box-shadow: 4px 4px 0 #000;
}
.row .tile { aspect-ratio: 16 / 9; }
.idx { position: absolute; top: var(--s-2); left: var(--s-2); font-family: var(--f-mono); font-size: var(--t-xs); color: var(--c-muted); }
.tile img {
  width: 58%;
  height: 46%;
  object-fit: contain;
  filter: grayscale(1) brightness(1.5) contrast(0.9);
  opacity: 0.8;
  transition: filter var(--d-fast), opacity var(--d-fast);
}
.tile:hover img { filter: none; opacity: 1; }

/* the corruption: blocks of noise, a colour split and sliced jitter, in hard steps */
.noise { position: absolute; inset: 0; opacity: 0; pointer-events: none; }
.corrupt { border-color: var(--c-accent); }
.corrupt img { animation: corrupt-img 0.56s steps(1) both; }
.corrupt .noise {
  animation: corrupt-noise 0.56s steps(1) both;
  background:
    linear-gradient(var(--c-accent) 0 0) 12% 20% / 18% 10% no-repeat,
    linear-gradient(#fff 0 0) 70% 14% / 10% 6% no-repeat,
    linear-gradient(#000 0 0) 30% 52% / 40% 12% no-repeat,
    linear-gradient(var(--c-accent) 0 0) 82% 66% / 14% 14% no-repeat,
    linear-gradient(#7fd4ff 0 0) 8% 78% / 22% 6% no-repeat,
    linear-gradient(#fff 0 0) 48% 86% / 8% 8% no-repeat,
    repeating-linear-gradient(0deg, rgb(0 0 0 / 0.5) 0 2px, transparent 2px 4px);
}
@keyframes corrupt-img {
  0% { transform: translateX(0); clip-path: inset(0); filter: none; opacity: 1; }
  15% { transform: translateX(-6px); clip-path: inset(20% 0 45% 0); filter: drop-shadow(3px 0 0 #ff2d6f) drop-shadow(-3px 0 0 #2de1ff); }
  30% { transform: translateX(5px); clip-path: inset(55% 0 10% 0); filter: drop-shadow(-4px 0 0 #ff2d6f) drop-shadow(4px 0 0 #2de1ff); }
  45% { transform: translateX(0); clip-path: inset(0 0 100% 0); opacity: 0; }
  60% { transform: translateX(4px); clip-path: inset(35% 0 30% 0); opacity: 1; filter: drop-shadow(3px 0 0 #2de1ff); }
  78% { transform: translateX(-3px); clip-path: inset(0 0 50% 0); }
  100% { transform: translateX(0); clip-path: inset(0); filter: none; opacity: 1; }
}
@keyframes corrupt-noise {
  0% { opacity: 0; }
  12% { opacity: 1; transform: translate(0, 0); }
  34% { opacity: 1; transform: translate(6px, -4px) scaleX(-1); }
  52% { opacity: 1; transform: translate(-5px, 6px); }
  72% { opacity: 0.7; transform: translate(3px, 0) scaleY(-1); }
  90% { opacity: 0; }
}
@media (prefers-reduced-motion: reduce) { .corrupt img, .corrupt .noise { animation: none; } }
</style>
