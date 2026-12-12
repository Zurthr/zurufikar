/*
 * Draws Zur's pixel sprite and writes app/utils/zurSprite.ts.
 *
 * The sprite is built from simple shapes on a 40 x 40 grid. Each shape is a
 * region; lines are drawn where regions meet, like ink outlines.
 * Moving parts (eyes, mouth, ears, the "!" ticks) are separate layers so the
 * component can swap or nudge them.
 *
 * Run: npm run sprite   (add --preview to write PNG previews to the given folder)
 */
import { writeFileSync, mkdirSync } from 'node:fs'

const W = 48 // grid width: the head sits left, the raised arm takes the right
const CX = 20 // head centre line
const H = 48 // grid height: room for the body below the head
const PAL = {
  K: '#151a1e', // ink
  B: '#9a5a4e', // fur
  m: '#b27262', // muzzle
  S: '#6e3a33', // stripes
  D: '#552a26', // ear inner
  N: '#3d201d', // nose
  C: '#ead7be', // mane
  c: '#cdb291', // mane shade
  U: '#8fa9c7', // sweater
  u: '#6f89a8', // sweater shade
  W: '#e8ecef', // white
  T: '#e06a5c', // tongue
  M: '#3a1a1c', // inside the mouth
  I: '#7c8466', // iris
  P: '#e8898b', // pink flower
  O: '#ff6a2b', // orange flower (site accent)
  L: '#a8c8e6', // light blue
  G: '#7e9b5c', // leaf
}

// ---------- geometry ----------
const inPoly = (pts) => (x, y) => {
  let inside = false
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j]
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}
const inEllipse = (cx, cy, rx, ry) => (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1
const spiky = (cx, cy, rx, ry, spikes, inner, phase = 0) => {
  const pts = []
  for (let i = 0; i < spikes * 2; i++) {
    const a = (i / (spikes * 2)) * Math.PI * 2 + phase
    const k = i % 2 ? inner : 1
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k])
  }
  return inPoly(pts)
}
const band = (x0, y0, x1, y1, w) => {
  const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy)
  const nx = (-dy / len) * (w / 2), ny = (dx / len) * (w / 2)
  return inPoly([[x0 + nx, y0 + ny], [x1 + nx, y1 + ny], [x1 - nx, y1 - ny], [x0 - nx, y0 - ny]])
}
const mirror = (pts) => pts.map(([x, y]) => [2 * CX - x, y])

// ---------- layer building ----------
/** A layer: regions painted in order, then ink where regions meet. */
function layer(regions, { noLine = [], silhouette = true } = {}) {
  const id = Array.from({ length: H }, () => Array(W).fill(-1))
  regions.forEach((r, k) => {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (r.shape(x + 0.5, y + 0.5)) id[y][x] = k
  })
  const g = id.map((row) => row.map((k) => (k < 0 ? null : regions[k].key)))
  const quiet = (a, b) => noLine.some(([p, q]) => (regions[a]?.name === p && regions[b]?.name === q) || (regions[a]?.name === q && regions[b]?.name === p))
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = id[y][x]
    if (k < 0 || regions[k].line === false) continue
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const xx = x + dx, yy = y + dy
      const o = xx < 0 || yy < 0 || xx >= W || yy >= H ? -1 : id[yy][xx]
      // ink goes on the upper region's side of the border
      if (o < 0 ? silhouette : o < k && regions[o].line !== false && !quiet(k, o)) { g[y][x] = 'K'; break }
    }
  }
  return g
}
const blank = () => Array.from({ length: H }, () => Array(W).fill(null))
/** Paint loose pixels: list of [x, y, key]. */
function dots(g, list) { for (const [x, y, k] of list) g[y][x] = k; return g }
/** "x0-x1,y:K" style rows for small features. */
function px(spec) {
  const out = []
  for (const part of spec.trim().split(/\s+/)) {
    const [xs, rest] = part.split(',')
    const [ys, k] = rest.split(':')
    const [a, b = a] = xs.split('-').map(Number)
    for (let x = a; x <= b; x++) out.push([x, Number(ys), k])
  }
  return out
}

// ---------- the drawing ----------
// Bara build: broad square jaw, big muzzle, heavy brow, thick mane and neck,
// shoulders that fill the frame, thick crossed arms.
const superEllipse = (cx, cy, rx, ry, p = 2.6, jaw = 0) => (x, y) => {
  const t = (y - cy) / ry
  const r = rx + Math.max(0, t) * jaw // widen toward the jaw
  return Math.abs((x - cx) / r) ** p + Math.abs(t) ** p <= 1
}
const roundRect = (x0, y0, x1, y1, r) => (x, y) => {
  if (x < x0 || x > x1 || y < y0 || y > y1) return false
  const cx = Math.min(Math.max(x, x0 + r), x1 - r)
  const cy = Math.min(Math.max(y, y0 + r), y1 - r)
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r
}

