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
/** Which strip of the sheet plays: running, the peace-sign idle, or the hand opening/closing between them. */
const mode = ref<'run' | 'idle' | 'open' | 'close'>('idle')
const tilt = ref(0) // deg; leans forward as soon as he isn't chasing a target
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

/*
 * Movement. His position lives in bar space: u = section index + progress through it
 * (2.4 is 40% through the third stretch). Each frame u is turned into pixels from the
 * stops' live positions, so while the stretches animate their widths he rides along
 * with his stretch instead of the bar sliding under him. Each stretch runs from its
 * icon to the next icon, so the end of one is the start of the next and crossing a
 * boundary needs no catch-up dash.
 * He chases the scroll target with a critically damped spring (eases in and out, never
 * overshoots), capped at MAX_SPEED so long jumps are a sprint, not a teleport.
 */
const MAX_SPEED = 420 // px per second at full sprint
const SPRING = 9 // spring stiffness (1/s): higher follows the scroll more tightly
const RUN_ON = 30, RUN_OFF = 12 // px/s: start running above, stop below (no flicker between)
let raf = 0
let last = 0
let stepAcc = 0
let wasRunning = false
let reduced = false
let u = -1 // bar-space position (-1 until the first frame places him)
let vel = 0 // bar-space units per second
const RUN_FRAMES = 8, RUN_STEP = 0.08, IDLE_FRAMES = 6, IDLE_STEP = 0.16
const OPEN_FRAMES = 4, CLOSE_FRAMES = 2, HAND_STEP = 0.07 // row 2: fist -> peace sign, then back
/**
 * Wink star: pops up in front of his face as the hand opens into the peace sign, tilts
 * back and forth and drops away. A 9px five-point pixel star, rows of '#' (body) and 'o' (shine).
 */
const WINK_ROWS = ['....#....', '....#....', '...###...', '####o####', '.###oo##.', '..##o##..', '..#####..', '.##...##.', '.#.....#.']
const winkPath = (ch: string) => WINK_ROWS.flatMap((row, y) => [...row.matchAll(new RegExp(`${ch === 'o' ? 'o' : '[#o]'}+`, 'g'))]
  .map((m) => `M${m.index} ${y}h${m[0].length}v1h-${m[0].length}z`)).join('')
