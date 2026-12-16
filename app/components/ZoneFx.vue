<script setup lang="ts">
/*
 * Background machinery for the content zone, pinned to the viewport:
 *  - right: a meshed pair of pixel gears peeking in from the edge
 *  - left (wide screens): a chain of three gears, and a pipe beside the page
 *    index that orange blobs flow up as you scroll
 * Everything moves in whole-pixel steps tied to scroll position.
 * Decoration only: hidden from assistive tech, frozen under reduced motion.
 */
defineProps<{ opacity: number }>()

// right pair
const big = pixelGear(16, 26)
const mid = pixelGear(10, 17)
const { deg, y } = useGearTurn(big.teeth)
// mid meshes with big: opposite direction, ratio by teeth, half-tooth phase
const midDeg = computed(() => -deg.value * (big.teeth / mid.teeth) + 180 / mid.teeth)

// left chain: big turns with the page, mid against it, small with it again
const lBig = pixelGear(12, 20)
const lMid = pixelGear(9, 13)
const lSmall = pixelGear(7, 9)
const lMidDeg = computed(() => -deg.value * (lBig.teeth / lMid.teeth) * (big.teeth / lBig.teeth) + 180 / lMid.teeth)
const lBigDeg = computed(() => deg.value * (big.teeth / lBig.teeth))
const lSmallDeg = computed(() => lBigDeg.value * (lBig.teeth / lSmall.teeth))

// pipe: on a 40 x 140 cell grid, it rises straight up beside the page index,
// then at 80% of the way up an S-bend steps it 8 columns left, and it carries
// on to the top. It is drawn one row at a time, so every cell is painted once:
// walls and inside never overlap, even through the bend.
// the top 15 rows run up under the nav, so when the page first reaches here the
// pipe meets the roles marquee's bottom edge
const ROWS = 155
const BEND_TOP = 31 // rows 31..49 hold the S (on screen it sits about 80% up)
const BEND_LEN = 18
const X_LOW = 33 // centre column below the bend
const X_HIGH = 25 // and above it
const smooth = (t: number) => t * t * (3 - 2 * t)
/** centre column (the right one of the 2-wide inside) for each row */
const centre = Array.from({ length: ROWS }, (_, y) => {
  if (y <= BEND_TOP) return X_HIGH
  if (y >= BEND_TOP + BEND_LEN) return X_LOW
  return Math.round(X_HIGH + (X_LOW - X_HIGH) * smooth((y - BEND_TOP) / BEND_LEN))
})
const FLANGE_EVERY = 24
const wallSet = new Set<string>()
const innerSet = new Set<string>()
const flangeSet = new Set<string>()
for (let y = 0; y < ROWS; y++) {
  const x = centre[y]!
  wallSet.add(`${x - 2},${y}`); wallSet.add(`${x + 1},${y}`)
  innerSet.add(`${x - 1},${y}`); innerSet.add(`${x},${y}`)
  // where the centre steps right going down, close the diagonal gaps on the
  // outside of the bend: the left wall on the row below, the right wall on this row
  const nx = centre[y + 1] ?? x
  for (let w = x; w < nx; w++) { wallSet.add(`${w - 2},${y + 1}`); wallSet.add(`${w + 2},${y}`) }
  // a flange ring on the straight runs: one cell out on each side
  const straight = y < BEND_TOP - 2 || y > BEND_TOP + BEND_LEN + 2
  if (straight && y % FLANGE_EVERY === 6) { flangeSet.add(`${x - 3},${y}`); flangeSet.add(`${x + 2},${y}`) }
}
for (const k of wallSet) { innerSet.delete(k); flangeSet.delete(k) } // each cell is painted once
const toPath = (set: Set<string>) => [...set].map((k) => { const [x, y] = k.split(','); return `M${x} ${y}h1v1h-1z` }).join('')
const wallPath = toPath(wallSet)
const innerPath = toPath(innerSet)
const flangePath = toPath(flangeSet)

let reduced = false
onMounted(() => { reduced = matchMedia('(prefers-reduced-motion: reduce)').matches })
// blobs flow up the inside, a row every 4px scrolled. Each is 2 rows long with a
// 1-row fading tail, and they are 16 rows apart, so two blobs never share a cell.
const GAP = 16
const blobs = computed(() => {
  const step = reduced ? 0 : Math.floor(y.value / 4)
  const out: { x: number; y: number; o: number }[] = []
  for (let head = ROWS - 1 - (step % GAP); head >= -2; head -= GAP) {
    for (let k = 0; k < 3; k++) {
      const r = head + k
      if (r < 0 || r >= ROWS) continue
      const x = centre[r]!
      for (const c of [x - 1, x]) if (innerSet.has(`${c},${r}`)) out.push({ x: c, y: r, o: k < 2 ? 1 : 0.4 })
    }
  }
  return out
})
</script>