const earL = [[6.2, 0.2], [3.6, 12], [13.2, 7.4]]
const earLin = [[6.8, 3.4], [5.7, 10.4], [10.8, 7.9]]
const ears = layer([
  { name: 'ear', key: 'B', shape: (x, y) => inPoly(earL)(x, y) || inPoly(mirror(earL))(x, y) },
  { name: 'inner', key: 'D', line: false, shape: (x, y) => inPoly(earLin)(x, y) || inPoly(mirror(earLin))(x, y) },
])

const beardTop = [[7.5, 19], [9, 23.5], [10.5, 20.5], [12.5, 24.5], [14.5, 22.5], [16.5, 25], [20, 24.2], [23.5, 25], [25.5, 22.5], [27.5, 24.5], [29.5, 20.5], [31, 23.5], [32.5, 19]]
const beardBottom = [[33, 26.5], [30.5, 29.5], [28, 27.5], [25.5, 30.5], [23, 28.5], [20, 31], [17, 28.5], [14.5, 30.5], [12, 27.5], [9.5, 29.5], [7, 26.5]]
const head = layer([
  { name: 'mane', key: 'C', shape: (x, y) => y < 26.5 && spiky(20, 15.5, 18.5, 13.2, 12, 0.8, 0.12)(x, y) },
  { name: 'face', key: 'B', shape: superEllipse(20, 15.6, 10.4, 9.2, 2.6, 2.2) },
  { name: 'muzzle', key: 'm', line: false, shape: superEllipse(20, 19.4, 6.4, 3.9, 2.4) },
  { name: 'beard', key: 'C', shape: inPoly([...beardTop, ...beardBottom]) },
  { name: 'lock', key: 'C', shape: inPoly([[14, 3], [24, 2.3], [22, 7.2], [19.6, 11], [18, 7.6], [15.6, 6.8]]) },
  { name: 'streak', key: 'L', line: false, shape: inPoly([[15.2, 3.3], [18.6, 3], [19.3, 9.6], [17.2, 6.3]]) },
], { noLine: [['beard', 'mane'], ['lock', 'mane']] })

// mane shading: the lower outer edge, just inside the ink
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  if (head[y][x] !== 'C') continue
  const nearInk = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => head[y + dy]?.[x + dx] === 'K')
  if (nearInk && y > 17) head[y][x] = 'c'
}
// flowers with a white dot each, a leaf, heavy brow and stripes, broad nose
dots(head, [
  ...px('25-27,6:P 25-27,7:P 26,5:P 26,8:P'), [26, 6, 'W'],
  ...px('28-30,8:O 28-30,9:O 29,7:O 29,10:O'), [29, 8, 'W'],
  ...px('30-32,11:L 31,10:L 31,12:L'), [31, 11, 'W'],
  ...px('32-33,13:G 33,14:G'),
  ...px('13-14,11:S 15-17,12:S 26-27,11:S 23-25,12:S 20,8:S 20,9:S 20,10:S 10-11,16:S 10,17:S 29-30,16:S 30,17:S'),
  ...px('18-22,16:N 19-21,17:N 20,18:K'),
])

// Forearm along an axis; t is 0 at the elbow, 1 at the wrist
const axisT = (x0, y0, x1, y1) => (x, y) => ((x - x0) * (x1 - x0) + (y - y0) * (y1 - y0)) / ((x1 - x0) ** 2 + (y1 - y0) ** 2)
const restAx = [1.5, 45.5, 27, 38.5]  // his right arm, resting across the belly
const raiseAx = [36, 43, 41.5, 22.5]  // his left arm, raised to point at the bubble
const cuff = (ax, w) => (x, y) => { const t = axisT(...ax)(x, y); return band(...ax, w)(x, y) && t > 0.8 && t < 0.9 }
const body = layer([
  { name: 'sweater', key: 'U', shape: roundRect(0.4, 23.5, 39.6, 56, 10) },
  { name: 'rest', key: 'U', shape: (x, y) => band(...restAx, 9.4)(x, y) && axisT(...restAx)(x, y) < 0.92 },
  { name: 'cuffR', key: 'W', shape: cuff(restAx, 9.4) },
  { name: 'pawR', key: 'B', shape: inEllipse(28.4, 38.2, 4.8, 4.2) },
], { noLine: [['cuffR', 'rest']] })
dots(body, px('26,40:K 26,41:K 29,40:K 29,41:K'))

// the raised arm sits in front of the head
const arm = layer([
  { name: 'sleeve', key: 'U', shape: (x, y) => band(...raiseAx, 9)(x, y) && axisT(...raiseAx)(x, y) < 0.95 },
  { name: 'cuffL', key: 'W', shape: cuff(raiseAx, 9) },
  { name: 'paw', key: 'B', shape: inEllipse(41.6, 20.3, 4.7, 4.2) },
  { name: 'finger', key: 'B', shape: roundRect(39.6, 10.6, 42.6, 18.5, 1.4) },
], { noLine: [['cuffL', 'sleeve'], ['finger', 'paw']] })
dots(arm, px('42,21:K 44,21:K 42,22:K 44,22:K 40,13:m'))

