<script setup lang="ts">
/*
 * Sticky section bar as one platformer track, start to finish. Each section is a
 * stretch of it, its icon at the start of the stretch. The current stretch is wide
 * and the rest are narrow; they even out as you go (80/5/5/5/5 on the first, about
 * 60 with 10s on the second, 20 each by the end, when the whole map is revealed).
 * A pocket-size Zur runs left to right through the current stretch as you scroll,
 * grabbing each icon as he reaches it. Only two names show: the current section
 * (with its short line) and the next one, abbreviated, with a "next" eyebrow.
 * Reduced motion: no run cycle or resizing animation.
 */
import type { ZoneSection } from '~/composables/useZone'
const props = defineProps<{ sections: ZoneSection[]; active: string }>()

const lane = ref<HTMLElement>()
const stopEls = ref<HTMLElement[]>([])

const n = computed(() => props.sections.length)
const idx = computed(() => Math.max(0, props.sections.findIndex((s) => s.id === props.active)))

/** Stretch widths in %: the others grow 5 points per section reached, the current one takes the rest. */
const widths = computed(() => {
  const other = Math.min(100 / n.value, 5 * (idx.value + 1))
  const cur = 100 - other * (n.value - 1)
  return props.sections.map((_, k) => (k === idx.value ? cur : other))
})

const progress = ref(0) // through the current section, 0..1
const runner = ref(0) // px from the lane's left
const running = ref(false)
const dir = ref(1) // 1 running right, -1 running left
const frame = ref(0)
const got = ref<boolean[]>([])

function sectionProgress() {
  // same line useZone uses to pick the current section (the middle of the screen):
  // 0 when its top crosses it, 1 when its bottom does; the last completes at the page bottom
  const sec = document.getElementById(props.active)
  if (!sec) return
  const r = sec.getBoundingClientRect()
  const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 2
  progress.value = atEnd ? 1 : Math.min(1, Math.max(0, (innerHeight / 2 - r.top) / Math.max(1, r.height)))
}

const SPEED = 320 // px per second at full sprint
let raf = 0
let last = 0
let stepAcc = 0
let reduced = false
function tick(t: number) {
  raf = requestAnimationFrame(tick)
  const dt = Math.min(0.25, (t - (last || t)) / 1000)
  last = t
  const l = lane.value
  if (!l) return
  // stretches animate their width, so read them every frame
  const left = l.getBoundingClientRect().left
  const rects = stopEls.value.map((el) => el.getBoundingClientRect())
  const cur = rects[idx.value]
  if (!cur) return
  const start = cur.left - left + 10 // just past the icon's centre
  const end = cur.right - left - 4
  const target = start + (end - start) * progress.value
  const d = target - runner.value
  if (reduced) runner.value = target
  else if (Math.abs(d) > 0.5) runner.value += Math.sign(d) * Math.min(Math.abs(d), SPEED * dt)
  running.value = !reduced && Math.abs(d) > 1
  if (running.value) dir.value = Math.sign(d) || 1
  stepAcc += dt
  if (stepAcc > 0.1) { stepAcc = 0; frame.value = running.value ? 1 - frame.value : 0 }
  // an icon is grabbed once he reaches it; running back past it puts it back
  rects.forEach((r, k) => { got.value[k] = runner.value >= r.left - left + 6 })
}

/*
 * Lit dots on the runway (6px cells, the dot in the first 3px): the one under him
 * when he stands still; up to four behind him while he runs, kicked up 2px and
 * settling at 1px, fading with distance. Keyed by cell so each new one animates.
 */
const DOT = 6
const trail = computed(() => {
  const cell = Math.floor(runner.value / DOT)
  if (!running.value) return [{ cell, k: 0 }]
  return [1, 2, 3, 4].map((k) => ({ cell: cell - k * dir.value, k })).filter((t) => t.cell >= 0)
})

