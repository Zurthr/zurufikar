<script setup lang="ts">
/*
 * Tagline with rotating slots. Syntax: plain text plus [a|b|c] slots, e.g.
 * "I handle [optimizing|automating] [complex solutions|repetitive workflows] with [ease|quick work]."
 * Slots advance together, so option N of each slot is read as one phrase.
 */
const props = defineProps<{ text: string }>()

const parts = computed(() =>
  props.text.split(/\[([^\]]+)\]/).map((p, i) => (i % 2 ? { slot: true as const, opts: p.split('|').map((s) => s.trim()) } : { slot: false as const, text: p.trim() })).filter((p) => p.slot || p.text),
)
const plain = computed(() => parts.value.map((p) => (p.slot ? p.opts[0] : p.text)).join(' ').replace(/\s+([.,!?])/g, '$1'))

// each slot has its own tick, so the words change one after another:
// the verb first, the 2nd slot 0.5s later, the ending 0.3s after that
const DELAYS = [0, 500, 800]
const ticks = ref([0, 0, 0])
let timer: ReturnType<typeof setInterval> | undefined
const pending: ReturnType<typeof setTimeout>[] = []
onMounted(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  timer = setInterval(() => {
    if (document.hidden) return
    DELAYS.forEach((d, k) => pending.push(setTimeout(() => { ticks.value[k] = (ticks.value[k] ?? 0) + 1 }, d)))
    pending.splice(0, Math.max(0, pending.length - 6))
  }, 2600)
})
onBeforeUnmount(() => { clearInterval(timer); pending.forEach(clearTimeout) })
const tickOf = (slot: number) => ticks.value[slot] ?? ticks.value[0]!

const slotIndex = (i: number) => parts.value.slice(0, i).filter((p) => p.slot).length
</script>

<template>
  <h1 class="tagline">
    <span class="visually-hidden">{{ plain }}</span>
    <span aria-hidden="true">
      <template v-for="(p, i) in parts" :key="i">
        <span v-if="!p.slot" class="t-text">{{ p.text }}</span>
        <span v-else class="t-slot" :class="`t-slot-${slotIndex(i)}`">
          <span :key="p.opts.length > 1 ? tickOf(slotIndex(i)) : 0" class="t-word display" :class="{ 'is-new': tickOf(slotIndex(i)) > 0 && p.opts.length > 1 }">
            <template v-if="slotIndex(i) === 2">
              <PixelSerif :text="p.opts[tickOf(2) % p.opts.length]!" />
              <span class="ending-plain">{{ p.opts[tickOf(2) % p.opts.length] }}</span>
            </template>
            <template v-else>{{ p.opts[tickOf(slotIndex(i)) % p.opts.length] }}</template>
          </span>
        </span>
      </template>
    </span>
  </h1>
</template>

<style scoped>
.tagline { container-type: inline-size; font-weight: 600; letter-spacing: -0.03em; }
.t-text { display: block; font-size: var(--t-2xl); line-height: 1.1; color: var(--c-muted); }
.t-slot { display: block; overflow: hidden; padding-block: 0.04em; }
.t-word { display: inline-block; font-size: min(calc(var(--t-3xl) * 1.18), 12.5cqi); /* longest phrase fits the column */ line-height: 0.92; letter-spacing: 0; white-space: nowrap; }
.t-slot-0 .t-word { color: var(--c-accent); }
/* last line, "with ease.", stays on one line; its words are a pixel-art serif */
.t-slot-2 .t-word { font-size: var(--t-2xl); line-height: 1.1; color: var(--c-text); } /* drawn as a pixel-art serif (PixelSerif) */
.t-text:has(+ .t-slot-2), .t-slot-2, .t-slot-2 + .t-text { display: inline-block; vertical-align: baseline; }
.t-text:has(+ .t-slot-2) { margin-right: 0.25em; }
/* a short joining word straight after the verb ("of") sits on the verb's line */
.t-slot-0:has(+ .t-text) { display: inline-block; }
.t-slot-0 + .t-text { display: inline-block; margin-left: 0.3em; }
/* inline slots clip with overflow: clip, which (unlike hidden) keeps the words on the line's baseline */
.t-slot-0:has(+ .t-text), .t-slot-2 { overflow: clip; overflow-clip-margin: 0.1em; }

/*
 * phones: one font at one size, so the line reads calmly; only colour marks the parts
 * (grey joining words, orange verb, white phrase and ending). The ending drops the
 * pixel-art serif here and uses the same pixel font as the rest.
 */
.ending-plain { display: none; }
@media (max-width: 40rem) {
  .tagline { font-weight: 400; letter-spacing: 0; }
  .t-text, .t-word, .t-slot-2 .t-word { font-family: var(--f-display); font-size: min(2.5rem, 11.5cqi); line-height: 1.02; }
  .t-slot-2 .t-word, .t-slot-1 .t-word { color: var(--c-text); }
  .t-slot-2 .pixel-serif { display: none; }
  .t-slot-2 .ending-plain { display: inline; }
}

/* each new word rises in; CSS-only so it doesn't wait on animation frames */
.t-word.is-new { animation: rise var(--d-slow) var(--ease) both; }
@keyframes rise {
  from { transform: translateY(60%); opacity: 0; }
}
/* the ending prints in instead: wiped on left to right in hard pixel steps, with a flicker */
.t-slot-2 .t-word.is-new { animation: print-in 0.42s steps(1) both; }
@keyframes print-in {
  0% { clip-path: inset(0 100% 0 0); opacity: 1; }
  12% { clip-path: inset(0 84% 0 0); }
  25% { clip-path: inset(0 68% 0 0); opacity: 0.6; }
  37% { clip-path: inset(0 52% 0 0); opacity: 1; }
  50% { clip-path: inset(0 36% 0 0); }
  62% { clip-path: inset(0 20% 0 0); opacity: 0.6; }
  75% { clip-path: inset(0 6% 0 0); opacity: 1; }
  87% { clip-path: inset(0 0 0 0); opacity: 0.4; }
  100% { clip-path: inset(0 0 0 0); opacity: 1; }
}
</style>
