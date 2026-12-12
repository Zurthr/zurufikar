<script setup lang="ts">
/*
 * A little bitmap "computer" for the sidebar: two meshed gears that tick as you
 * scroll, a strip of bits that shifts every 40px, and a readout of how far
 * down the page you are. Decoration only.
 */
const big = pixelGear(16, 20)
const small = pixelGear(9, 12)
const { deg, y } = useGearTurn(big.teeth, 0.2)
const smallDeg = computed(() => -deg.value * (big.teeth / small.teeth) + 180 / small.teeth)

const COLS = 16
const ROWS = 4
const hash = (n: number) => { let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); h ^= h >>> 13; return (Math.imul(h, 0xc2b2ae35) >>> 0) / 4294967296 }
const tick = computed(() => Math.floor(y.value / 40))
const bits = computed(() => {
  const out: { x: number; y: number; hot: boolean }[] = []
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const v = hash((c + tick.value) * 131 + r * 7)
    if (v > 0.5) out.push({ x: c * 2, y: r * 2, hot: v > 0.95 })
  }
  return out
})
const pct = ref(0)
function measure() {
  const max = document.documentElement.scrollHeight - innerHeight
  pct.value = max > 0 ? Math.min(100, Math.round((scrollY / max) * 100)) : 0
}
watch(y, measure)
const verb = computed(() => (pct.value >= 100 ? 'done' : ['compiling', 'indexing', 'rendering', 'linking'][tick.value % 4]))
</script>

<template>
  <div class="machine" aria-hidden="true">
    <div class="gears">
      <svg class="g g-big" :viewBox="`0 0 ${big.size} ${big.size}`" shape-rendering="crispEdges" :style="{ transform: `rotate(${deg}deg)` }">
        <path :d="big.path" /><rect :x="big.size / 2 - 1" :y="big.size / 2 - 1" width="2" height="2" class="hub" />
      </svg>
      <svg class="g g-small" :viewBox="`0 0 ${small.size} ${small.size}`" shape-rendering="crispEdges" :style="{ transform: `rotate(${smallDeg}deg)` }">
        <path :d="small.path" /><rect :x="small.size / 2 - 1" :y="small.size / 2 - 1" width="2" height="2" class="hub" />
      </svg>
    </div>
    <svg class="bits" :viewBox="`0 0 ${COLS * 2 - 1} ${ROWS * 2 - 1}`" shape-rendering="crispEdges">
      <rect v-for="(b, k) in bits" :key="k" :x="b.x" :y="b.y" width="1" height="1" :class="{ hot: b.hot }" />
    </svg>
    <p class="readout"><span>{{ verb }}</span><span class="accent">{{ String(pct).padStart(3, '0') }}%</span></p>
  </div>
</template>

<style scoped>
.machine { display: flex; flex-direction: column; gap: var(--s-2); padding-left: var(--s-2); }
/* 3px cells: big 120px, small 72px; centres 30 cells apart so the teeth mesh */
.gears { position: relative; height: calc(40 * 3px); }
.g { position: absolute; transform-origin: center; }
.g path { fill: var(--c-line); }
.g-small path { fill: var(--c-muted); opacity: 0.55; }
.hub { fill: var(--c-accent); }
.g-big { width: calc(40 * 3px); left: 0; top: 0; }
.g-small { width: calc(24 * 3px); left: calc((20 + 30 * 0.8 - 12) * 3px); top: calc((20 + 30 * 0.6 - 12) * 3px); }
.bits { width: calc(31 * 4px); }
.bits rect { fill: var(--c-line); }
.bits .hot { fill: var(--c-accent); }
.readout { display: flex; justify-content: space-between; width: calc(31 * 4px); font-family: var(--f-mono); font-size: var(--t-xs); color: var(--c-muted); }
/* short screens: the box and index need the room */
@media (max-height: 50rem) { .machine { display: none; } }
</style>
