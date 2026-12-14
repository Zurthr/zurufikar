<script setup lang="ts">
/*
 * Sticky section bar as one platformer track. The section icons sit along it as
 * pickups; a pocket-size Zur runs left to right as you scroll the page, chasing the
 * point between the current section and the next, and grabs each icon as he
 * reaches it. Only two names show: the current section (with its short line) and
 * the next one, abbreviated. ">> next" at the end jumps ahead. Icons are links.
 * Reduced motion: no run cycle, he moves straight to where the page is.
 */
import type { ZoneSection } from '~/composables/useZone'
const props = defineProps<{ sections: ZoneSection[]; active: string }>()

const lane = ref<HTMLElement>()
const iconEls = ref<HTMLElement[]>([])
const nextEl = ref<HTMLElement>()

const idx = computed(() => Math.max(0, props.sections.findIndex((s) => s.id === props.active)))
const next = computed(() => props.sections[idx.value + 1])

const progress = ref(0) // through the active section, 0..1
const centers = ref<number[]>([]) // icon centres, px from the lane's left
const endX = ref(0) // where the track ends (">> next")
const runner = ref(0) // px
const running = ref(false)
const frame = ref(0)
const got = ref<boolean[]>([])

function measure() {
  const l = lane.value
  if (!l) return
  const left = l.getBoundingClientRect().left
  centers.value = iconEls.value.map((el) => { const r = el.getBoundingClientRect(); return r.left + r.width / 2 - left })
  endX.value = nextEl.value ? nextEl.value.getBoundingClientRect().left - left - 8 : l.offsetWidth - 8
  // same line useZone uses to pick the active section (the middle of the screen):
  // 0 when its top crosses it, 1 when its bottom does; the last completes at the page bottom
  const sec = document.getElementById(props.active)
  if (!sec) return
  const r = sec.getBoundingClientRect()
  const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 2
  progress.value = atEnd ? 1 : Math.min(1, Math.max(0, (innerHeight / 2 - r.top) / Math.max(1, r.height)))
}

/** Where the page is, on the track: between this section's icon and the next one. */
const target = computed(() => {
  const c = centers.value
  if (!c.length) return 0
  const a = c[idx.value] ?? 0
  const b = c[idx.value + 1] ?? endX.value
  return a + (b - a) * progress.value
})

const SPEED = 320 // px per second at full sprint
let raf = 0
let last = 0
let stepAcc = 0
let reduced = false
function tick(t: number) {
  raf = requestAnimationFrame(tick)
  const dt = Math.min(0.25, (t - (last || t)) / 1000)
  last = t
  const d = target.value - runner.value
  if (reduced) runner.value = target.value
  else if (Math.abs(d) > 0.5) runner.value += Math.sign(d) * Math.min(Math.abs(d), SPEED * dt)
  running.value = !reduced && Math.abs(d) > 1
  stepAcc += dt
  if (stepAcc > 0.1) { stepAcc = 0; frame.value = running.value ? 1 - frame.value : 0 }
  // an icon is grabbed once he reaches it; running back past it puts it back
  centers.value.forEach((c, k) => { got.value[k] = runner.value >= c - 4 })
}

let mraf = 0
const onScroll = () => { if (!mraf) mraf = requestAnimationFrame(() => { mraf = 0; measure() }) }
watch(() => props.active, () => nextTick(measure))
onMounted(() => {
  reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  addEventListener('scroll', onScroll, { passive: true })
  addEventListener('resize', onScroll)
  measure()
  raf = requestAnimationFrame(tick)
})
onBeforeUnmount(() => {
  removeEventListener('scroll', onScroll)
  removeEventListener('resize', onScroll)
  cancelAnimationFrame(raf)
  cancelAnimationFrame(mraf)
})
</script>

