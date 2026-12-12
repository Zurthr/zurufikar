<script setup lang="ts">
/*
 * Background machinery for the content zone, pinned to the viewport:
 *  - right: a meshed pair of pixel gears peeking in from the edge
 *  - left (wide screens): a chain of three gears, and circuit traces whose
 *    nodes pass orange data packets along as you scroll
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

// circuit: a T on a 40 x 140 cell grid. One trunk climbs from the bottom of the
// screen along the content edge, then branches at the top: three long branches
// left, two short ones right. Every route starts at the bottom, so data flows up.
const TRUNK_X = 33
const ROUTES: [number, number][][] = [
  [[TRUNK_X, 139], [TRUNK_X, 8], [20, 8], [20, 2], [6, 2]],
  [[TRUNK_X, 139], [TRUNK_X, 18], [14, 18], [14, 28], [3, 28]],
  [[TRUNK_X, 139], [TRUNK_X, 36], [24, 36], [24, 46], [10, 46]],
  [[TRUNK_X, 139], [TRUNK_X, 3], [38, 3]],
  [[TRUNK_X, 139], [TRUNK_X, 26], [38, 26]],
]
/** Every cell along a route, corner to corner. */
const cells = ROUTES.map((pts) => {
  const out: [number, number][] = []
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1]!, [x1, y1] = pts[i]!
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))
    for (let k = i === 1 ? 0 : 1; k <= n; k++) out.push([x0 + Math.sign(x1 - x0) * k, y0 + Math.sign(y1 - y0) * k])
  }
  return out
})
// routes share the trunk: draw each cell once
const traceCells = [...new Set(cells.flat().map(([x, y]) => `${x},${y}`))].map((k) => k.split(',').map(Number) as [number, number])
const tracePath = traceCells.map(([x, y]) => `M${x} ${y}h1v1h-1z`).join('')
const corners = [...new Set(ROUTES.flatMap((pts) => pts.slice(1, -1)).map((p) => p.join(',')))].map((k) => k.split(',').map(Number) as [number, number])
const ends = ROUTES.map((pts) => pts[pts.length - 1]!)

let reduced = false
onMounted(() => { reduced = matchMedia('(prefers-reduced-motion: reduce)').matches })
const TAIL = 3
// one packet per route; it climbs a cell every 4px scrolled, then pauses a beat before the next
const packets = computed(() => cells.map((c, t) => {
  const step = reduced ? -99 : Math.floor(y.value / 4) + t * 37
  const head = step % (c.length + 20)
  const lit: { x: number; y: number; o: number }[] = []
  for (let k = 0; k < TAIL; k++) {
    const p = c[head - k]
    if (p) lit.push({ x: p[0], y: p[1], o: 1 - k * 0.3 })
  }
  return { lit, arrived: head >= c.length - 1 && head < c.length + 8 }
}))
</script>

<template>
  <div class="fx" :style="{ opacity }" aria-hidden="true">
    <div class="fx-pin">
      <svg class="g g-big" :viewBox="`0 0 ${big.size} ${big.size}`" shape-rendering="crispEdges" :style="{ transform: `rotate(${deg}deg)` }">
        <path :d="big.path" /><rect :x="big.size / 2 - 1" :y="big.size / 2 - 1" width="2" height="2" class="hub" />
      </svg>
      <svg class="g g-mid" :viewBox="`0 0 ${mid.size} ${mid.size}`" shape-rendering="crispEdges" :style="{ transform: `rotate(${midDeg}deg)` }">
        <path :d="mid.path" /><rect :x="mid.size / 2 - 1" :y="mid.size / 2 - 1" width="2" height="2" class="hub" />
      </svg>

      <div class="left">
        <svg class="circuit" viewBox="0 0 40 140" shape-rendering="crispEdges">
          <path :d="tracePath" class="trace" />
          <rect v-for="([x, y], k) in corners" :key="'c' + k" :x="x" :y="y" width="1" height="1" class="corner" />
          <g v-for="([x, y], k) in ends" :key="'n' + k">
            <rect :x="x - 1" :y="y - 1" width="3" height="3" class="node" :class="{ on: packets[k]?.arrived }" />
            <rect :x="x" :y="y" width="1" height="1" class="node-core" />
          </g>
          <template v-for="(p, t) in packets" :key="'p' + t">
            <rect v-for="(c, k) in p.lit" :key="k" :x="c.x" :y="c.y" width="1" height="1" class="packet" :style="{ opacity: c.o }" />
          </template>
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
.fx { position: absolute; inset: 0; z-index: -1; pointer-events: none; overflow: clip; transition: opacity var(--d-fast) linear; }
.fx-pin { position: sticky; top: 0; height: 100vh; opacity: 0.6; }
.g { position: absolute; transform-origin: center; }
.g path { fill: var(--c-line); }
.hub { fill: var(--c-accent); }
/* 8px cells. big's centre sits on the viewport's right edge; mid's centre is (24, 32) cells away = 40, the sum of their pitch radii, so the teeth mesh */
.g-big { --c: 8px; width: calc(52 * var(--c)); right: calc(-26 * var(--c)); bottom: calc(-6 * var(--c)); }
.g-mid { --c: 8px; width: calc(34 * var(--c)); right: calc(-26 * var(--c) + 26 * var(--c) + 24 * var(--c) - 17 * var(--c)); bottom: calc(-6 * var(--c) + 26 * var(--c) + 32 * var(--c) - 17 * var(--c)); opacity: 0.85; }

/* left side: no clip of its own, so like the right gears it runs on behind the page */
.left { display: none; position: absolute; inset: 0; }
@media (min-width: 96rem) { .left { display: block; } }
/* 6px cells. big's centre on the left edge 12 cells up; mid is (16, 26.5) away = 31 = 19 + 12 pitch;
   small is (12, 16) from mid = 20 = 12 + 8 pitch. Cell size is set per gutter width below */
/* cells shrink with the gutter so the chain (37 cells) ends 24px short of the trunk */
.left .g { --c: clamp(1px, calc(((100vw - var(--w-zone)) / 2 - 30px) / 37), 6px); }
.l-big { width: calc(40 * var(--c)); left: calc(-20 * var(--c)); bottom: calc(-8 * var(--c)); }
.l-mid { width: calc(26 * var(--c)); left: calc(3 * var(--c)); bottom: calc(25.5 * var(--c)); opacity: 0.85; }
.l-small { width: calc(18 * var(--c)); left: calc(19 * var(--c)); bottom: calc(45.5 * var(--c)); opacity: 0.7; }
.l-small path { fill: var(--c-muted); opacity: 0.45; }

/* top-anchored; the trunk runs on past the bottom of short screens, so packets rise in from the edge */
.circuit { position: absolute; left: calc((100vw - var(--w-zone)) / 2 - 34 * 6px); top: calc(var(--nav-h) + var(--s-5)); width: calc(40 * 6px); } /* trunk (column 33) ends 24px left of the .zur { } index, which starts 24px into the zone */
.trace { fill: var(--c-line); }
.corner { fill: var(--c-muted); opacity: 0.5; }
.node { fill: var(--c-line); transition: fill var(--d-fast) steps(1); }
.node.on { fill: var(--c-accent); }
.node-core { fill: var(--c-zone); }
.packet { fill: var(--c-accent); }

@media (max-width: 60rem) { .fx { display: none; } }
</style>
