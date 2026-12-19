<script setup lang="ts">
/*
 * The change between two home sections, as an achievement popup. A
 * zero-height marker sits at the boundary; crossing it plays a 2 s toast: it
 * drops down from under the section bar, its ring fills, the status line
 * appears, then it goes back up.
 */
const props = defineProps<{
  level: string // 'LV.02', 'CLEAR', …
  done: string // closes the level before: 'Inventory closed.'
  icon: 'tape' | 'cart' | 'notes' | 'pad' | 'coin'
  status: string // shown once the bar is full: '▶ press play'
  end?: boolean // the page's last one: stays shown once you reach the bottom
}>()

/* icons on a pixel grid: x line, o orange, y yellow, b light blue, d dark */
const ICONS: Record<string, string[]> = {
  tape: [
    'xxxxxxxxxxxxxxxx',
    'x..............x',
    'x.oooooooooooo.x',
    'x.o.dd....dd.o.x',
    'x.o.dd....dd.o.x',
    'x.oooooooooooo.x',
    'x..............x',
    'x...xxxxxxxx...x',
    'x..x........x..x',
    'xxxxxxxxxxxxxxxx',
  ],
  cart: [
    '..xxxxxxxx..',
    '.x........x.',
    'x..xxxxxx..x',
    'x..........x',
    'x.oooooooo.x',
    'x.oyyyyyyo.x',
    'x.oyyyyyyo.x',
    'x.oooooooo.x',
    'x..........x',
    'xxxxxxxxxxxx',
    '.o.o.o.o.o..',
  ],
  notes: [
    'xxxxxxxxx...',
    'x.......xx..',
    'x.......x.x.',
    'x.......xxxx',
    'x..........x',
    'x.oooooo...x',
    'x..........x',
    'x.bbbbbbbb.x',
    'x..........x',
    'x.bbbbbb...x',
    'x..........x',
    'x.bbbbbbb..x',
    'x..........x',
    'xxxxxxxxxxxx',
  ],
  pad: [
    '..xxxxxxxxxxxx..',
    '.x............x.',
    'x...o......y...x',
    'x..ooo...b...o.x',
    'x...o......b...x',
    'x......xx......x',
    'x....xx..xx....x',
    '.x..x......x..x.',
    '..xx........xx..',
  ],
  coin: [
    '..yyyyyy..',
    '.yyyyyyyy.',
    'yyyoooyyyy',
    'yyyoyyyyyy',
    'yyyoyyyyyy',
    'yyyoyyyyyy',
    'yyyoooyyyy',
    '.yyyyyyyy.',
    '..yyyyyy..',
  ],
}
const FILL: Record<string, string> = { x: '#bec4ca', o: 'var(--c-accent)', y: '#ffd23f', b: '#a9d6ff', d: '#2a333b' }
const grid = computed(() => ICONS[props.icon]!)
const cells = computed(() => grid.value.flatMap((row, y) =>
  [...row].flatMap((c, x) => (FILL[c] ? [{ x, y, fill: FILL[c] }] : []))))

const SEGS = 10
const el = ref<HTMLElement>()
/* 0 → 1: the toast's whole life */
const p = ref(0)

/*
 * Timed, not scroll-held: when the boundary passes 70% of the way up the screen
 * on the way down, the popup plays once over 2 s (drop in, ring fills, status,
 * back up) while the page keeps scrolling freely. Scroll back above the
 * boundary and it's ready to play again. The last one (CLEAR) stops once shown.
 */
const DURATION = 2000
let played = false
let raf = 0
let t0 = 0
function tick(now: number) {
  if (!t0) t0 = now
  const v = Math.min(1, (now - t0) / DURATION)
  p.value = props.end ? Math.min(v, 0.6) : v
  raf = v < 1 && !(props.end && v >= 0.6) ? requestAnimationFrame(tick) : 0
}
function check() {
  const r = el.value?.getBoundingClientRect()
  if (!r) return
  const vh = innerHeight
  if (!played && r.top < vh * 0.7) {
    played = true
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { p.value = props.end ? 0.6 : 0; return }
    t0 = 0
    cancelAnimationFrame(raf)
    raf = requestAnimationFrame(tick)
  } else if (played && r.top > vh * 0.85) {
    played = false // back above the boundary
    cancelAnimationFrame(raf)
    raf = 0
    p.value = 0
  }
}
onMounted(() => {
  /* already past it on load (deep link, reload): don't play it then */
  const r = el.value?.getBoundingClientRect()
  if (r && r.top < innerHeight * 0.7) played = true
  addEventListener('scroll', check, { passive: true })
  addEventListener('resize', check)
})
onBeforeUnmount(() => {
  removeEventListener('scroll', check)
  removeEventListener('resize', check)
  cancelAnimationFrame(raf)
})

