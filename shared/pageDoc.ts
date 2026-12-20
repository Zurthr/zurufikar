/*
 * Page bodies from the block editor (TipTap / ProseMirror JSON) turned into HTML.
 * Used on the server for the public pages and in the admin for the preview, so both
 * show the same thing. Only the node and mark types below are drawn; anything else is
 * skipped, and text is always escaped, so a body can't inject markup.
 */
import type { MediaItem, PageDoc } from './types'
import { bento, bentoFits, chunkRows, frameClass, frameOf, ratioOf, rowMaxWidth, slugify } from './media.ts'

export interface DocNode {
  type: string
  attrs?: Record<string, unknown>
  content?: DocNode[]
  text?: string
  marks?: { type: string; attrs?: Record<string, unknown> }[]
}

export interface TocItem { id: string; text: string; level: 2 | 3 }

export interface RenderOptions {
  /** Syntax highlighting for code blocks: the whole <pre> element, or null to fall back to plain */
  highlight?: (code: string, lang: string) => string | null
}

export interface Rendered {
  html: string
  toc: TocItem[]
  words: number
  minutes: number
}

/** Callout colours: the left rule and the icon's tint */
export const CALLOUT_TONES = ['note', 'tip', 'warn', 'quote'] as const
export type CalloutTone = typeof CALLOUT_TONES[number]

/** Languages offered for code blocks, and highlighted on the public pages */
export const CODE_LANGS: { id: string; label: string }[] = [
  { id: '', label: 'Plain text' },
  { id: 'ts', label: 'TypeScript' },
  { id: 'js', label: 'JavaScript' },
  { id: 'vue', label: 'Vue' },
  { id: 'html', label: 'HTML' },
  { id: 'css', label: 'CSS' },
  { id: 'json', label: 'JSON' },
  { id: 'python', label: 'Python' },
  { id: 'sql', label: 'SQL' },
  { id: 'bash', label: 'Shell' },
  { id: 'yaml', label: 'YAML' },
  { id: 'md', label: 'Markdown' },
  { id: 'go', label: 'Go' },
  { id: 'rust', label: 'Rust' },
  { id: 'java', label: 'Java' },
  { id: 'diff', label: 'Diff' },
]

export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const str = (v: unknown) => (typeof v === 'string' ? v : '')
const safeHref = (h: string) => (/^(https?:|mailto:|\/|#)/i.test(h.trim()) ? h.trim() : '')
const safeSrc = (s: string) => (/^(https?:|\/)/i.test(s.trim()) ? s.trim() : '')

/** A YouTube or Vimeo address as its embeddable player, or null */
export function embedUrl(src: string): string | null {
  const s = src.trim()
  const yt = s.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/)
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}`
  const vm = s.match(/vimeo\.com\/(?:video\/)?(\d+)/)
  if (vm) return `https://player.vimeo.com/video/${vm[1]}`
  return null
}

/** All the text in a node, for headings, search and word counts */
export function nodeText(n: DocNode | null | undefined): string {
  if (!n) return ''
  if (n.type === 'text') return n.text ?? ''
  if (n.type === 'hardBreak') return ' '
  const inner = (n.content ?? []).map(nodeText)
  const block = !['paragraph', 'heading'].includes(n.type) && n.content?.length
  return block ? inner.join(' ') : inner.join('')
}

/** The document's text: summary for the admin list, words for reading time */
export const docText = (doc: PageDoc | null | undefined) => nodeText(doc as DocNode).replace(/\s+/g, ' ').trim()

export const countWords = (text: string) => (text.match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) ?? []).length
/** About 230 words a minute, at least one */
export const readingMinutes = (words: number) => Math.max(1, Math.round(words / 230))

/** Is there anything in it? (An empty editor still holds one empty paragraph) */
export const docIsEmpty = (doc: PageDoc | null | undefined) =>
  !doc?.content?.length || (doc.content as DocNode[]).every((n) => n.type === 'paragraph' && !n.content?.length)

