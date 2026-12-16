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
const H = 32 // design height: head only
const TOP = 3 // headroom above the design so the hair can rise past the top (shapes use design y)
const HT = H + TOP // grid height
const PAL = {
  // colours taken from the running sprite (public/Assets/Sprites/zur-run.png)
  K: '#22181c', // ink
  B: '#d69c7e', // fur
  m: '#e6b598', // muzzle
  S: '#b07a60', // stripes
  D: '#c98a86', // ear inner
  N: '#5a3428', // nose
  C: '#e4c698', // mane
  c: '#ccaa7c', // mane shade
  h: '#f4e0bc', // mane highlight
  U: '#a4c8e8', // hoodie
  u: '#6488b8', // hoodie shade
  W: '#e8ecef', // white
  T: '#e06a5c', // tongue
  M: '#3a1a1c', // inside the mouth
  I: '#7c8466', // iris
  P: '#e8898b', // pink flower
  O: '#ff6a2b', // orange flower (site accent)
  L: '#90bce4', // light blue (the streak in his mane)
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
  const id = Array.from({ length: HT }, () => Array(W).fill(-1))
  regions.forEach((r, k) => {
    for (let y = 0; y < HT; y++) for (let x = 0; x < W; x++) if (r.shape(x + 0.5, y + 0.5 - TOP)) id[y][x] = k
  })
  const g = id.map((row) => row.map((k) => (k < 0 ? null : regions[k].key)))
  const quiet = (a, b) => noLine.some(([p, q]) => (regions[a]?.name === p && regions[b]?.name === q) || (regions[a]?.name === q && regions[b]?.name === p))
  for (let y = 0; y < HT; y++) for (let x = 0; x < W; x++) {
    const k = id[y][x]
    if (k < 0 || regions[k].line === false) continue
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const xx = x + dx, yy = y + dy
      const o = xx < 0 || yy < 0 || xx >= W || yy >= HT ? -1 : id[yy][xx]
      // ink goes on the upper region's side of the border
      if (o < 0 ? silhouette : o < k && regions[o].line !== false && !quiet(k, o)) { g[y][x] = 'K'; break }
    }
  }
  return g
}
const blank = () => Array.from({ length: HT }, () => Array(W).fill(null))
/** Paint loose pixels: list of [x, y, key]. */
function dots(g, list) { for (const [x, y, k] of list) g[y + TOP][x] = k; return g }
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

// Mane: a soft, full frame around the face (like the chibi mane reference): modest on top,
// most of the volume at the sides, in layered locks that flare out and fall downward to
// about jaw level. Sweep bends each tip down: negative on his left, positive on his right.
const MC = [20, 14]
const RX = 14.6, RY = 11.2
const clumps = [ // [root angle (deg, 0 = right, -90 = up), tip reach, width (deg), sweep (deg)]
  [-90, 1.12, 34, 0], [-118, 1.18, 34, -18], [-62, 1.18, 34, 18],
  [-146, 1.3, 38, -32], [-34, 1.3, 38, 32],
  [-172, 1.38, 40, -38], [-8, 1.38, 40, 38],
  [160, 1.4, 40, -36], [20, 1.4, 40, 36],
  [136, 1.3, 36, -28], [44, 1.3, 36, 28], // lowest locks, falling behind the cheeks
  // bedhead: a few tufts on top sticking up and swept back, longer than the rest
  [-126, 1.36, 34, 14], [-100, 1.44, 34, 10], [-74, 1.4, 34, -10], [-50, 1.32, 32, -14],
]
const pt = (a, r) => [MC[0] + Math.cos((a * Math.PI) / 180) * RX * r, MC[1] + Math.sin((a * Math.PI) / 180) * RY * r]
const clumpPolys = clumps.map(([a, reach, w, s]) =>
  [pt(a - w / 2, 0.55), pt(a - w * 0.5 + s * 0.3, 0.98), pt(a - w * 0.16 + s * 0.8, reach - 0.12),
    pt(a + s, reach), pt(a + w * 0.04 + s * 0.85, reach - 0.16), pt(a + w * 0.48 + s * 0.3, 0.96), pt(a + w / 2, 0.55)])
