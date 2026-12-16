/*
 * Site colour palettes. 1.0 is the original; the rest are graphite variations.
 * Palettes added with [+] in /admin > Palette live in profile.palettes. The active one
 * is profile.theme (an id from either list), written onto :root by app.vue.
 */
export const BASE_KEYS = ['bg', 'zone', 'card', 'bgDeep', 'line', 'text', 'muted', 'accent', 'onAccent'] as const
export type BaseKey = (typeof BASE_KEYS)[number]
type ExtraKey = 'isoTop' | 'isoLeft' | 'isoRight' | 'isoEdge' | 'accentLeft' | 'accentRight'
export type PaletteColors = Record<BaseKey, string> & Partial<Record<ExtraKey, string>>

export interface Palette {
  id: string
  name: string
  colors: PaletteColors
}

export const BASE_LABELS: Record<BaseKey, string> = {
  bg: 'Page background',
  zone: 'Content zone',
  card: 'Cards',
  bgDeep: 'Footer and deep panels',
  line: 'Lines and borders',
  text: 'Text',
  muted: 'Secondary text',
  accent: 'Accent',
  onAccent: 'Text on accent',
}

export const PALETTES: Palette[] = [
  {
    id: '1.0',
    name: 'Graphite & Orange',
    colors: {
      bg: '#1e252b', zone: '#262f37', card: '#273038', bgDeep: '#171d22', line: '#3a4650',
      text: '#e8ecef', muted: '#9aa7b2', accent: '#ff6a2b', onAccent: '#151a1e',
      isoTop: '#34414b', isoLeft: '#273038', isoRight: '#1f272d', isoEdge: '#56646f',
      accentLeft: '#d4551f', accentRight: '#a8431a',
    },
  },
  {
    id: '1.1',
    name: 'Tangerine',
    colors: {
      bg: '#1d2226', zone: '#252b30', card: '#272d32', bgDeep: '#161a1d', line: '#3a434a',
      text: '#eef0f1', muted: '#a0a9b0', accent: '#ff8c42', onAccent: '#16191c',
    },
  },
  {
    id: '1.2',
    name: 'Ember',
    colors: {
      bg: '#1b2024', zone: '#232a2f', card: '#252b30', bgDeep: '#14181b', line: '#384148',
      text: '#e9ecee', muted: '#96a1aa', accent: '#f4552e', onAccent: '#14181b',
    },
  },
  {
    id: '1.3',
    name: 'Night Shift',
    colors: {
      bg: '#1a2027', zone: '#212831', card: '#242c35', bgDeep: '#13181d', line: '#36414d',
      text: '#f1f4f7', muted: '#9ba8b6', accent: '#3a9bff', onAccent: '#0c1117',
    },
  },
  {
    id: '1.4',
    name: 'Bone',
    colors: {
      bg: '#1f2326', zone: '#272c30', card: '#2a2f33', bgDeep: '#181b1e', line: '#3f464c',
      text: '#ece8df', muted: '#a4a49e', accent: '#f1eadb', onAccent: '#1a1d20',
    },
  },
]

const hex = (n: number) => Math.round(Math.max(0, Math.min(255, n))).toString(16).padStart(2, '0')
/** a mixed toward b by t (0..1) */
export function mix(a: string, b: string, t: number) {
  const p = (s: string, i: number) => parseInt(s.slice(1 + i * 2, 3 + i * 2), 16)
  return `#${[0, 1, 2].map((i) => hex(p(a, i) + (p(b, i) - p(a, i)) * t)).join('')}`
}

const isHex = (s: unknown): s is string => typeof s === 'string' && /^#[0-9a-f]{6}$/i.test(s)

/** Every palette: the built-in ones, then the ones added in the admin (bad colours fall back to 1.0's). */
export function allPalettes(extra?: unknown): Palette[] {
  const base = PALETTES[0]!.colors
  const own = (Array.isArray(extra) ? extra : []).flatMap((p): Palette[] => {
    if (!p || typeof p.id !== 'string' || PALETTES.some((b) => b.id === p.id)) return []
    const colors = {} as PaletteColors
    for (const k of BASE_KEYS) colors[k] = isHex(p.colors?.[k]) ? p.colors[k] : base[k]
    return [{ id: p.id, name: typeof p.name === 'string' && p.name.trim() ? p.name : p.id, colors }]
  })
  return [...PALETTES, ...own]
}

/** The palette to use: by id among all palettes; 1.0 otherwise. */
export function resolvePalette(theme?: string | null, extra?: unknown): PaletteColors {
  return (allPalettes(extra).find((p) => p.id === theme) ?? PALETTES[0]!).colors
}

/** The next free id: 1.5, 1.6, … */
export function nextPaletteId(list: Palette[]) {
  const minors = list.map((p) => Number(p.id.split('.')[1] ?? 0)).filter(Number.isFinite)
  return `1.${Math.max(...minors) + 1}`
}

/** CSS custom properties for a palette, filling in the derived shades. */
export function paletteVars(c: PaletteColors): Record<string, string> {
  return {
    '--c-bg': c.bg,
    '--c-zone': c.zone,
    '--c-card': c.card,
    '--c-bg-deep': c.bgDeep,
    '--c-line': c.line,
    '--c-text': c.text,
    '--c-muted': c.muted,
    '--c-accent': c.accent,
    '--c-on-accent': c.onAccent,
    '--c-iso-top': c.isoTop ?? mix(c.card, c.line, 0.5),
    '--c-iso-left': c.isoLeft ?? c.card,
    '--c-iso-right': c.isoRight ?? mix(c.bg, c.card, 0.2),
    '--c-iso-edge': c.isoEdge ?? mix(c.line, c.muted, 0.3),
    '--c-accent-left': c.accentLeft ?? mix(c.accent, '#000000', 0.17),
    '--c-accent-right': c.accentRight ?? mix(c.accent, '#000000', 0.34),
  }
}

export const paletteCss = (c: PaletteColors) =>
  Object.entries(paletteVars(c)).map(([k, v]) => `${k}:${v}`).join(';')