function marksOpen(marks: DocNode['marks'] = []): [string, string] {
  let open = ''
  let close = ''
  for (const m of marks) {
    let tag: [string, string] | null = null
    if (m.type === 'bold') tag = ['<strong>', '</strong>']
    else if (m.type === 'italic') tag = ['<em>', '</em>']
    else if (m.type === 'underline') tag = ['<u>', '</u>']
    else if (m.type === 'strike') tag = ['<s>', '</s>']
    else if (m.type === 'code') tag = ['<code>', '</code>']
    else if (m.type === 'highlight') tag = ['<mark>', '</mark>']
    else if (m.type === 'link') {
      const href = safeHref(str(m.attrs?.href))
      if (href) {
        const ext = /^https?:/i.test(href)
        tag = [`<a href="${esc(href)}"${ext ? ' rel="noopener" target="_blank"' : ''}>`, '</a>']
      }
    }
    if (tag) { open += tag[0]; close = tag[1] + close }
  }
  return [open, close]
}

/** One picture or clip in its frame: the same markup as MediaFrame.vue. cell: the slot's shape, or null for its own */
function frameHtml(m: MediaItem, cell: number | null = null, extraStyle = ''): string {
  const src = safeSrc(m.src)
  if (!src) return ''
  const size = m.w && m.h ? ` width="${m.w}" height="${m.h}"` : ''
  const media = m.kind === 'video'
    ? `<video src="${esc(src)}" muted loop playsinline controls preload="metadata"${size}></video>`
    : `<img src="${esc(src)}" alt="${esc(m.alt || m.caption || '')}" loading="lazy"${size}${m.caption ? ` title="${esc(m.caption)}"` : ''}>`
  const bar = frameOf(m, cell).frame === 'window' ? '<span class="fr-bar" aria-hidden="true"><i></i><i></i><i></i></span>' : ''
  const body = cell == null ? ` style="aspect-ratio:${ratioOf(m).toFixed(4)}"` : ''
  return `<span class="${frameClass(m, cell)}"${extraStyle ? ` style="${extraStyle}"` : ''}>${bar}<span class="fr-body"${body}>${media}</span></span>`
}