/* life: slide in over 0–0.15, bar fills 0.15–0.55, hold, slide out 0.85–1 */
const shown = computed(() => p.value > 0 && p.value < 1)
const slide = computed(() => {
  const v = p.value
  const t = v < 0.15 ? v / 0.15 : v > 0.85 ? (1 - v) / 0.15 : 1
  return Math.round(Math.min(1, Math.max(0, t)) * 4) / 4 // in 4 hard steps
})
const filled = computed(() => Math.round(Math.min(1, Math.max(0, (p.value - 0.15) / 0.4)) * SEGS))
const loaded = computed(() => filled.value >= SEGS)

/*
 * Stacking, like the game's toasts: popups on screen at once share one list,
 * newest first. A new one drops in at the top and pushes the others down a
 * slot instead of covering them.
 */
const stack = useState<string[]>('lvl-stack', () => [])
const id = useId()
watch(shown, (on) => {
  stack.value = stack.value.filter(k => k !== id)
  if (on) stack.value = [id, ...stack.value]
})
onBeforeUnmount(() => { stack.value = stack.value.filter(k => k !== id) })
const slot = computed(() => Math.max(0, stack.value.indexOf(id)))

/*
 * The ring: top and bottom never fill in sync. At each step one of them runs a
 * pixel ahead, now and then two; which one is picked from the level and the
 * step, so scrolling back and forth over a step always shows the same thing.
 */
const lead = computed(() => {
  const k = filled.value
  if (!k || loaded.value) return { t: 0, b: 0 }
  let h = k * 2654435761
  for (const ch of props.level) h = Math.imul(h ^ ch.charCodeAt(0), 2246822519)
  h = (h ^ (h >>> 13)) >>> 0
  const n = h % 5 === 0 ? 2 : 1
  return h % 2 ? { t: n, b: 0 } : { t: 0, b: n }
})
</script>

<template>
  <div ref="el" class="lvl-run" aria-hidden="true">
    <div v-show="shown" class="lvl-clip">
    <div class="lvl" :class="{ loaded }" :style="{ '--slide': slide, '--q': filled / SEGS, '--slot': slot }">
      <!-- the progress: a pixel track just inside the border -->
        <span class="ring ring-l" :style="{ height: filled ? '100%' : '0' }" />
        <span class="ring ring-t" :style="{ '--w': filled / SEGS, '--o': lead.t }" />
        <span class="ring ring-b" :style="{ '--w': filled / SEGS, '--o': lead.b }" />
        <span class="ring ring-r" :style="{ height: loaded ? '100%' : '0' }" />
      <span class="lvl-icon-box">
        <svg
          class="lvl-icon"
          :viewBox="`0 0 ${grid[0]!.length} ${grid.length}`"
          :style="{ width: `${grid[0]!.length * 3}px`, height: `${grid.length * 3}px` }"
          shape-rendering="crispEdges"
        >
          <rect v-for="c in cells" :key="`${c.x}-${c.y}`" :x="c.x" :y="c.y" width="1" height="1" :fill="c.fill" />
        </svg>
      </span>
      <span class="lvl-text">
        <span class="lvl-done label"><b>{{ level }}</b> {{ done }}</span>
        <span class="lvl-title"><slot /></span>
        <span class="lvl-load">
          <span class="lvl-status label">{{ loaded ? status : 'loading…' }}</span>
        </span>
      </span>
    </div>
    </div>
  </div>
</template>

<style scoped>
/* just a marker at the boundary: no empty space on the page */
.lvl-run { height: 0; }

