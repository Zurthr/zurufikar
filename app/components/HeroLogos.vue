<script setup lang="ts">
/**
 * "Where I've been" as four bare logos. Every few seconds one corrupts
 * (colour split, slice jitter, a skip) and comes back as the next logo
 * not already on screen.
 */
const props = withDefaults(defineProps<{
  logos: { src: string; alt: string; shape: 'wide' | 'mark'; scale?: number }[]
  /** the shape each slot holds, left to right */
  slots?: ('wide' | 'mark')[]
  every?: number
}>(), { slots: () => ['wide', 'wide', 'wide', 'mark'], every: 2400 })

const pool = (shape: 'wide' | 'mark') => props.logos.map((l, i) => (l.shape === shape ? i : -1)).filter((i) => i >= 0)
/* fill the slots in order from each pool */
const shown = ref<number[]>((() => {
  const used: number[] = []
  return props.slots.map((sh) => {
    const pick = pool(sh).find((i) => !used.includes(i)) ?? -1
    used.push(pick)
    return pick
  })
})())
const corrupting = ref(-1)
let slot = 0
let timer: ReturnType<typeof setTimeout> | undefined
let swap: ReturnType<typeof setTimeout> | undefined

/** the next logo of this slot's shape that isn't on screen, if any */
function nextFor(s: number) {
  const p = pool(props.slots[s]!)
  const at = p.indexOf(shown.value[s]!)
  for (let k = 1; k <= p.length; k++) {
    const c = p[(at + k) % p.length]!
    if (!shown.value.includes(c)) return c
  }
  return -1
}
function tick() {
  if (!document.hidden) {
    // skip slots whose shape has nothing spare to swap in
    for (let tries = 0; tries < props.slots.length && nextFor(slot) < 0; tries++) slot = (slot + 1) % props.slots.length
    const s = slot
    const n = nextFor(s)
    if (n >= 0) {
      corrupting.value = s
      // swap halfway through the glitch, while the logo is unreadable
      swap = setTimeout(() => { shown.value[s] = n }, 260)
      setTimeout(() => { if (corrupting.value === s) corrupting.value = -1 }, 560)
    }
    slot = (slot + 1) % props.slots.length
  }
  timer = setTimeout(tick, props.every)
}
/* a logo file that isn't there yet shows its name instead */
const missing = ref(new Set<string>())
const listEl = ref<HTMLElement | null>(null)
function checkImages() {
  listEl.value?.querySelectorAll('img').forEach((i) => { if (i.complete && !i.naturalWidth) missing.value.add(i.getAttribute('src')!) })
}
onMounted(() => {
  checkImages()
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  timer = setTimeout(tick, props.every)
})
onBeforeUnmount(() => { clearTimeout(timer); clearTimeout(swap) })
</script>

<template>
  <ul ref="listEl" class="logos" aria-label="Where I've been">
    <li v-for="(li, s) in shown" v-show="li >= 0" :key="s" :class="[slots[s], { corrupt: corrupting === s }]">
      <span v-if="missing.has(logos[li]!.src)" class="name">{{ logos[li]!.alt }}</span>
      <img v-else :src="logos[li]!.src" :alt="logos[li]!.alt" :style="logos[li]!.scale ? { height: `calc(var(--h) * ${logos[li]!.scale})` } : undefined" @error="missing.add(logos[li]!.src)">
    </li>
  </ul>
</template>

<style scoped>
/* fixed slots, each sized for its shape, so a swap never nudges its
   neighbours; every logo is one flat light colour so they read as a set */
.logos { display: flex; flex-wrap: wrap; align-items: center; gap: var(--s-4); margin: 0; padding: 0; list-style: none; }
.logos li { display: flex; align-items: center; justify-content: center; min-width: 0; height: 27px; } /* emblems run taller (--h) to match the wordmarks' weight */
.logos li.wide { --h: 20px; width: 7.5rem; }
.logos li.mark { --h: 27px; width: 3rem; }
.logos img {
  height: var(--h);
  width: auto;
  max-width: 100%; /* never wider than its slot */
  object-fit: contain;
  filter: brightness(0) invert(1);
  opacity: 0.6;
  transition: filter var(--d-fast), opacity var(--d-fast);
}
.logos li:hover img { opacity: 1; }
.name { font-family: var(--f-display); font-size: 1.15rem; line-height: 20px; color: var(--c-muted); white-space: nowrap; }
.corrupt .name { animation: corrupt 0.56s steps(1) both; }
.corrupt img { animation: corrupt 0.56s steps(1) both; }
@keyframes corrupt {
  0% { transform: translateX(0); clip-path: inset(0); opacity: 1; }
  15% { transform: translateX(-6px); clip-path: inset(20% 0 45% 0); filter: brightness(0) invert(1) drop-shadow(3px 0 0 #ffb072) drop-shadow(-3px 0 0 #a9d6ff); }
  30% { transform: translateX(5px) skewX(-12deg); clip-path: inset(55% 0 10% 0); filter: brightness(0) invert(1) drop-shadow(-4px 0 0 #ffb072) drop-shadow(4px 0 0 #a9d6ff); }
  45% { clip-path: inset(0 0 100% 0); opacity: 0; }
  60% { transform: translateX(4px); clip-path: inset(35% 0 30% 0); opacity: 1; filter: brightness(0) invert(1) drop-shadow(3px 0 0 #a9d6ff); }
  78% { transform: translateX(-3px); clip-path: inset(0 0 50% 0); }
  100% { transform: translateX(0); clip-path: inset(0); opacity: 1; }
}
/* phones: two wordmarks on the first row, the emblem centred on its own row below;
   the third wordmark slot sits out */
@media (max-width: 40rem) {
  .logos { justify-content: center; gap: var(--s-3) var(--s-5); }
  .logos li:nth-child(3) { display: none; }
  .logos li:nth-child(4) { flex-basis: 100%; }
  .logos li.wide { --h: 18px; }
  .logos li.mark { --h: 28px; }
}
@media (prefers-reduced-motion: reduce) { .corrupt img { animation: none; } }
</style>