const WINK_BODY = winkPath('#'), WINK_SHINE = winkPath('o')
const WINK_LIFE = 1000 // ms, matches the wink keyframes
const wink = ref(0) // bumps on every opening so the star restarts its animation
const winkOn = ref(false)
let winkTimer: ReturnType<typeof setTimeout> | undefined
function popWink() {
  wink.value++
  winkOn.value = true
  clearTimeout(winkTimer)
  winkTimer = setTimeout(() => { winkOn.value = false }, WINK_LIFE)
}
/** Pixel start of each stretch's run (just past its icon), plus where the last one ends. */
function anchors(rects: DOMRect[], left: number) {
  const a = rects.map((r) => r.left - left + 10)
  a.push(rects[rects.length - 1].right - left - 4)
  return a
}
/** Bar space to pixels, and the stretch's pixel width at that point (for speed limits). */
function toPx(v: number, a: number[]) {
  const k = Math.min(a.length - 2, Math.max(0, Math.floor(v)))
  const f = Math.min(1, Math.max(0, v - k))
  return { x: a[k] + (a[k + 1] - a[k]) * f, w: Math.max(1, a[k + 1] - a[k]) }
}
function tick(t: number) {
  raf = requestAnimationFrame(tick)
  const dt = Math.min(0.25, (t - (last || t)) / 1000)
  last = t
  const l = lane.value
  if (!l) return
  // stretches animate their width, so read them every frame
  const left = l.getBoundingClientRect().left
  const rects = stopEls.value.map((el) => el.getBoundingClientRect())
  if (!rects.length || !rects[idx.value]) return
  const a = anchors(rects, left)
  // read progress fresh every frame: right after the section changes, the stored value
  // still belongs to the old section and would aim him almost a whole stretch ahead
  sectionProgress()
  const target = idx.value + progress.value
  const uPrev = u
  if (u < 0 || reduced) { u = target; vel = 0 }
  else {
    // spring in small substeps so a long frame stays stable
    let rest = dt
    while (rest > 0) {
      const h = Math.min(rest, 1 / 120)
      vel += (-SPRING * SPRING * (u - target) - 2 * SPRING * vel) * h
      const cap = MAX_SPEED / toPx(u, a).w // the px cap in bar units for this stretch
      vel = Math.max(-cap, Math.min(cap, vel))
      u += vel * h
      rest -= h
    }
    if (Math.abs(u - target) < 1e-4 && Math.abs(vel) < 1e-3) { u = target; vel = 0 }
  }
  const prevX = runner.value
  runner.value = toPx(u, a).x
  // his real speed on screen, from his own movement along the bar
  const pxSpeed = Math.abs(vel) * toPx(u, a).w
  if (pxSpeed > 2) dir.value = Math.sign(vel) || dir.value
  else if (Math.abs(runner.value - prevX) > 0.5 && !running.value) dir.value = Math.sign(runner.value - prevX)
  running.value = !reduced && (running.value ? pxSpeed > RUN_OFF : pxSpeed > RUN_ON)
  // leans forward when standing, straight while running; straightens fast, leans in gently
  const want = running.value ? 0 : -6
  tilt.value = reduced ? want : tilt.value + (want - tilt.value) * (1 - Math.exp(-dt * (want ? 6 : 14)))
  // sprite sheet: row 0 is the run (8 frames), row 1 the peace-sign idle (6 frames, 160ms),
  // row 2 the fist opening into the peace sign (4 frames) and closing again (2), 70ms each.
  // Stopping opens the hand, then idles; starting closes it first (unless it never opened).
  // The run cycle speeds up with him so his feet keep pace with the ground.
  if (running.value !== wasRunning) {
    wasRunning = running.value
    if (reduced) mode.value = running.value ? 'run' : 'idle'
    else if (running.value) mode.value = mode.value === 'idle' ? 'close' : 'run'
    else { mode.value = 'open'; popWink() }
    frame.value = 0
    stepAcc = 0
  }
  stepAcc += dt
  const step = mode.value === 'run' ? RUN_STEP * Math.min(1.6, Math.max(0.65, 260 / Math.max(1, pxSpeed)))
    : mode.value === 'idle' ? IDLE_STEP : HAND_STEP
  if (!reduced && stepAcc >= step) {
    stepAcc = Math.min(stepAcc - step, step)
    const next = frame.value + 1
    if (mode.value === 'open' && next >= OPEN_FRAMES) { mode.value = 'idle'; frame.value = 0 }
    else if (mode.value === 'close' && next >= CLOSE_FRAMES) { mode.value = 'run'; frame.value = 0 }
    else frame.value = next % (mode.value === 'run' ? RUN_FRAMES : mode.value === 'idle' ? IDLE_FRAMES : 99)
  }
  // an icon is grabbed once he reaches it; running back past it puts it back
  rects.forEach((r, k) => { got.value[k] = runner.value >= r.left - left + 6 })
  // runway: light the blocks he steps on (and pop their sparkles)
  const cell = Math.floor(runner.value / DOT)
  // light every block he actually steps on (all of them, if he covered several this frame);
  // the one under his feet stays fresh while he stands on it
  // light only what his own feet covered: where he was a frame ago, measured on the bar
  // as it is now. When the stretches resize they carry him along, and that ride lights
  // nothing; he just lands on his new block.
  const from = uPrev >= 0 ? Math.floor(toPx(uPrev, a).x / DOT) : cell
  if (from !== cell) {
    const by = Math.sign(cell - from)
    for (let c = from + by; c !== cell + by; c += by) {
      touched.set(c, { since: t, at: t })
      if (!reduced && running.value) spawnSparks(c, t)
    }
  }
  // the block under him: lit while he stands on it or runs onto it, but not while the
  // resizing bar is only carrying him across blocks (that would leave a dotted streak)
  const carried = from === cell && Math.floor(prevX / DOT) !== cell
  const here = touched.get(cell)
  if (here) here.at = t
  else if (!carried) touched.set(cell, { since: t, at: t })
  // forget blocks that have faded out
  for (const [c, b] of touched) if (t - b.at > TRAIL_LIFE * 1000) touched.delete(c)
  now.value = t
  if (sparks.value.length && t - sparks.value[0].born > SPARK_LIFE * 1000) {
    sparks.value = sparks.value.filter((p) => t - p.born <= SPARK_LIFE * 1000)
  }
}