// ribbed cuffs
for (const g of [body, arm]) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (g[y][x] === 'W' && (x + y) % 3 === 0) g[y][x] = 'u'

// moving parts
const eyes = {
  closed: dots(blank(), px('15-17,14:K 23-25,14:K 14,13:K 26,13:K')),
  open: dots(blank(), px('15-17,13:K 15-16,14:I 15-16,15:I 23-25,13:K 24-25,14:I 24-25,15:I').concat([[16, 14, 'W'], [25, 14, 'W']])),
  wide: dots(blank(), px('15-17,12:K 15-16,13:I 15-16,14:I 15-16,15:I 23-25,12:K 24-25,13:I 24-25,14:I 24-25,15:I 14,10:K 15,10:K 25,10:K 26,10:K').concat([[16, 13, 'W'], [25, 13, 'W']])),
}
const smile = '14,19:K 15-25,20:K 26,19:K'
const mouth = {
  tongue: dots(blank(), px(`${smile} 16,21:W 24,21:W 19-21,21:T 19-21,22:T 18,22:K 22,22:K 19-21,23:K`)),
  closed: dots(blank(), px(`${smile} 16,21:W 24,21:W`)),
  mid: dots(blank(), px(`${smile} 16,21:W 17-18,21:M 19-21,21:T 22-23,21:M 24,21:W 16-24,22:K`)),
  open: dots(blank(), px(`${smile} 15,21:K 25,21:K 16,21:W 17,21:M 18-22,21:M 23,21:M 24,21:W 16,22:K 17,22:M 23,22:M 24,22:K 17,22:K 18,22:M 19-21,22:T 22,22:M 23,22:K 18-22,23:K`)),
}
// '!' ticks, up by the raised finger
const alert = dots(blank(), px('46,8:O 46,9:O 47,7:O 45,13:O 46,13:O 47,13:O 46,17:O 47,18:O'))

// ---------- output ----------
function paths(g) {
  const by = {}
  for (let y = 0; y < H; y++) {
    let x = 0
    while (x < W) {
      const k = g[y][x]
      if (!k) { x++; continue }
      let e = x
      while (e + 1 < W && g[y][e + 1] === k) e++
      by[k] = (by[k] || '') + `M${x} ${y}h${e - x + 1}v1h-${e - x + 1}z`
      x = e + 1
    }
  }
  return Object.entries(by).map(([k, d]) => [PAL[k], d])
}
const map = (o) => Object.fromEntries(Object.entries(o).map(([k, g]) => [k, paths(g)]))
const sprite = { w: W, h: H, body: paths(body), arm: paths(arm), ears: paths(ears), head: paths(head), eyes: map(eyes), mouth: map(mouth), alert: paths(alert) }

writeFileSync('app/utils/zurSprite.ts', `// Generated by scripts/sprite.mjs. Edit the script, not this file.
// Each part is a list of [colour, path] on a ${W} x ${H} grid.
export type SpritePart = [string, string][]
export const zurSprite = ${JSON.stringify(sprite)} as {
  w: number
  h: number
  body: SpritePart
  ears: SpritePart
  head: SpritePart
  eyes: Record<'closed' | 'open' | 'wide', SpritePart>
  mouth: Record<'tongue' | 'closed' | 'mid' | 'open', SpritePart>
  arm: SpritePart
  alert: SpritePart
}
`)
console.log('app/utils/zurSprite.ts written')

// optional previews: node scripts/sprite.mjs --preview <dir>
const at = process.argv.indexOf('--preview')
if (at > 0) {
  const dir = process.argv[at + 1]
  mkdirSync(dir, { recursive: true })
  const { Resvg } = await import('@resvg/resvg-js')
  const part = (p) => p.map(([c, d]) => `<path fill="${c}" d="${d}"/>`).join('')
  const frames = {
    idle: [sprite.eyes.closed, sprite.mouth.tongue, null],
    talk: [sprite.eyes.open, sprite.mouth.open, null],
    alert: [sprite.eyes.wide, sprite.mouth.closed, sprite.alert],
  }
  let row = ''
  Object.values(frames).forEach(([e, m, a], i) => {
    row += `<g transform="translate(${i * 52 + 2} 2)">${part(sprite.body)}${part(sprite.ears)}${part(sprite.head)}${part(e)}${part(m)}${part(sprite.arm)}${a ? part(a) : ''}</g>`
  })
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 158 52" shape-rendering="crispEdges"><rect width="158" height="52" fill="#262f37"/>${row}</svg>`
  writeFileSync(`${dir}/sprite.png`, new Resvg(svg, { fitTo: { mode: 'width', value: 1580 } }).render().asPng())
  console.log(`${dir}/sprite.png written`)
}