const inClump = clumpPolys.map((poly) => inPoly(poly))
// solid mass behind the locks, only over the top and upper sides of the head
const inMass = (x, y) => y < 26 && ((x - MC[0]) / (RX * 1.08)) ** 2 + ((y - MC[1]) / RY) ** 2 <= 1
// the ears poke up through the hair
const inEar = (x, y) => inPoly(earL)(x, y) || inPoly(mirror(earL))(x, y)
const mane = (x, y) => y < 27 && !(inEar(x, y) && y < 3.5) && (inMass(x, y) || inClump.some((f) => f(x, y)))
// cheek ruffs: three fur points on each side of the jaw, pointing out and down
// cheek fur: like a lion's (or a hrothgar's), the cheeks are the widest part of the face and
// their fur sweeps out and UP toward the ears; below them the jaw narrows to the chin
const ruffL = [[11, 12.6], [6.4, 11.2], [9, 14.4], [5.4, 15.2], [9.4, 17.4], [12.2, 19]]
const head = layer([
  { name: 'mane', key: 'C', shape: mane },
  { name: 'face', key: 'B', shape: (x, y) => superEllipse(20, 15.6, 10.4, 9.2, 2.4, -2.6)(x, y) || inPoly(ruffL)(x, y) || inPoly(mirror(ruffL))(x, y) },
  { name: 'muzzle', key: 'm', line: false, shape: superEllipse(20, 19.4, 6.4, 3.9, 2.4) },
  { name: 'lock', key: 'C', shape: inPoly([[13.5, 3.2], [24.5, 2.2], [22.4, 7.4], [19.8, 11.2], [18.2, 7.8], [15.2, 7.2]]) },
  // the blue streak runs from the forelock all the way up into the tallest tuft
  { name: 'streak', key: 'L', line: false, shape: (x, y) => inPoly([[14.2, -4], [18.6, -4], [18.8, 3.1], [19.4, 9.8], [17.2, 6.6], [15.4, 3.4]])(x, y)
    && (mane(x, y) || inPoly([[13.5, 3.2], [24.5, 2.2], [22.4, 7.4], [19.8, 11.2], [18.2, 7.8], [15.2, 7.2]])(x, y)) },
], { noLine: [['lock', 'mane']] })

// shade each lock: lit along its upper side, shaded along its lower side; the mass between
// locks sits in shade
for (let y = 0; y < HT; y++) for (let x = 0; x < W; x++) {
  if (head[y][x] !== 'C') continue
  const cx = x + 0.5, cy = y + 0.5 - TOP
  let k = -1
  inClump.forEach((f, i) => { if (f(cx, cy)) k = i })
  if (k < 0) { head[y][x] = 'c'; continue }
  const [a, , w, sw] = clumps[k]
  const ang = (Math.atan2((cy - MC[1]) / RY, (cx - MC[0]) / RX) * 180) / Math.PI
  let d = ((ang - a - sw * 0.4 + 540) % 360) - 180 // positive: clockwise of the lock's middle
  if (Math.cos((a * Math.PI) / 180) < 0) d = -d // so positive is the side facing down on both sides
  if (d > w * 0.12) head[y][x] = 'c'
  else if (d < -w * 0.08 && cy < 15) head[y][x] = 'h'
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
// a floating paw beside his head, pointing up and out toward the bubble (no arm: it hovers)
const A = [37.8, 22] // where the cuff starts
const dir = [0.6, -0.8] // pointing direction, up and to the right
const along = (k) => [A[0] + dir[0] * k, A[1] + dir[1] * k]
const hand = layer([
  { name: 'cuff', key: 'W', shape: band(...A, ...along(3), 7.6) },
  { name: 'paw', key: 'B', shape: inEllipse(...along(6), 4.7, 4.7) },
  { name: 'finger', key: 'B', shape: (x, y) => band(...along(8), ...along(14.2), 3.8)(x, y) || inEllipse(...along(14), 1.9, 1.9)(x, y) },
], { noLine: [['finger', 'paw']] })
dots(hand, px('41,18:K 42,19:K 44,17:K 45,18:K'))
for (let y = 0; y < HT; y++) for (let x = 0; x < W; x++) if (hand[y][x] === 'W' && (x + y) % 2 === 0) hand[y][x] = 'u' // ribbed cuff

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
const alert = dots(blank(), px('39,2:O 39,3:O 40,4:O 44,0:O 45,0:O 46,1:O'))

// ---------- output ----------
function paths(g) {
  const by = {}
  for (let y = 0; y < HT; y++) {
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
const sprite = { w: W, h: HT, hand: paths(hand), ears: paths(ears), head: paths(head), eyes: map(eyes), mouth: map(mouth), alert: paths(alert) }

writeFileSync('app/utils/zurSprite.ts', `// Generated by scripts/sprite.mjs. Edit the script, not this file.
// Each part is a list of [colour, path] on a ${W} x ${H} grid.
export type SpritePart = [string, string][]
export const zurSprite = ${JSON.stringify(sprite)} as {
  w: number
  h: number
  hand: SpritePart
  ears: SpritePart
  head: SpritePart
  eyes: Record<'closed' | 'open' | 'wide', SpritePart>
  mouth: Record<'tongue' | 'closed' | 'mid' | 'open', SpritePart>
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
    row += `<g transform="translate(${i * 52 + 2} 2)">${part(sprite.ears)}${part(sprite.head)}${part(e)}${part(m)}${part(sprite.hand)}${a ? part(a) : ''}</g>`
  })
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 158 39" shape-rendering="crispEdges"><rect width="158" height="39" fill="#262f37"/>${row}</svg>`
  writeFileSync(`${dir}/sprite.png`, new Resvg(svg, { fitTo: { mode: 'width', value: 1580 } }).render().asPng())
  console.log(`${dir}/sprite.png written`)
}