/*
 * Lit dots on the runway (6px cells, the dot in the first 3px): a block lights only when
 * Zur steps on it, kicks up 2px and settles at 1px, then glows down from orange through
 * yellow to a faint blue over TRAIL_LIFE once he has left it. About 3 blocks in 10 also
 * pop sparkles as he steps on them (picked by cell number, so the same ones every time).
 */
const DOT = 6
const TRAIL = 10
const sparkles = (cell: number) => ((cell * 7 + 3) % 10) < 3
/** Sparkle kinds on a 1px grid, up to ~1.5x the old 5px sparkle: a dot, a diamond and a four-point star. */
const SPARK_SHAPES = {
  dot: { box: '0 0 2 2', size: 2, d: 'M0 0h2v2H0z' },
  diamond: { box: '0 0 5 5', size: 5, d: 'M2 0h1v1h1v1h1v1H4v1H3v1H2V4H1V3H0V2h1V1h1z' },
  star: { box: '0 0 7 7', size: 7, d: 'M3 0h1v2h1v1h2v1H5v1H4v2H3V5H2V4H0V3h2V2h1z' },
} as const
type SparkKind = keyof typeof SPARK_SHAPES
const SPARK_KINDS: SparkKind[] = ['dot', 'dot', 'diamond', 'star']
// warm: soft oranges through amber and yellow to cream (no reds); a blue one is a rare treat (about 1 in 25)
const SPARK_COLORS = ['#ff9a46', '#ffa94e', '#ffb85c', '#ffc46a', '#ffd27a', '#ffd65c', '#ffe3a0', '#f4e0bc']
const SPARK_BLUE = '#bad6f0'
const SPARK_LIFE = 1.8 // seconds
type Spark = { id: number; x: number; kind: SparkKind; color: string; drift: number; rise: number; born: number }
const sparks = ref<Spark[]>([])
let sparkId = 0
/** Cheap repeatable noise from a cell number, so each cell always sparkles the same way. */
const hash = (n: number, k: number) => { const v = Math.sin(n * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v) }
function spawnSparks(cell: number, now: number) {
  if (!sparkles(cell)) return
  const count = 1 + Math.floor(hash(cell, 1) * 2) // one or two per block
  for (let i = 0; i < count; i++) {
    sparks.value.push({
      id: sparkId++,
      x: cell * DOT + 1.5 + (hash(cell, 2 + i) - 0.5) * 6,
      kind: SPARK_KINDS[Math.floor(hash(cell, 5 + i) * SPARK_KINDS.length)],
      color: hash(cell * 31 + i * 7 + 5, 23) < 0.04 ? SPARK_BLUE : SPARK_COLORS[Math.floor(hash(cell, 9 + i) * SPARK_COLORS.length)],
      drift: Math.round((hash(cell, 13 + i) - 0.5) * 10),
      rise: Math.round(10 + hash(cell, 17 + i) * 10),
      born: now,
    })
  }
}
// a block lights up only when Zur steps on it, then glows and fades on its own over
// TRAIL_LIFE, so the trail is exactly the path he ran, however fast or slow
const TRAIL_LIFE = 0.7 // seconds a stepped-on block keeps glowing
// cell -> when he stepped onto it (since, keys the dot so it kicks once) and when he
// last stood on it (at, where its fade starts)
const touched = new Map<number, { since: number; at: number }>()
const now = ref(0)
const trail = computed(() => {
  const t = now.value // read first: it's the only reactive input (touched is a plain Map)
  const out: { cell: number; k: number; since: number }[] = []
  for (const [cell, b] of touched) {
    if (cell < 0) continue
    // k runs 0..TRAIL over the block's life, so the colour and fade helpers stay the same
    const k = Math.min(TRAIL, Math.max(0, ((t - b.at) / 1000 / TRAIL_LIFE) * TRAIL))
    out.push({ cell, k, since: b.since })
  }
  return out
})
/**
 * Trail colour by distance behind him: orange at his feet, yellow through the middle,
 * cooling to a faint blue at the far end (k 0..TRAIL).
 */
