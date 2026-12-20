import type { Frame, MediaItem } from './types'

/** 'Huawei AI Ops Engineer' -> 'huawei-ai-ops-engineer' */
export const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

/** The slug an experience gets when it has none yet: organisation then role */
export const experienceSlugBase = (e: { organisation: string; role: string }) => slugify(`${e.organisation} ${e.role}`)

/**
 * Gives every experience without a slug one, the way the pages migration does: organisation-role,
 * with -2, -3… for a repeat at the same place, newest first. Rows that have a slug keep it.
 */
export function fillExperienceSlugs<T extends { id: number; slug?: string | null; organisation: string; role: string; start: string }>(list: T[]): (T & { slug: string })[] {
  const taken = new Set(list.map((e) => e.slug).filter(Boolean) as string[])
  const order = [...list].sort((a, b) => b.start.localeCompare(a.start) || a.id - b.id)
  const given = new Map<number, string>()
  for (const e of order) {
    if (e.slug) continue
    const base = experienceSlugBase(e)
    let slug = base
    for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`
    taken.add(slug)
    given.set(e.id, slug)
  }
  return list.map((e) => ({ ...e, slug: e.slug || given.get(e.id)! }))
}

export const isVideoSrc = (src: string) => /\.(mp4|webm)$/i.test(src)

/** A gallery item from a bare URL (no alt text, caption or size yet) */
export const mediaFromUrl = (src: string): MediaItem => ({ src, alt: '', caption: null, w: null, h: null, kind: isVideoSrc(src) ? 'video' : 'image' })

/**
 * The gallery of a row as read from the database. A database that hasn't run the pages
 * migration has only `images` (URLs), so those are turned into items. `images` is then
 * filled from the gallery, for the components that still read URLs only.
 */
export function withMedia<T extends { media?: MediaItem[] | null; images?: string[] | null }>(row: T): T & { media: MediaItem[]; images: string[] } {
  const media = Array.isArray(row.media) && row.media.length ? row.media : (row.images ?? []).map(mediaFromUrl)
  return { ...row, media, images: media.map((m) => m.src) }
}

/** Width over height; 4:3 when the size isn't known yet */
export const ratioOf = (m: Pick<MediaItem, 'w' | 'h'>) => (m.w && m.h ? m.w / m.h : 4 / 3)

/** A row's summed width-to-height ratio to aim for: about 3 makes rows ~220px tall in the text column */
export const ROW_TARGET = 3
/** The tallest a row may get, in rem: rows of tall pictures shrink to this instead of filling the width */
export const ROW_MAX_H = 22

/**
 * Split items into justified rows by shape: each row closes when one more item would take its summed
 * ratio further from ROW_TARGET than stopping. So a wide screenshot gets a row of its own, while
 * portraits pair up; at most four a row.
 */
export function chunkRows<T>(items: T[], ratio: (t: T) => number, target = ROW_TARGET, max = 4): T[][] {
  const rows: T[][] = []
  let row: T[] = []
  let sum = 0
  for (const it of items) {
    const r = ratio(it)
    if (row.length && (row.length >= max || Math.abs(sum + r - target) > Math.abs(sum - target))) {
      rows.push(row)
      row = []
      sum = 0
    }
    row.push(it)
    sum += r
  }
  if (row.length) rows.push(row)
  return rows
}

/** Keeps a row no taller than ROW_MAX_H: its width can't pass summed ratio × that height */
export const rowMaxWidth = (sum: number) => `calc(${sum.toFixed(4)} * ${ROW_MAX_H}rem)`

/* ---- Frames: how one picture sits in its slot (the CSS is .fr in app/assets/css/page.css) ---- */

export const FRAMES: [Frame, string][] = [['auto', 'Auto'], ['window', 'Window'], ['mat', 'Mat'], ['bleed', 'Edge to edge']]

/**
 * The frame a picture gets in a slot of shape `cell` (width ÷ height), or at its own shape when `cell` is
 * null. Auto and window pad the picture onto a card instead of cropping it when the slot is over a third
 * off its shape; mat always pads; edge to edge always fills.
 */
export function frameOf(m: Pick<MediaItem, 'w' | 'h' | 'frame'>, cell?: number | null) {
  const f = m.frame ?? 'auto'
  // a screenshot (window) loses its edges: only crop it a little; a photo can lose a third
  const off = cell != null && Math.abs(Math.log(ratioOf(m) / cell)) > Math.log(f === 'window' ? 1.1 : 1.35)
  return {
    frame: f === 'auto' ? 'plain' : f,
    contain: f === 'mat' || (f !== 'bleed' && off),
  }
}
export const frameClass = (m: Pick<MediaItem, 'w' | 'h' | 'frame'>, cell?: number | null) => {
  const { frame, contain } = frameOf(m, cell)
  return `fr fr--${frame}${contain ? ' fr--contain' : ''}${cell != null ? ' fr--cell' : ''}`
}

/* ---- Bento: one lead picture and smaller tiles on a 12-column grid ---- */

/** A tile: its column and row spans, and its shape (one column ≈ 3.5rem, one row 5.5rem) */
export interface BentoCell { c: number; r: number; cell: number }
const shape = (c: number, r: number) => (c * 3.5) / (r * 5.5)
const tile = (c: number, r: number): BentoCell => ({ c, r, cell: shape(c, r) })
const across = (k: number, r: number) => Array.from({ length: k }, () => tile(12 / k, r))

/**
 * Whether a set suits a bento: tiles are cut to fixed shapes, which only works when the pictures are
 * roughly alike (the widest under 2.5 times the narrowest). Mixed sets, like wide screenshots with
 * tall phone shots, read better in justified rows.
 */
export const bentoFits = (items: Pick<MediaItem, 'w' | 'h'>[]) => {
  const r = items.map(ratioOf)
  return Math.max(...r) / Math.min(...r) < 2.5
}

/**
 * Lays out up to six tiles. A wide lead (over 1.6 : 1) takes the full width with up to four tiles under
 * it; any other lead takes two thirds, with two tiles beside it and up to three under. `more` counts
 * the items without a tile: the last tile shows "+more" and the lightbox has them all.
 */
export function bento(items: Pick<MediaItem, 'w' | 'h'>[]): { cells: BentoCell[]; more: number } {
  const n = items.length
  if (!n) return { cells: [], more: 0 }
  let cells: BentoCell[]
  if (n === 1) cells = [tile(12, 4)]
  else if (ratioOf(items[0]!) > 1.6) cells = [tile(12, 3), ...across(Math.min(n - 1, 4), 2)]
  else if (n === 2) cells = [tile(8, 4), tile(4, 4)]
  else cells = [tile(8, 4), tile(4, 2), tile(4, 2), ...(n > 3 ? across(Math.min(n - 3, 3), 2) : [])]
  return { cells, more: n - cells.length }
}
