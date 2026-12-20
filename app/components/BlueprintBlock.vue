<script setup lang="ts">
/*
 * A blueprint of a grass block, drawn isometric on an 8x8 pixel grid. The
 * block's top-left corner (a half-size cube) hasn't loaded: it's a dashed
 * outline with a "?" in it, and the faces inside the gap show the dirt.
 */
const N = 8 // pixels per edge
const S = 22 // screen size of one pixel
const C = Math.cos(Math.PI / 6)
type V = [number, number, number]
// x runs to the right-back, y to the left-back... seen from the front corner: top (z=8), left (y=8), right (x=8)
const P = ([x, y, z]: V) => [(x - y) * C * S, (x + y) * 0.5 * S - z * S] as const
const pts = (vs: V[]) => vs.map((v) => P(v).map((n) => n.toFixed(1)).join(',')).join(' ')

interface Face { pts: string; cls: string }
interface Line { d: string; cls: string }
const faces: Face[] = []
const lines: Line[] = []

/** a face from corner o spanning u and v (in pixels), with grid lines every pixel */
function face(o: V, u: V, v: V, cls: string, grid = true) {
  const at = (a: number, b: number): V => [o[0] + u[0] * a + v[0] * b, o[1] + u[1] * a + v[1] * b, o[2] + u[2] * a + v[2] * b]
  const lu = Math.max(...u.map(Math.abs)), lv = Math.max(...v.map(Math.abs))
  const un = u.map((n) => n / lu) as V, vn = v.map((n) => n / lv) as V
  const at2 = (a: number, b: number): V => [o[0] + un[0] * a + vn[0] * b, o[1] + un[1] * a + vn[1] * b, o[2] + un[2] * a + vn[2] * b]
  faces.push({ pts: pts([at(0, 0), at(1, 0), at(1, 1), at(0, 1)]), cls })
  if (!grid) return
  let d = ''
  for (let a = 1; a < lu; a++) { const [p, q] = [P(at2(a, 0)), P(at2(a, lv))]; d += `M${p[0].toFixed(1)} ${p[1].toFixed(1)}L${q[0].toFixed(1)} ${q[1].toFixed(1)}` }
  for (let b = 1; b < lv; b++) { const [p, q] = [P(at2(0, b)), P(at2(lu, b))]; d += `M${p[0].toFixed(1)} ${p[1].toFixed(1)}L${q[0].toFixed(1)} ${q[1].toFixed(1)}` }
  lines.push({ d, cls: 'grid' })
}

const H = N / 2 // the missing corner: x 0..4, y 4..8, z 4..8

// top face (z = 8), minus the missing quarter at x<4, y>4: an L of three quarters
face([H, 0, N], [H, 0, 0], [0, N, 0], 'grass-top') // x 4..8
face([0, 0, N], [H, 0, 0], [0, H, 0], 'grass-top') // x 0..4, y 0..4
// right face (x = 8): full
face([N, 0, N], [0, N, 0], [0, 0, -N], 'dirt-r')
// left face (y = 8): the right half full height, the left half only below the gap
face([H, N, N], [H, 0, 0], [0, 0, -N], 'dirt-l')
face([0, N, H], [H, 0, 0], [0, 0, -H], 'dirt-l')
// inside the gap: the floor (z = 4) and the back wall (y = 4) of what's loaded
face([0, H, H], [H, 0, 0], [0, H, 0], 'dirt-top')
face([0, H, N], [H, 0, 0], [0, 0, -H], 'dirt-l')

// grass hanging over the sides: the top two rows, with a ragged pixel edge
const RAG = [2, 3, 2, 2, 3, 2, 3, 2]
function grassSide(axis: 'x' | 'y', from: number, to: number, zTop: number) {
  for (let i = from; i < to; i++) {
    const h = RAG[i]!
    if (axis === 'x') faces.push({ pts: pts([[N, i, zTop], [N, i + 1, zTop], [N, i + 1, zTop - h], [N, i, zTop - h]]), cls: 'grass-r' })
    else faces.push({ pts: pts([[i, N, zTop], [i + 1, N, zTop], [i + 1, N, zTop - h], [i, N, zTop - h]]), cls: 'grass-l' })
  }
}
grassSide('x', 0, N, N)
grassSide('y', H, N, N)
// and over the back wall of the gap (its top edge is the top surface)
for (let i = 0; i < H; i++) faces.push({ pts: pts([[i, H, N], [i + 1, H, N], [i + 1, H, N - RAG[i]!], [i, H, N - RAG[i]!]]), cls: 'grass-l' })