const TRAIL_STOPS: [number, [number, number, number]][] = [
  [0, [255, 122, 48]], // orange
  [0.25, [255, 168, 70]], // amber
  [0.5, [255, 214, 92]], // yellow
  [0.75, [236, 226, 170]], // pale cream, so yellow doesn't go muddy on its way to blue
  [1, [186, 214, 240]], // slight blue
]
const smooth = (u: number) => u * u * (3 - 2 * u)
function trailColor(k: number) {
  const t = Math.min(1, Math.max(0, k / TRAIL))
  let i = 0
  while (i < TRAIL_STOPS.length - 2 && t > TRAIL_STOPS[i + 1][0]) i++
  const [t0, a] = TRAIL_STOPS[i], [t1, b] = TRAIL_STOPS[i + 1]
  const u = smooth((t - t0) / (t1 - t0))
  const c = a.map((v, j) => Math.round(v + (b[j] - v) * u))
  return `rgb(${c.join(' ')})`
}
/** Fades out along an ease, not a straight line, so the tail thins off softly. */
const trailOpacity = (k: number) => 1 - 0.6 * smooth(Math.min(1, k / TRAIL))
/** Sprite frame size in px: the 128px art at ~0.4x, so he stands about 42px tall. */
const FR = 52
/** Background offset of the current frame in the sheet (column, row) for the current mode. */
const spritePos = computed(() => {
  const [row, col] = mode.value === 'run' ? [0, frame.value] : mode.value === 'idle' ? [1, frame.value]
    : mode.value === 'open' ? [2, frame.value] : [2, OPEN_FRAMES + frame.value]
  return `${-col * FR}px ${-row * FR}px`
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
        :key="`${t.cell}-${t.since}`"
        class="lit kick"
        :style="{ left: `${t.cell * DOT}px`, opacity: trailOpacity(t.k), '--lit': trailColor(t.k) }"
        aria-hidden="true"
      />

      <!-- sparkles kicked up from the blocks he passes: a mix of dots, diamonds and
           four-point stars, each living on its own for SPARK_LIFE after it pops -->
      <svg
        v-for="p in sparks"
        :key="p.id"
        class="spark"
        :viewBox="SPARK_SHAPES[p.kind].box"
        :width="SPARK_SHAPES[p.kind].size"
        :height="SPARK_SHAPES[p.kind].size"
        :style="{ left: `${Math.round(p.x - SPARK_SHAPES[p.kind].size / 2)}px`, fill: p.color, '--drift': `${p.drift}px`, '--rise': `${p.rise}px` }"
        shape-rendering="crispEdges"
        aria-hidden="true"
      >
        <path :d="SPARK_SHAPES[p.kind].d" />
      </svg>

      <!-- Zur on the ground line: the sprite faces left, so running right flips him -->
      <div class="runner" :style="{ transform: `translateX(${runner}px) scaleX(${-dir})` }" aria-hidden="true">
        <span class="r-zur" :style="{ backgroundPosition: spritePos, transform: `rotate(${tilt}deg)` }" />
        <!-- wink star in front of his face as the peace sign comes up -->
        <svg v-if="winkOn" :key="wink" class="wink" viewBox="0 0 9 9" width="9" height="9" shape-rendering="crispEdges">
          <path :d="WINK_BODY" fill="#ffc94e" />
          <path :d="WINK_SHINE" fill="#fff3c4" />
        </svg>
      </div>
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

.lit { position: absolute; bottom: 6px; width: 3px; height: 2px; background: var(--lit, var(--c-accent)); box-shadow: 0 0 4px var(--lit, var(--c-accent)); pointer-events: none; }
/* sparkle: pops out of its block, floats up and drifts a little, twinkling as it fades
   (moves in whole steps so it stays a crisp pixel shape) */
.spark { position: absolute; bottom: 7px; max-width: none; pointer-events: none; animation: spark 1.8s steps(27) forwards; }
@keyframes spark {
  0% { transform: translate(0, 0); opacity: 0; }
  6% { opacity: 1; }
  30% { transform: translate(calc(var(--drift) * 0.4), calc(var(--rise) * -0.55)); opacity: 1; }
  45% { opacity: 0.55; }
  55% { opacity: 1; }
  75% { opacity: 0.4; }
  85% { opacity: 0.8; }
  100% { transform: translate(var(--drift), calc(var(--rise) * -1)); opacity: 0; }
}
/* wink star: pops at his face, then is thrown forward (the sprite faces left, so forward is
   -x; the runner is mirrored with him, so it always flies the way he faces). It arcs up a
   little and falls, rocking as it goes, and fades out */
.wink { position: absolute; left: 13px; top: 7px; max-width: none; pointer-events: none; transform-origin: 50% 50%;
  animation: wink 1s linear forwards; }
@keyframes wink {
  0% { transform: translate(0, 0) scale(0) rotate(-35deg); opacity: 1; animation-timing-function: ease-out; }
  14% { transform: translate(-1px, -1px) scale(1.3) rotate(12deg); animation-timing-function: ease-out; }
  24% { transform: translate(-2px, -2px) scale(1) rotate(-6deg); animation-timing-function: ease-out; }
  42% { transform: translate(-8px, -5px) rotate(-18deg); animation-timing-function: ease-in; }
  62% { transform: translate(-14px, -3px) rotate(10deg); animation-timing-function: ease-in; opacity: 1; }
  82% { transform: translate(-19px, 5px) rotate(-12deg); animation-timing-function: ease-in; opacity: 0.8; }
  100% { transform: translate(-23px, 16px) rotate(6deg); opacity: 0; }
}
/* kicked up as he passes: up 2px, settling at 1px */
.lit.kick { animation: kick 0.3s steps(3) forwards; }
@keyframes kick { 0% { transform: none; } 40% { transform: translateY(-2px); } 100% { transform: translateY(-1px); } }
/* 52px frames (FR), his feet on the frame's bottom row and his middle at x 26: about 42px tall */
.runner { position: absolute; left: -26px; bottom: 8px; width: 52px; height: 52px; pointer-events: none; }
/* the sheet is the full 128px art shown at ~0.4x; smooth downscaling keeps his
   outlines (nearest-neighbour at this ratio drops them). Same colours as the chat avatar,
   with the hoodie grayed in the sheet itself (CharacterSprite/codixel/export_web.js). */
.r-zur {
  position: absolute; top: 0; left: 0; width: 52px; height: 52px;
  background: url('/Assets/Sprites/zur-run.png') no-repeat;
  background-size: 416px 156px; /* 1024 x 384 sheet at 52/128 */
  /* tilt (set every frame from the script) pivots on his feet; the sprite faces left and
     the runner is mirrored when facing right, so the forward lean turns with him */
  transform-origin: 50% 100%;
}

/* below the sidebar breakpoint the track runs edge to edge, with room at its ends for Zur
   (he's 52px wide and centred on the runway, so 28px keeps him whole at the start) */
@media (max-width: 59.99rem) {
  .zone-bar { margin-inline: calc(var(--gutter) * -1); }
  .track { padding-inline: max(var(--gutter), 28px); }
}
/* narrow screens: the current section keeps its name, the next shows icon and eyebrow */
@media (max-width: 44rem) {
  .stop-desc, .stop.is-next .stop-name { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .stop, .r-zur { transition: none; }
  .stop.got .stop-icon, .lit.kick, .spark { animation: none; }
  .spark, .wink { display: none; }
}
</style>
