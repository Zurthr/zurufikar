// Renders public/og.png (1200x630), the default social preview. Run: npm run og
import { Resvg } from '@resvg/resvg-js'
import { writeFileSync } from 'node:fs'
import { cellsPath, wordmarkCells } from '../shared/wordmark.ts'

const wm = wordmarkCells()
const WM = 4.6 // px per cell

const A = 26
const P = (x, y, z) => [600 + 330 + (x - y) * A, 250 + ((x + y) * A) / 2 - z * A]
const pts = (...p) => p.map(([x, y, z]) => P(x, y, z).join(',')).join(' ')
const cubes = []
const box = (xs, ys, zs, acc = () => false) => xs.forEach((x) => ys.forEach((y) => zs.forEach((z) => cubes.push({ x, y, z, a: acc(x, y, z) }))))
const r = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i)
box(r(1, 3), r(1, 2), r(0, 1)); box([2], r(1, 2), [2], (x, y) => y === 1)
;[2, 4, 3, 5].forEach((h, i) => box([6 + i], [1], r(0, h - 1), (_x, _y, z) => h === 5 && z === h - 1))
box([3, 5], [6], r(0, 2)); box(r(3, 5), [6], [3], (x) => x === 4)
cubes.sort((a, b) => a.x + a.y - (b.x + b.y) || a.z - b.z || a.x - b.x)
const cube = ({ x, y, z, a }) => `
  <polygon points="${pts([x, y + 1, z + 1], [x + 1, y + 1, z + 1], [x + 1, y + 1, z], [x, y + 1, z])}" fill="${a ? '#d4551f' : '#273038'}"/>
  <polygon points="${pts([x + 1, y, z + 1], [x + 1, y + 1, z + 1], [x + 1, y + 1, z], [x + 1, y, z])}" fill="${a ? '#a8431a' : '#1f272d'}"/>
  <polygon points="${pts([x, y, z + 1], [x + 1, y, z + 1], [x + 1, y + 1, z + 1], [x, y + 1, z + 1])}" fill="${a ? '#ff6a2b' : '#34414b'}"/>`

const grid = Array.from({ length: 13 }, (_, i) => `<line x1="${i * 100}" y1="0" x2="${i * 100}" y2="630" stroke="#3a4650" stroke-opacity=".35"/>`).join('')
  + Array.from({ length: 7 }, (_, i) => `<line x1="0" y1="${i * 100}" x2="1200" y2="${i * 100}" stroke="#3a4650" stroke-opacity=".35"/>`).join('')

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#1e252b"/>${grid}
  <polygon points="${pts([0, 0, 0], [11, 0, 0], [11, 9, 0], [0, 9, 0])}" fill="#273038" fill-opacity=".4" stroke="#3a4650"/>
  <g stroke="#56646f" stroke-width="1" stroke-linejoin="round">${cubes.map(cube).join('')}</g>
  <rect x="72" y="92" width="12" height="12" fill="#ff6a2b"/>
  <text x="98" y="104" font-family="Consolas, monospace" font-size="18" letter-spacing="2" fill="#9aa7b2">AI OPS AND DATA ENGINEER · JAKARTA</text>
  <text x="70" y="190" font-family="Segoe UI, Arial, sans-serif" font-weight="700" font-size="52" fill="#9aa7b2" letter-spacing="-1.5">Looking to</text>
  <text x="68" y="272" font-family="Segoe UI, Arial, sans-serif" font-weight="700" font-size="80" fill="#ff6a2b" letter-spacing="-2">optimize</text>
  <text x="68" y="354" font-family="Segoe UI, Arial, sans-serif" font-weight="700" font-size="80" fill="#e8ecef" letter-spacing="-2">complex solutions</text>
  <text x="70" y="420" font-family="Segoe UI, Arial, sans-serif" font-weight="700" font-size="52" letter-spacing="-1.5"><tspan fill="#9aa7b2">with </tspan><tspan fill="#e8ecef">simple work.</tspan></text>
  <g transform="translate(72 498) scale(${WM})" shape-rendering="crispEdges">
    <path d="${cellsPath(wm.word)}" fill="#e8ecef"/><path d="${cellsPath(wm.star)}" fill="#ff6a2b"/>
  </g>
  <text x="${72 + wm.width * WM + 24}" y="540" font-family="Consolas, monospace" font-size="20" fill="#9aa7b2">zurufikar.dev</text>
</svg>`

const png = new Resvg(svg, {
  font: { fontFiles: ['public/Fonts/mineglyph-faithful.otf'], loadSystemFonts: true, defaultFontFamily: 'Arial' },
}).render().asPng()
writeFileSync('public/og.png', png)
console.log('public/og.png', png.length, 'bytes')