// outline of the loaded block
const edge = (a: V, b: V) => { const [p, q] = [P(a), P(b)]; return `M${p[0].toFixed(1)} ${p[1].toFixed(1)}L${q[0].toFixed(1)} ${q[1].toFixed(1)}` }
lines.push({ cls: 'edge', d: [
  edge([N, 0, N], [N, N, N]), edge([N, N, N], [H, N, N]), edge([H, N, N], [H, H, N]), edge([H, H, N], [0, H, N]), edge([0, H, N], [0, 0, N]), edge([0, 0, N], [N, 0, N]),
  edge([N, 0, N], [N, 0, 0]), edge([N, N, N], [N, N, 0]), edge([N, 0, 0], [N, N, 0]), edge([N, N, 0], [0, N, 0]), edge([0, N, 0], [0, N, H]),
  edge([H, N, N], [H, N, H]), edge([H, N, H], [0, N, H]), edge([0, H, H], [0, N, H]), edge([0, H, N], [0, H, H]), edge([0, H, H], [H, H, H]), edge([H, H, H], [H, N, H]), edge([H, H, H], [H, H, N]),
].join('') })
// the corner that hasn't loaded: a dashed cube
lines.push({ cls: 'ghost', d: [
  edge([0, H, N], [0, N, N]), edge([0, N, N], [H, N, N]), edge([0, N, N], [0, N, H]),
].join('') })

// the "?" floats in the middle of the gap
const [qx, qy] = P([0.6, N - 0.6, N - 0.2])
// dimension line along the right edge, blueprint style
const [d0, d1] = [P([N + 1.4, 0, 0]), P([N + 1.4, N, 0])]

const all = [...faces.map(f => f.pts.split(' ')).flat()].map((p) => p.split(',').map(Number))
const xs = all.map((p) => p[0]!), ys = all.map((p) => p[1]!)
const pad = 40
const vb = `${Math.min(...xs) - pad} ${Math.min(...ys) - pad} ${Math.max(...xs) - Math.min(...xs) + pad * 2} ${Math.max(...ys) - Math.min(...ys) + pad * 2}`
</script>

<template>
  <svg class="bp" :viewBox="vb" role="img" aria-label="A blueprint of a grass block with its top-left corner missing">
    <polygon v-for="(f, i) in faces" :key="i" :points="f.pts" :class="f.cls" />
    <path v-for="(l, i) in lines" :key="`l${i}`" :d="l.d" :class="l.cls" />
    <text :x="qx" :y="qy" class="q" text-anchor="middle" dominant-baseline="middle">?</text>
    <path :d="`M${d0[0]} ${d0[1]}L${d1[0]} ${d1[1]}`" class="dim" />
    <text :x="(d0[0] + d1[0]) / 2 + 14" :y="(d0[1] + d1[1]) / 2 + 14" class="dim-t">16 px</text>
  </svg>
</template>

<style scoped>
.bp { --ink: var(--c-muted); width: 100%; max-width: 26rem; height: auto; overflow: visible; }
.grass-top { fill: color-mix(in srgb, #8fae6a 34%, var(--c-bg-deep)); }
.grass-l { fill: color-mix(in srgb, #8fae6a 28%, var(--c-bg-deep)); }
.grass-r { fill: color-mix(in srgb, #8fae6a 20%, var(--c-bg-deep)); }
.dirt-l { fill: color-mix(in srgb, #9a7656 12%, var(--c-bg-deep)); }
.dirt-r { fill: color-mix(in srgb, #9a7656 7%, var(--c-bg-deep)); }
.dirt-top { fill: color-mix(in srgb, #9a7656 18%, var(--c-bg-deep)); }
.grid { fill: none; stroke: color-mix(in srgb, var(--ink) 22%, transparent); stroke-width: 1; }
.edge { fill: none; stroke: var(--c-muted); stroke-width: 2.5; stroke-linejoin: round; }
.ghost { fill: none; stroke: var(--c-accent); stroke-width: 2; stroke-dasharray: 6 6; animation: march 1s steps(4) infinite; }
@keyframes march { to { stroke-dashoffset: -12; } }
.q { font-family: var(--f-display); font-size: 84px; fill: var(--c-accent); stroke: var(--c-bg); stroke-width: 6px; paint-order: stroke; animation: bob 1.6s steps(2) infinite; }
@keyframes bob { 50% { transform: translateY(-4px); } }
.dim { stroke: color-mix(in srgb, var(--ink) 60%, transparent); stroke-width: 1; stroke-dasharray: 2 3; }
.dim-t { font-family: var(--f-mono); font-size: 11px; letter-spacing: 0.1em; fill: var(--c-muted); }
@media (prefers-reduced-motion: reduce) { .ghost, .q { animation: none; } }
</style>