/* a window right under the section bar: the popup drops out of the bar's bottom edge */
.lvl-clip {
  position: fixed;
  z-index: 19;
  top: calc(var(--nav-h) + var(--zone-bar-h));
  right: 0;
  left: 0;
  height: 24rem; /* room for a few stacked popups */
  overflow: hidden;
  pointer-events: none;
}
.lvl {
  position: absolute;
  top: var(--s-2);
  right: var(--s-4);
  display: flex;
  align-items: center;
  gap: var(--s-3);
  width: min(calc(100vw - var(--s-4) * 2), 25rem);
  padding: var(--s-2) var(--s-3) var(--s-2) var(--s-2);
  background: #1b1f23;
  border: 2px solid #000;
  box-shadow: inset 0 0 0 2px #4a545e, inset 0 -4px 0 2px #2a3137, 4px 4px 0 #000;
  /* drops in from under the bar; older ones sit a slot lower each */
  transform: translateY(calc((1 - var(--slide)) * -1 * (100% + var(--s-5)) + var(--slot, 0) * (100% + var(--s-2))));
  transition: transform 0.24s steps(3);
  pointer-events: none;
}
.lvl-icon-box {
  display: grid;
  place-items: center;
  flex: none;
  width: 3.5rem;
  height: 3.5rem;
  background: #0f1215;
  box-shadow: inset 0 0 0 2px #2a3137;
}
.lvl-icon { image-rendering: pixelated; }
.lvl-text { display: grid; gap: 4px; min-width: 0; }
.lvl-done { color: #ffd23f; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.lvl-done b { margin-right: 4px; font-weight: 400; color: var(--c-accent); }
.lvl-title { font-family: var(--f-display); font-size: var(--t-xl); line-height: 1; color: var(--c-text); }
.lvl-title :deep(em) { font-style: normal; color: var(--c-accent); }
.lvl-load { display: flex; align-items: center; gap: var(--s-2); margin-top: 2px; }
.lvl-status { color: var(--c-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.lvl.loaded .lvl-status { color: var(--c-accent); }

/* --- progress ring --- */
.lvl-icon-box, .lvl-text { position: relative; z-index: 1; }

/* ring: a track of 6px pixels in the inner padding, filling left to right */
.lvl { padding: calc(var(--s-2) + 8px) calc(var(--s-3) + 8px) calc(var(--s-2) + 8px) calc(var(--s-2) + 8px); }
.lvl::before, .ring { --px: 6px; --gap: 3px; }
/* the unlit track: the same pixels, dark */
.lvl::before {
  content: '';
  position: absolute;
  inset: 4px 4px 6px;
  background:
    repeating-linear-gradient(90deg, #2a3137 0 var(--px), transparent 0 calc(var(--px) + var(--gap))) top / 100% var(--px) no-repeat,
    repeating-linear-gradient(90deg, #2a3137 0 var(--px), transparent 0 calc(var(--px) + var(--gap))) bottom / 100% var(--px) no-repeat,
    repeating-linear-gradient(180deg, #2a3137 0 var(--px), transparent 0 calc(var(--px) + var(--gap))) left / var(--px) 100% no-repeat,
    repeating-linear-gradient(180deg, #2a3137 0 var(--px), transparent 0 calc(var(--px) + var(--gap))) right / var(--px) 100% no-repeat;
}
.ring { position: absolute; }
/*
 * A pixel lights up grey and warms a shade each step, through eight hard shades,
 * to settle orange: one colour per pixel, so the leading edge reads as a short
 * grey → amber → orange ramp behind it.
 */
.ring-t, .ring-b {
  left: 4px;
  /* whole pixels only */
  width: min(100% - 8px, round(down, calc((100% - 8px) * var(--w, 0)), calc(var(--px) + var(--gap))) + var(--o, 0) * (var(--px) + var(--gap)));
  height: var(--px);
  --cell: calc(var(--px) + var(--gap));
  background: linear-gradient(to left,
    #7d8994 0 calc(var(--cell) * 1),
    #958e88 calc(var(--cell) * 1) calc(var(--cell) * 2),
    #ad947c calc(var(--cell) * 2) calc(var(--cell) * 3),
    #c59970 calc(var(--cell) * 3) calc(var(--cell) * 4),
    #dd9f64 calc(var(--cell) * 4) calc(var(--cell) * 5),
    #f1a057 calc(var(--cell) * 5) calc(var(--cell) * 6),
    #f6944a calc(var(--cell) * 6) calc(var(--cell) * 7),
    #fa873d calc(var(--cell) * 7) calc(var(--cell) * 8),
    rgb(255 122 48) calc(var(--cell) * 8));
  -webkit-mask: repeating-linear-gradient(90deg, #000 0 var(--px), transparent 0 calc(var(--px) + var(--gap)));
  mask: repeating-linear-gradient(90deg, #000 0 var(--px), transparent 0 calc(var(--px) + var(--gap)));
}
.ring-t { top: 4px; }
.ring-b { bottom: 6px; }
.ring-l, .ring-r {
  top: 4px;
  width: var(--px);
  max-height: calc(100% - 10px);
  -webkit-mask: repeating-linear-gradient(180deg, #000 0 var(--px), transparent 0 calc(var(--px) + var(--gap)));
  mask: repeating-linear-gradient(180deg, #000 0 var(--px), transparent 0 calc(var(--px) + var(--gap)));
}
.ring-l { left: 4px; background: rgb(255 122 48); }
.loaded .ring-t, .loaded .ring-b { background: rgb(255 122 48); }
.ring-r { right: 4px; background: rgb(255 122 48); }

@media (max-width: 40rem) {
  /* phones: the popups rise from the bottom edge instead, newer ones pushing older ones up */
  .lvl-clip { top: auto; bottom: 0; padding-bottom: env(safe-area-inset-bottom, 0px); }
  .lvl {
    top: auto;
    bottom: var(--s-2);
    right: var(--s-2);
    width: calc(100vw - var(--s-2) * 2);
    transform: translateY(calc((1 - var(--slide)) * (100% + var(--s-5)) - var(--slot, 0) * (100% + var(--s-2))));
  }
  /* small type: the three lines together stay within the icon's height */
  .lvl-icon-box { width: 3rem; height: 3rem; }
  .lvl-text { gap: 2px; max-height: 3rem; }
  .lvl-done, .lvl-status { font-size: 0.625rem; line-height: 1.2; }
  .lvl-title { overflow: hidden; font-size: var(--t-md); line-height: 1.1; white-space: nowrap; text-overflow: ellipsis; }
  .lvl-load { margin-top: 0; }
}
</style>
