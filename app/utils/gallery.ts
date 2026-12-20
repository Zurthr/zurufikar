import type { MediaItem } from '~~/shared/types'
import { bento, bentoFits, chunkRows, FRAMES, frameClass, frameOf, ratioOf, rowMaxWidth } from '~~/shared/media'

export { bento, bentoFits, chunkRows, FRAMES, frameClass, frameOf, ratioOf, rowMaxWidth }

/**
 * How a gallery lays its items out.
 * - full: each item at its own shape, full width (one item)
 * - rows: justified rows of up to three, every item in a row the same height, nothing cropped
 * - grid: even tiles, cropped to 4:3
 * - masonry: columns, nothing cropped
 * - carousel: one row that scrolls sideways, snapping to each item
 * - bento: one lead picture with smaller tiles beside and under it, a "+N" tile past six
 * - scroll: holds the screen while scrolling down moves the pictures sideways (a swipe row on phones);
 *   see utils/scrollGallery.ts
 * - strip: a row of small tiles (role photos on /experience)
 */
export type GalleryLayout = 'auto' | 'full' | 'rows' | 'bento' | 'scroll' | 'grid' | 'masonry' | 'carousel' | 'strip'

/** auto: one item full width; three or more alike in shape as a bento; anything else in justified rows */
export const resolveLayout = (layout: GalleryLayout | undefined, items: MediaItem[]): Exclude<GalleryLayout, 'auto'> =>
  !layout || layout === 'auto' ? (items.length === 1 ? 'full' : items.length > 2 && bentoFits(items) ? 'bento' : 'rows') : layout

/** The layouts an author can pick, in the admin and the editor */
export const LAYOUT_CHOICES: [GalleryLayout, string][] = [['auto', 'Auto'], ['bento', 'Bento'], ['scroll', 'Scroll'], ['rows', 'Rows'], ['grid', 'Grid'], ['masonry', 'Masonry'], ['carousel', 'Carousel']]

/** What a screen reader hears: the alt text, else the caption, else "<label>, image 2 of 5" */
export const mediaAlt = (m: MediaItem, i: number, n: number, label?: string) =>
  m.alt || m.caption || `${label ?? 'Image'}${n > 1 ? `, ${m.kind === 'video' ? 'clip' : 'image'} ${i + 1} of ${n}` : ''}`

/** srcset with the small copy, when there is one and the full size is known */
export const srcsetOf = (m: MediaItem) => (m.thumb && m.w && m.w > 640 ? `${m.thumb} 640w, ${m.src} ${m.w}w` : undefined)
