<script setup lang="ts">
/*
 * An isometric block world. Each featured project is a building:
 * FIG. 01 a library, FIG. 02 a bar-chart tower, FIG. 03 a gateway.
 */
import type { Project } from '~~/shared/types'
const props = defineProps<{ projects: Project[] }>()

const A = 22 // half a tile's width in px
type C = [number, number, number]
const P = (x: number, y: number, z: number) => [(x - y) * A, ((x + y) * A) / 2 - z * A] as const
const pts = (...p: C[]) => p.map(([x, y, z]) => P(x, y, z).map((n) => n.toFixed(1)).join(',')).join(' ')

interface Cube { x: number; y: number; z: number; accent?: boolean; b: number }
interface Building { cubes: Cube[]; label: { side: 'left' | 'right'; dy: number } }

const box = (b: number, xs: number[], ys: number[], zs: number[], accent?: (x: number, y: number, z: number) => boolean) =>
  xs.flatMap((x) => ys.flatMap((y) => zs.map((z) => ({ x, y, z, b, accent: accent?.(x, y, z) }))))
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i)

const buildings: Building[] = [
  // Library: 3x2 hall with a raised roof spine
  {
    cubes: [...box(0, range(1, 3), range(1, 2), range(0, 1)), ...box(0, [2], range(1, 2), [2], (x, y) => y === 1)],
    label: { side: 'left', dy: -56 },
  },
  // Chart tower: four columns, the tallest lit
  {
    cubes: [2, 4, 3, 5].flatMap((h, i) => box(1, [6 + i], [1], range(0, h - 1), (_x, _y, z) => h === 5 && z === h - 1)),
    label: { side: 'left', dy: -40 },
  },
  // Gateway: two pillars and a lintel
  {
    cubes: [...box(2, [3, 5], [6], range(0, 2)), ...box(2, range(3, 5), [6], [3], (x) => x === 4)],
    label: { side: 'left', dy: -44 },
  },
]

const scenery: Cube[] = [
  { x: 9, y: 6, z: 0, b: -1 }, { x: 9, y: 6, z: 1, b: -1 },
  { x: 0, y: 6, z: 0, b: -1 },
  { x: 8, y: 4, z: 0, b: -1 },
]

const all = computed(() =>
  [...buildings.flatMap((b) => b.cubes), ...scenery]
    .filter((c) => c.b < props.projects.length)
    .sort((a, b) => a.x + a.y - (b.x + b.y) || a.z - b.z || a.x - b.x),
)

const faces = (c: Cube) => {
  const { x, y, z } = c
  return {
    top: pts([x, y, z + 1], [x + 1, y, z + 1], [x + 1, y + 1, z + 1], [x, y + 1, z + 1]),
    left: pts([x, y + 1, z + 1], [x + 1, y + 1, z + 1], [x + 1, y + 1, z], [x, y + 1, z]),
    right: pts([x + 1, y, z + 1], [x + 1, y + 1, z + 1], [x + 1, y + 1, z], [x + 1, y, z]),
  }
}

const GX = 11, GY = 9
const floor = pts([0, 0, 0], [GX, 0, 0], [GX, GY, 0], [0, GY, 0])
const gridLines = [
  ...range(1, GX - 1).map((x) => [P(x, 0, 0), P(x, GY, 0)]),
  ...range(1, GY - 1).map((y) => [P(0, y, 0), P(GX, y, 0)]),
]

const labels = computed(() =>
  buildings.slice(0, props.projects.length).map((b, i) => {
    const top = b.cubes.reduce((m, c) => (c.z > m.z || (c.z === m.z && c.x + c.y < m.x + m.y) ? c : m))
    const [ax, ay] = P(top.x + 0.5, top.y + 0.5, top.z + 1)
    const left = b.label.side === 'left'
    return { i, ax, ay, ly: ay + b.label.dy, tx: ax + (left ? -8 : 8), anchor: left ? 'end' : 'start', project: props.projects[i]! }
  }),
)