let mraf = 0
const onScroll = () => { if (!mraf) mraf = requestAnimationFrame(() => { mraf = 0; sectionProgress() }) }
watch(() => props.active, () => nextTick(sectionProgress))
onMounted(() => {
  reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  addEventListener('scroll', onScroll, { passive: true })
  addEventListener('resize', onScroll)
  sectionProgress()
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
      <a
        v-for="(s, k) in sections"
        :key="s.id"
        ref="stopEls"
        :href="`#${s.id}`"
        class="stop"
        :class="{ 'is-active': k === idx, 'is-next': k === idx + 1, got: got[k] }"
        :style="{ flexBasis: `${widths[k]}%` }"
        :aria-current="k === idx ? 'location' : undefined"
        :aria-label="k === idx + 1 ? `Next: ${s.nav}` : s.nav"
      >
        <img :src="s.icon" alt="" width="16" height="16" class="stop-icon">
        <span v-if="k === idx" class="stop-text">
          <span class="stop-name">{{ s.nav }}</span>
          <span class="stop-desc">{{ s.desc }}</span>
        </span>
        <span v-else-if="k === idx + 1" class="stop-text">
          <span class="stop-name">{{ s.short }}</span>
          <span class="stop-eyebrow">
            Next
            <!-- pixel-art ">" -->
            <svg viewBox="0 0 5 7" width="5" height="7" shape-rendering="crispEdges" aria-hidden="true">
              <path d="M0 0h2v1H0zM1 1h2v1H1zM2 2h2v1H2zM3 3h2v1H3zM2 4h2v1H2zM1 5h2v1H1zM0 6h2v1H0z" />
            </svg>
          </span>
        </span>
      </a>

      <!-- lit runway dots under and behind him -->
      <span
        v-for="t in trail"
        :key="`${t.cell}-${running}`"
        class="lit"
        :class="{ kick: running }"
        :style="{ left: `${t.cell * DOT}px`, opacity: 1 - t.k * 0.2 }"
        aria-hidden="true"
      />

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

/* the track: one stretch per section, start to finish */
.track {
  position: relative;
  display: flex;
  align-items: stretch;
  width: 100%;
  min-width: 0;
  padding-bottom: 14px;
  /* dotted runway the runner runs on (6px cells, 3px dots), on a 6px stripe in the footer's grey */
  background:
    linear-gradient(90deg, var(--c-line) 50%, transparent 0) 0 calc(100% - 6px) / 6px 2px repeat-x,
    linear-gradient(var(--c-bg-deep), var(--c-bg-deep)) 0 100% / 100% 6px no-repeat;
}

.stop {
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--s-2);
  flex: 0 1 auto;
  min-width: 0;
  color: var(--c-muted);
  text-decoration: none;
  transition: flex-basis 0.5s var(--ease);
}
/* the next section keeps room for its name; the current stretch gives way */
.stop.is-next { flex-shrink: 0; min-width: max-content; padding-right: var(--s-3); }
.stop.is-active { flex-shrink: 1; }
/* each stretch starts with a tick on the ground */
.stop::before { content: ''; position: absolute; left: 0; bottom: -8px; width: 2px; height: 6px; background: var(--c-line); }
.stop:first-child::before { display: none; }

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
.stop-eyebrow { display: inline-flex; align-items: center; gap: 4px; font-family: var(--f-display); font-size: var(--t-sm); font-weight: 700; line-height: 1; color: var(--c-accent); }
.stop-eyebrow svg { fill: currentColor; image-rendering: pixelated; }
.stop.is-active .stop-name { color: var(--c-text); }
.stop.is-next .stop-name { font-size: var(--t-base); }
.stop:hover .stop-name { color: var(--c-accent); }

.lit { position: absolute; bottom: 6px; width: 3px; height: 2px; background: var(--c-accent); pointer-events: none; }
/* kicked up as he passes: up 2px, settling at 1px */
.lit.kick { animation: kick 0.3s steps(3) forwards; }
@keyframes kick { 0% { transform: none; } 40% { transform: translateY(-2px); } 100% { transform: translateY(-1px); } }
.runner { position: absolute; left: -7px; bottom: 8px; width: 14px; height: 14px; image-rendering: pixelated; pointer-events: none; }
.runner.running { animation: hop 0.2s steps(1) infinite; }
@keyframes hop { 50% { margin-bottom: 1px; } }
.r-mane { fill: #efe3cf; }
.r-face { fill: #8b4a2b; }
.r-eye { fill: var(--c-bg-deep); }
.r-leg { fill: #5b3420; }

/* narrow screens: the current section keeps its name, the next shows icon and eyebrow */
@media (max-width: 44rem) {
  .stop-desc, .stop.is-next .stop-name { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .stop { transition: none; }
  .runner.running, .stop.got .stop-icon, .lit.kick { animation: none; }
}
</style>
