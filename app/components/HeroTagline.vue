<script setup lang="ts">
/*
 * Tagline with rotating slots. Syntax: plain text plus [a|b|c] slots, e.g.
 * "Looking to [optimize|automate] [complex solutions|repetitive workflows] with [simple work]."
 * Slots advance together, so option N of each slot is read as one phrase.
 */
const props = defineProps<{ text: string }>()

const parts = computed(() =>
  props.text.split(/\[([^\]]+)\]/).map((p, i) => (i % 2 ? { slot: true as const, opts: p.split('|').map((s) => s.trim()) } : { slot: false as const, text: p.trim() })).filter((p) => p.slot || p.text),
)
const plain = computed(() => parts.value.map((p) => (p.slot ? p.opts[0] : p.text)).join(' ').replace(/\s+([.,!?])/g, '$1'))

const tick = ref(0)
let timer: ReturnType<typeof setInterval> | undefined
onMounted(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  timer = setInterval(() => { if (!document.hidden) tick.value++ }, 2600)
})
onBeforeUnmount(() => clearInterval(timer))

const slotIndex = (i: number) => parts.value.slice(0, i).filter((p) => p.slot).length
</script>

<template>
  <h1 class="tagline">
    <span class="visually-hidden">{{ plain }}</span>
    <span aria-hidden="true">
      <template v-for="(p, i) in parts" :key="i">
        <span v-if="!p.slot" class="t-text">{{ p.text }}</span>
        <span v-else class="t-slot" :class="`t-slot-${slotIndex(i)}`">
          <span :key="p.opts.length > 1 ? tick : 0" class="t-word display" :class="{ 'is-new': tick > 0 && p.opts.length > 1 }">{{ p.opts[tick % p.opts.length] }}</span>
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
/* last line, "with simple work.", stays in the body face on one line */
.t-slot-2 .t-word { font-family: var(--f-sans); font-size: var(--t-2xl); font-weight: 600; line-height: 1.1; letter-spacing: -0.03em; color: var(--c-text); }
.t-text:has(+ .t-slot-2), .t-slot-2, .t-slot-2 + .t-text { display: inline-block; vertical-align: baseline; }
.t-text:has(+ .t-slot-2) { margin-right: 0.25em; }

/* each new word rises in; CSS-only so it doesn't wait on animation frames */
.t-word.is-new { animation: rise var(--d-slow) var(--ease) both; }
@keyframes rise {
  from { transform: translateY(60%); opacity: 0; }
}
</style>