// Frame: floor spans x -GY*A..GX*A; five cubes tall plus labels above
const VB = `${-GY * A - 40} ${-6 * A - 50} ${(GX + GY) * A + 80} ${((GX + GY) * A) / 2 + 6 * A + 60}`
const hover = ref<number | null>(null)
</script>

<template>
  <svg class="world" :viewBox="VB" role="img" aria-labelledby="world-title">
    <title id="world-title">An isometric block world where each building is a featured project</title>
    <polygon :points="floor" class="floor" />
    <line v-for="(l, i) in gridLines" :key="i" :x1="l[0][0]" :y1="l[0][1]" :x2="l[1][0]" :y2="l[1][1]" class="grid" />

    <g
      v-for="(c, i) in all"
      :key="`${c.x}-${c.y}-${c.z}`"
      class="cube"
      :class="{ 'is-accent': c.accent, 'is-scenery': c.b < 0, 'is-dim': hover !== null && c.b !== hover && c.b >= 0 }"
      :style="{ '--i': i }"
    >
      <polygon :points="faces(c).left" class="f-left" />
      <polygon :points="faces(c).right" class="f-right" />
      <polygon :points="faces(c).top" class="f-top" />
    </g>

    <NuxtLink
      v-for="l in labels"
      :key="l.i"
      :to="`/work/${l.project.slug}`"
      class="tag"
      :aria-label="`FIG. ${pad2(l.i + 1)}: ${l.project.title}`"
      @mouseenter="hover = l.i"
      @mouseleave="hover = null"
      @focus="hover = l.i"
      @blur="hover = null"
    >
      <line :x1="l.ax" :y1="l.ay" :x2="l.ax" :y2="l.ly - 12" class="leader" />
      <circle :cx="l.ax" :cy="l.ay" r="2.5" class="pin" />
      <text :x="l.tx" :y="l.ly - 4" :text-anchor="l.anchor" class="tag-fig">FIG. {{ pad2(l.i + 1) }}</text>
      <text :x="l.tx" :y="l.ly + 13" :text-anchor="l.anchor" class="tag-name">{{ l.project.title.length > 22 ? l.project.title.slice(0, 21) + '…' : l.project.title }}</text>
    </NuxtLink>
  </svg>
</template>

<style scoped>
.world { width: 100%; height: auto; overflow: visible; }
.floor { fill: color-mix(in srgb, var(--c-card) 40%, transparent); stroke: var(--c-line); stroke-width: 1; }
.grid { stroke: var(--c-line); stroke-width: 1; stroke-dasharray: 2 4; }

.cube polygon { stroke: var(--c-iso-edge); stroke-width: 1; stroke-linejoin: round; transition: opacity var(--d-base) var(--ease); }
.f-top { fill: var(--c-iso-top); }
.f-left { fill: var(--c-iso-left); }
.f-right { fill: var(--c-iso-right); }
.is-accent .f-top { fill: var(--c-accent); }
.is-accent .f-left { fill: var(--c-accent-left); }
.is-accent .f-right { fill: var(--c-accent-right); }
.is-scenery polygon { stroke-dasharray: 3 3; fill: transparent; }
.is-dim polygon { opacity: 0.35; }

.cube {
  animation: drop var(--d-slow) var(--ease) both;
  animation-delay: calc(var(--i) * 18ms);
}
@keyframes drop {
  from { opacity: 0; transform: translateY(-14px); }
}

.tag { cursor: pointer; outline: none; }
.leader { fill: none; stroke: var(--c-muted); stroke-width: 1; }
.pin { fill: var(--c-bg); stroke: var(--c-accent); stroke-width: 1.5; }
.tag-fig { font-family: var(--f-mono); font-size: 11px; letter-spacing: 0.08em; fill: var(--c-accent); }
.tag-name { font-family: var(--f-sans); font-size: 14px; font-weight: 500; fill: var(--c-text); }
.tag:hover .tag-name, .tag:focus-visible .tag-name { fill: var(--c-accent); text-decoration: underline; }
.tag:focus-visible .leader { stroke: var(--c-accent); stroke-width: 2; }
</style>
