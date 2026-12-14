<script setup lang="ts">
/*
 * Section progress as a tiny platformer lane, inside the active tab.
 * The ZURU star starts 20% along and moves toward ">> next" as you scroll through
 * the section; a pocket-size Zur sets off from the start and chases it, grabbing
 * gems on the way, and catches it at the end. A new section starts the chase over.
 * Reduced motion: no running frames, positions follow progress directly.
 */
const props = defineProps<{ progress: number; round: string; nextHref?: string }>()
const emit = defineEmits<{ next: [] }>()

const START = 0.2 // where the envelope starts
const GAP = 0.14 // how far behind the runner trails while reading
const SPEED = 0.42 // runner top speed, lanes per second

const target = computed(() => START + (1 - START) * Math.min(1, Math.max(0, props.progress)))
const runner = ref(0)
const running = ref(false)
const frame = ref(0)
const gems = ref<{ x: number; got: boolean }[]>([])

function spawn() {
  // three gems between the envelope's start and the end, a little jittered
  gems.value = [0.36, 0.58, 0.8].map((x) => ({ x: x + (Math.random() - 0.5) * 0.08, got: false }))
}
watch(() => props.round, () => { runner.value = 0; spawn() })
spawn()

let raf = 0
let last = 0
let reduced = false
let stepAcc = 0
function tick(t: number) {
  raf = requestAnimationFrame(tick)
  const dt = Math.min(0.25, (t - (last || t)) / 1000)
  last = t
  const done = props.progress >= 1
  const want = Math.max(0, target.value - (done ? 0.035 : GAP))
  const d = want - runner.value
  if (reduced) runner.value = want
  else if (Math.abs(d) > 0.002) runner.value += Math.sign(d) * Math.min(Math.abs(d), SPEED * dt)
  running.value = !reduced && Math.abs(d) > 0.004
  // two-frame run cycle, about 9 steps a second
  stepAcc += dt
  if (stepAcc > 0.11) { stepAcc = 0; frame.value = running.value ? 1 - frame.value : 0 }
  for (const g of gems.value) {
    if (!g.got && runner.value >= g.x) g.got = true
  }
}
onMounted(() => {
  reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  raf = requestAnimationFrame(tick)
})
onBeforeUnmount(() => cancelAnimationFrame(raf))

</script>

<template>
  <div class="track">
    <div class="lane" aria-hidden="true">
      <!-- gems -->
      <svg
        v-for="(g, k) in gems"
        :key="`${round}-${k}`"
        class="gem"
        :class="{ got: g.got }"
        :style="{ left: `${g.x * 100}%` }"
        viewBox="0 0 5 5"
        shape-rendering="crispEdges"
      >
        <path d="M2 0h1v1h1v1h1v1H4v1H3v1H2V4H1V3H0V2h1V1h1z" class="gem-body" />
        <path d="M2 1h1v1H2z" class="gem-shine" />
      </svg>

      <!-- the ZURU star, just out of reach -->
      <svg class="star" :class="{ caught: progress >= 1 }" :style="{ left: `${target * 100}%` }" viewBox="0 0 5 5" shape-rendering="crispEdges">
        <path d="M2 0h1v2h2v1H3v2H2V3H0V2h2z" class="star-body" />
      </svg>

      <!-- the runner: a pocket-size Zur -->
      <svg class="runner" :class="{ running }" :style="{ left: `${runner * 100}%` }" viewBox="0 0 8 8" shape-rendering="crispEdges">
        <path d="M2 0h4v1h1v3H6v1H2V4H1V1h1z" class="r-mane" />
        <path d="M2 2h4v2H2z" class="r-face" />
        <path d="M5 2h1v1H5z" class="r-eye" />
        <path d="M3 5h2v1H3z" class="r-body" />
        <path v-if="frame === 0" d="M3 6h1v2H3zM4 6h1v2H4z" class="r-leg" />
        <path v-else d="M2 6h1v1H2zM1 7h1v1H1zM5 6h1v1H5zM6 7h1v1H6z" class="r-leg" />
      </svg>
    </div>

    <a v-if="nextHref" class="next" :href="nextHref" @click="emit('next')">&gt;&gt; next</a>
  </div>
</template>

<style scoped>
.track { display: flex; align-items: flex-end; gap: var(--s-2); width: 100%; }
/* the ground: a dotted pixel line the sprites run along */
.lane {
  position: relative;
  flex: 1;
  height: 13px;
  margin-right: 5px; /* room for the star at 100% */
  background: linear-gradient(90deg, var(--c-line) 50%, transparent 0) 0 100% / 4px 2px repeat-x;
}
.lane > svg { position: absolute; bottom: 2px; image-rendering: pixelated; }
/* sprites stay inside the lane even at 0% and 100% */
.lane { margin-left: 5px; }

.runner { width: 10px; height: 10px; transform: translateX(-50%); }
.runner.running { animation: hop 0.22s steps(1) infinite; }
@keyframes hop { 50% { transform: translateX(-50%) translateY(-1px); } }
.r-mane { fill: #efe3cf; }
.r-face { fill: #8b4a2b; }
.r-eye { fill: var(--c-bg-deep); }
.r-body { fill: #8b4a2b; }
.r-leg { fill: #5b3420; }

.star { width: 9px; height: 9px; bottom: 3px; transform: translateX(-50%); transition: left 0.15s linear; animation: twinkle 0.6s steps(1) infinite; }
.star.caught { animation: none; bottom: 2px; }
@keyframes twinkle { 50% { transform: translateX(-50%) translateY(-1px); } }
.star-body { fill: var(--c-accent); }

.gem { width: 6px; height: 6px; transform: translateX(-50%); }
.gem-body { fill: #f5c542; }
.gem-shine { fill: #fff6d6; }
.gem.got { animation: grab 0.4s ease-out forwards; }
@keyframes grab { to { transform: translateX(-50%) translateY(-10px); opacity: 0; } }

.next {
  flex: none;
  padding: 0;
  border: 0;
  background: none;
  font-family: var(--f-mono);
  font-size: 0.6875rem;
  line-height: 13px;
  color: var(--c-accent);
  text-decoration: none;
  white-space: nowrap;
  cursor: pointer;
}
.next:hover { text-decoration: underline; text-underline-offset: 0.2em; }

@media (prefers-reduced-motion: reduce) {
  .runner.running, .star, .gem.got { animation: none; }
  .gem.got { opacity: 0; }
}
</style>