<template>
  <div class="fx" :style="{ '--fx-o': opacity }" aria-hidden="true">
    <div class="fx-pin">
      <svg class="g g-big" :viewBox="`0 0 ${big.size} ${big.size}`" shape-rendering="crispEdges" :style="{ transform: `rotate(${deg}deg)` }">
        <path :d="big.path" /><rect :x="big.size / 2 - 1" :y="big.size / 2 - 1" width="2" height="2" class="hub" />
      </svg>
      <svg class="g g-mid" :viewBox="`0 0 ${mid.size} ${mid.size}`" shape-rendering="crispEdges" :style="{ transform: `rotate(${midDeg}deg)` }">
        <path :d="mid.path" /><rect :x="mid.size / 2 - 1" :y="mid.size / 2 - 1" width="2" height="2" class="hub" />
      </svg>

      <div class="left">
        <svg class="circuit" viewBox="0 0 40 155" shape-rendering="crispEdges">
          <path :d="innerPath" class="inner" />
          <path :d="wallPath" class="trace" />
          <path :d="flangePath" class="flange" />
          <rect v-for="(b, k) in blobs" :key="k" :x="b.x" :y="b.y" width="1" height="1" class="packet" :style="{ opacity: b.o }" />
        </svg>
        <svg class="g l-big" :viewBox="`0 0 ${lBig.size} ${lBig.size}`" shape-rendering="crispEdges" :style="{ transform: `rotate(${lBigDeg}deg)` }">
          <path :d="lBig.path" /><rect :x="lBig.size / 2 - 1" :y="lBig.size / 2 - 1" width="2" height="2" class="hub" />
        </svg>
        <svg class="g l-mid" :viewBox="`0 0 ${lMid.size} ${lMid.size}`" shape-rendering="crispEdges" :style="{ transform: `rotate(${lMidDeg}deg)` }">
          <path :d="lMid.path" /><rect :x="lMid.size / 2 - 1" :y="lMid.size / 2 - 1" width="2" height="2" class="hub" />
        </svg>
        <svg class="g l-small" :viewBox="`0 0 ${lSmall.size} ${lSmall.size}`" shape-rendering="crispEdges" :style="{ transform: `rotate(${lSmallDeg}deg)` }">
          <path :d="lSmall.path" />
        </svg>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* clip, not hidden: hidden would make this the scroll container and break sticky */
.fx { position: absolute; inset: 0; z-index: -1; pointer-events: none; overflow: clip; }
/* the gears fade in with the section bar; the pipe is always there, so it meets the roles marquee */
.g { opacity: var(--fx-o); transition: opacity var(--d-fast) linear; }
.fx-pin { position: sticky; top: 0; height: 100vh; opacity: 0.6; }
.g { position: absolute; transform-origin: center; }
.g path { fill: var(--c-line); }
.hub { fill: var(--c-accent); }
/* 8px cells. big's centre sits on the viewport's right edge; mid's centre is (24, 32) cells away = 40, the sum of their pitch radii, so the teeth mesh */
.g-big { --c: 8px; width: calc(52 * var(--c)); right: calc(-26 * var(--c)); bottom: calc(-6 * var(--c)); }
.g-mid { --c: 8px; width: calc(34 * var(--c)); right: calc(-26 * var(--c) + 26 * var(--c) + 24 * var(--c) - 17 * var(--c)); bottom: calc(-6 * var(--c) + 26 * var(--c) + 32 * var(--c) - 17 * var(--c)); opacity: calc(0.85 * var(--fx-o)); }

/* left side: no clip of its own, so like the right gears it runs on behind the page */
.left { display: none; position: absolute; inset: 0; }
@media (min-width: 96rem) { .left { display: block; } }
/* 6px cells. big's centre on the left edge 12 cells up; mid is (16, 26.5) away = 31 = 19 + 12 pitch;
   small is (12, 16) from mid = 20 = 12 + 8 pitch. Cell size is set per gutter width below */
/* cells shrink with the gutter so the chain (37 cells) ends 24px short of the pipe */
.left .g { --c: clamp(1px, calc(((100vw - var(--w-zone)) / 2 - 30px) / 37), 6px); }
.l-big { width: calc(40 * var(--c)); left: calc(-20 * var(--c)); bottom: calc(-8 * var(--c)); }
.l-mid { width: calc(26 * var(--c)); left: calc(3 * var(--c)); bottom: calc(25.5 * var(--c)); opacity: calc(0.85 * var(--fx-o)); }
.l-small { width: calc(18 * var(--c)); left: calc(19 * var(--c)); bottom: calc(45.5 * var(--c)); opacity: calc(0.7 * var(--fx-o)); }
.l-small path { fill: var(--c-muted); opacity: 0.45; }

/* top-anchored; the pipe runs on past the bottom of short screens, so blobs rise in from the edge */
.circuit { position: absolute; left: calc((100vw - var(--w-zone)) / 2 - 34 * 6px); top: 0; width: calc(40 * 6px); } /* the pipe's lower run (column 33) ends 24px left of the .zur { } index, which starts 24px into the zone */
.trace { fill: var(--c-line); }
.inner { fill: var(--c-bg-deep); }
.flange { fill: var(--c-muted); opacity: 0.5; }
.packet { fill: var(--c-accent); }

@media (max-width: 60rem) { .fx { display: none; } }
</style>