function galleryHtml(items: MediaItem[], layout: string): string {
  const cap = (m: MediaItem, cls = '') => (m.caption ? `<figcaption${cls ? ` class="${cls}"` : ''}>${esc(m.caption)}</figcaption>` : '')
  const fig = (m: MediaItem, style: string, cell: number | null = null) =>
    safeSrc(m.src) ? `<figure style="${style}">${frameHtml(m, cell)}${cap(m)}</figure>` : ''
  const list = items.filter((m) => safeSrc(m.src))
  if (!list.length) return ''
  const r = (m: MediaItem) => ratioOf(m).toFixed(4)
  if (layout === 'grid') return `<div class="pf-gallery pf-gallery--grid">${list.map((m) => fig(m, '', 4 / 3)).join('')}</div>`
  if (layout === 'masonry') return `<div class="pf-gallery pf-gallery--masonry">${list.map((m) => fig(m, '')).join('')}</div>`
  if (layout === 'carousel') return `<div class="pf-gallery pf-gallery--carousel">${list.map((m) => fig(m, `--r:${r(m)}`, ratioOf(m))).join('')}</div>`
  if (layout === 'scroll') {
    // the same markup as MediaGallery's scroll layout; ProseBody runs utils/scrollGallery.ts on it
    const n = String(list.length).padStart(2, '0')
    const tiles = list.map((m) => `<figure class="sj-item" style="--r:${r(m)}" data-r="${r(m)}" data-cap="${esc(m.caption ?? '')}">${frameHtml(m, ratioOf(m))}</figure>`).join('')
    return `<div class="pf-gallery pf-gallery--scroll sj" role="group" aria-label="Gallery"><div class="sj-pin"><div class="sj-track">${tiles}</div><div class="sj-bar"><span class="sj-count label">01 / ${n}</span><span class="sj-line" aria-hidden="true"><span class="sj-fill"></span></span><span class="sj-cap" aria-live="polite"></span><button type="button" class="gal-all label" data-gal-all>View all <span aria-hidden="true">⤢</span></button></div></div></div>`
  }
  if (layout === 'bento' || (layout === 'auto' && list.length > 2 && bentoFits(list))) {
    // a lead tile and smaller ones; items past six stay in the lightbox only (hidden), behind "+N"
    const { cells, more } = bento(list)
    const tiles = cells.map((t, k) => {
      const m = list[k]!
      const plus = k === cells.length - 1 && more ? `<span class="bento-more" aria-hidden="true">+${more}</span>` : ''
      return `<figure class="bento-cell" style="--c:${t.c};--r:${t.r}">${frameHtml(m, t.cell)}${plus}<span class="bento-no" aria-hidden="true">${String(k + 1).padStart(2, '0')}</span>${cap(m, 'bento-cap')}</figure>`
    }).join('')
    const rest = more ? `<div hidden>${list.slice(cells.length).map((m) => fig(m, '')).join('')}</div>` : ''
    const all = list.length > 1 ? `<button type="button" class="gal-all label" data-gal-all>View all · ${String(list.length).padStart(2, '0')} <span aria-hidden="true">⤢</span></button>` : ''
    return `<div class="pf-gallery pf-gallery--bento"><div class="bento">${tiles}</div>${rest}${all}</div>`
  }
  // rows: justified by shape, all the same height in a row, nothing cropped
  const rows = chunkRows(list, ratioOf)
  return `<div class="pf-gallery pf-gallery--rows">${rows.map((row) =>
    `<div class="pf-row" style="max-width:${rowMaxWidth(row.reduce((s, m) => s + ratioOf(m), 0))}">${row.map((m) => fig(m, `flex:${r(m)} 1 0%`)).join('')}</div>`).join('')}</div>`
}