<template>
  <div class="zone-bar">
    <nav ref="lane" class="track" aria-label="Sections">
      <template v-for="(s, k) in sections" :key="s.id">
        <a
          :href="`#${s.id}`"
          class="stop"
          :class="{ 'is-active': k === idx, 'is-next': k === idx + 1, got: got[k] }"
          :aria-current="k === idx ? 'location' : undefined"
          :aria-label="s.nav"
        >
          <img ref="iconEls" :src="s.icon" alt="" width="16" height="16" class="stop-icon">
          <span v-if="k === idx" class="stop-text">
            <span class="stop-name">{{ s.nav }}</span>
            <span class="stop-desc">{{ s.desc }}</span>
          </span>
          <span v-else-if="k === idx + 1" class="stop-text"><span class="stop-name">{{ s.short }}</span></span>
        </a>
      </template>
      <a v-if="next" ref="nextEl" :href="`#${next.id}`" class="next">&gt;&gt; next</a>

      <!-- pocket-size Zur, running along the ground line -->
      <svg class="runner" :class="{ running }" :style="{ transform: `translateX(${runner}px)` }" viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true">
        <path d="M2 0h4v1h1v3H6v1H2V4H1V1h1z" class="r-mane" />
        <path d="M2 2h4v2H2z" class="r-face" />
        <path d="M5 2h1v1H5z" class="r-eye" />
        <path d="M3 5h2v1H3z" class="r-face" />
        <path v-if="frame === 0" d="M3 6h1v2H3zM4 6h1v2H4z" class="r-leg" />
        <path v-else d="M2 6h1v1H2zM1 7h1v1H1zM5 6h1v1H5zM6 7h1v1H6z" class="r-leg" />
      </svg>
    </nav>
  </div>
</template>

<style scoped>
.zone-bar {
  position: sticky;
  top: var(--nav-h);
  z-index: 20;
  display: flex;
  align-items: stretch;
  height: var(--zone-bar-h);
  margin-bottom: var(--s-4);
  /* follows the zone's background as it fades in (--zone-t: 0..1) */
  background: color-mix(in srgb, var(--c-zone) calc(var(--zone-t, 0) * 100%), var(--c-bg));
  border-bottom: var(--b-line);
}

/* the track: stops spaced along it, the first a fifth of the way in */
.track {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--s-3);
  width: 100%;
  min-width: 0;
  padding: 0 var(--s-3) 10px 20%;
  /* dotted ground the runner runs on */
  background: linear-gradient(90deg, var(--c-line) 50%, transparent 0) 0 calc(100% - 4px) / 6px 2px repeat-x;
}

.stop {
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--s-2);
  min-width: 0;
  color: var(--c-muted);
  text-decoration: none;
}
.stop-icon {
  flex: none;
  width: 20px;
  height: 20px;
  image-rendering: pixelated;
  opacity: 0.35;
  filter: grayscale(1);
  transition: opacity var(--d-fast) var(--ease), filter var(--d-fast) var(--ease);
}
.stop:hover .stop-icon { opacity: 0.8; }
/* grabbed: full colour, with a little hop as he takes it */
.stop.got .stop-icon { opacity: 1; filter: none; animation: grab 0.35s steps(3); }
@keyframes grab { 50% { transform: translateY(-4px) scale(1.15); } }

.stop-text { display: flex; flex-direction: column; min-width: 0; line-height: 1.1; }
.stop-name { font-family: var(--f-display); font-size: var(--t-lg); white-space: nowrap; }
.stop-desc { font-size: var(--t-xs); color: var(--c-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.stop.is-active { color: var(--c-text); }
.stop.is-active .stop-name { color: var(--c-text); }
.stop.is-next .stop-name { font-size: var(--t-base); color: var(--c-muted); }
.stop:hover .stop-name { color: var(--c-accent); }

.next {
  flex: none;
  font-family: var(--f-mono);
  font-size: var(--t-xs);
  color: var(--c-accent);
  text-decoration: none;
  white-space: nowrap;
}
.next:hover { text-decoration: underline; text-underline-offset: 0.2em; }

.runner { position: absolute; left: -7px; bottom: 6px; width: 14px; height: 14px; image-rendering: pixelated; pointer-events: none; }
.runner.running { animation: hop 0.2s steps(1) infinite; }
@keyframes hop { 50% { margin-bottom: 1px; } }
.r-mane { fill: #efe3cf; }
.r-face { fill: #8b4a2b; }
.r-eye { fill: var(--c-bg-deep); }
.r-leg { fill: #5b3420; }

/* narrow screens: the active section keeps its name, the next shows only its icon */
@media (max-width: 44rem) {
  .track { padding-left: 10%; }
  .stop.is-next .stop-text, .stop-desc { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .runner.running, .stop.got .stop-icon { animation: none; }
}
</style>