/** Render a page body. Headings get ids (for the contents list and links to a section). */
export function renderDoc(doc: PageDoc | null | undefined, opts: RenderOptions = {}): Rendered {
  const toc: TocItem[] = []
  const ids = new Set<string>()
  const uniqueId = (text: string) => {
    const base = slugify(text) || 'section'
    let id = base
    for (let n = 2; ids.has(id); n++) id = `${base}-${n}`
    ids.add(id)
    return id
  }

  const kids = (n: DocNode): string => (n.content ?? []).map(node).join('')

  function inline(n: DocNode): string {
    if (n.type === 'text') {
      const [o, c] = marksOpen(n.marks)
      return o + esc(n.text ?? '') + c
    }
    if (n.type === 'hardBreak') return '<br>'
    return kids(n)
  }

  function node(n: DocNode): string {
    const a = n.attrs ?? {}
    switch (n.type) {
      case 'text':
      case 'hardBreak':
        return inline(n)
      case 'paragraph':
        return `<p>${(n.content ?? []).map(inline).join('')}</p>`
      case 'heading': {
        const level = Math.min(4, Math.max(2, Number(a.level) || 2))
        const text = nodeText(n).trim()
        const id = uniqueId(text)
        if (level <= 3 && text) toc.push({ id, text, level: level as 2 | 3 })
        return `<h${level} id="${id}">${(n.content ?? []).map(inline).join('')}<a class="h-anchor" href="#${id}" aria-label="Link to this section">#</a></h${level}>`
      }
      case 'bulletList':
        return `<ul>${kids(n)}</ul>`
      case 'orderedList': {
        const start = Number(a.start) || 1
        return `<ol${start !== 1 ? ` start="${start}"` : ''}>${kids(n)}</ol>`
      }
      case 'listItem':
        return `<li>${kids(n)}</li>`
      case 'taskList':
        return `<ul class="pf-tasks">${kids(n)}</ul>`
      case 'taskItem':
        return `<li${a.checked ? ' data-checked' : ''}><input type="checkbox" disabled${a.checked ? ' checked' : ''} aria-label="${a.checked ? 'Done' : 'To do'}"><div>${kids(n)}</div></li>`
      case 'blockquote':
        return `<blockquote>${kids(n)}</blockquote>`
      case 'horizontalRule':
        return '<hr>'
      case 'codeBlock': {
        const code = nodeText(n)
        const lang = str(a.language).toLowerCase()
        const hl = lang && opts.highlight ? opts.highlight(code, lang) : null
        const label = CODE_LANGS.find((l) => l.id === lang)?.label ?? lang
        return `<div class="pf-code"${label ? ` data-lang="${esc(label)}"` : ''}>${hl ?? `<pre><code>${esc(code)}</code></pre>`}</div>`
      }
      case 'image': {
        const src = safeSrc(str(a.src))
        if (!src) return ''
        const caption = str(a.caption) || str(a.title)
        const w = Number(a.w) || null
        const h = Number(a.h) || null
        const m: MediaItem = { src, alt: str(a.alt), caption: null, w, h, kind: 'image', frame: (str(a.frame) || null) as MediaItem['frame'] }
        // no wider than the picture really is (screenshots at 2x shown at half size would still fill the column)
        return `<figure class="pf-image">${frameHtml(m, null, w ? `max-width:min(100%, ${w}px)` : '')}${caption ? `<figcaption>${esc(caption)}</figcaption>` : ''}</figure>`
      }
      case 'gallery':
        return galleryHtml(Array.isArray(a.items) ? (a.items as MediaItem[]) : [], str(a.layout))
      case 'embed': {
        const url = embedUrl(str(a.src))
        if (!url) return ''
        const caption = str(a.caption)
        return `<figure class="pf-embed"><div class="pf-embed-frame"><iframe src="${esc(url)}" title="${esc(caption || 'Video')}" loading="lazy" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe></div>${caption ? `<figcaption>${esc(caption)}</figcaption>` : ''}</figure>`
      }
      case 'callout': {
        const tone = CALLOUT_TONES.includes(a.tone as CalloutTone) ? String(a.tone) : 'note'
        const icon = str(a.icon)
        return `<aside class="pf-callout" data-tone="${tone}">${icon ? `<span class="pf-callout-icon" aria-hidden="true">${esc(icon)}</span>` : ''}<div class="pf-callout-body">${kids(n)}</div></aside>`
      }
      case 'split': {
        // a picture beside text; side says where the picture goes. Stacks on phones, picture first.
        const src = safeSrc(str(a.src))
        const side = a.side === 'right' ? 'right' : 'left'
        const card = a.text === 'card' ? ' data-text="card"' : ''
        const m: MediaItem = { src: src ?? '', alt: str(a.alt), caption: null, w: Number(a.w) || null, h: Number(a.h) || null, kind: 'image', frame: (str(a.frame) || null) as MediaItem['frame'] }
        const caption = str(a.caption)
        const media = src ? `<figure class="pf-split-media">${frameHtml(m)}${caption ? `<figcaption>${esc(caption)}</figcaption>` : ''}</figure>` : ''
        const r = ratioOf(m)
        return `<div class="pf-split" data-side="${side}"${card}${r < 0.9 ? ' data-tall' : ''} style="--r:${r.toFixed(4)}">${media}<div class="pf-split-text">${kids(n)}</div></div>`
      }
      case 'toggle':
        return `<details class="pf-toggle"><summary>${esc(str(a.summary) || 'Details')}</summary><div class="pf-toggle-body">${kids(n)}</div></details>`
      default:
        return n.content ? kids(n) : ''
    }
  }

  const html = (doc?.content as DocNode[] | undefined ?? []).map(node).join('\n')
  const words = countWords(docText(doc))
  return { html, toc, words, minutes: readingMinutes(words) }
}
