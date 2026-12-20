import { marked } from 'marked'
import { createCssVariablesTheme, createHighlighterCore, type HighlighterCore } from 'shiki/core'
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript'
import { CODE_LANGS, countWords, readingMinutes, renderDoc, type Rendered, type TocItem } from '~~/shared/pageDoc'
import { slugify } from '~~/shared/media'
import type { PageDoc } from '~~/shared/types'

/*
 * Page bodies as HTML for the public pages: the block editor's JSON when there is one,
 * else the older Markdown body. Code is highlighted with Shiki here, on the server, so
 * no highlighter loads in the browser. Its colours are CSS variables (--shiki-*), set in
 * page.css from the site's palette.
 */

const theme = createCssVariablesTheme({ name: 'zur', variablePrefix: '--shiki-', fontStyle: true })
const ALIASES: Record<string, string> = { ts: 'typescript', js: 'javascript', md: 'markdown', sh: 'bash', shell: 'bash', zsh: 'bash', yml: 'yaml', py: 'python' }

let highlighter: Promise<HighlighterCore> | null = null
function getHighlighter() {
  highlighter ??= createHighlighterCore({
    themes: [theme],
    langs: [
      import('@shikijs/langs/typescript'), import('@shikijs/langs/javascript'), import('@shikijs/langs/vue'),
      import('@shikijs/langs/html'), import('@shikijs/langs/css'), import('@shikijs/langs/json'),
      import('@shikijs/langs/python'), import('@shikijs/langs/sql'), import('@shikijs/langs/bash'),
      import('@shikijs/langs/yaml'), import('@shikijs/langs/markdown'), import('@shikijs/langs/go'),
      import('@shikijs/langs/rust'), import('@shikijs/langs/java'), import('@shikijs/langs/diff'),
    ],
    engine: createJavaScriptRegexEngine(),
  }).catch((err) => { highlighter = null; throw err })
  return highlighter
}

function highlightWith(hl: HighlighterCore | null) {
  return (code: string, lang: string) => {
    if (!hl) return null
    const id = ALIASES[lang] ?? lang
    if (!hl.getLoadedLanguages().includes(id)) return null
    try { return hl.codeToHtml(code, { lang: id, theme: 'zur' }) } catch { return null }
  }
}

const unescape = (s: string) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&')
const stripTags = (s: string) => s.replace(/<[^>]+>/g, ' ')

/** An older Markdown body: same heading ids, contents list and highlighting as a block body */
function renderMarkdown(md: string, hl: HighlighterCore | null): Rendered {
  let html = marked.parse(md, { async: false }) as string
  const toc: TocItem[] = []
  const ids = new Set<string>()
  html = html.replace(/<h([234])>([\s\S]*?)<\/h\1>/g, (_m, lvl: string, inner: string) => {
    const text = unescape(stripTags(inner)).trim()
    const base = slugify(text) || 'section'
    let id = base
    for (let n = 2; ids.has(id); n++) id = `${base}-${n}`
    ids.add(id)
    if (lvl !== '4' && text) toc.push({ id, text, level: Number(lvl) as 2 | 3 })
    return `<h${lvl} id="${id}">${inner}<a class="h-anchor" href="#${id}" aria-label="Link to this section">#</a></h${lvl}>`
  })
  const highlight = highlightWith(hl)
  html = html.replace(/<pre><code(?: class="language-([\w-]+)")?>([\s\S]*?)<\/code><\/pre>/g, (m, lang: string | undefined, code: string) => {
    const out = lang ? highlight(unescape(code).replace(/\n$/, ''), lang.toLowerCase()) : null
    const label = lang ? CODE_LANGS.find((l) => l.id === lang.toLowerCase())?.label ?? lang : ''
    return `<div class="pf-code"${label ? ` data-lang="${label}"` : ''}>${out ?? m}</div>`
  })
  const words = countWords(unescape(stripTags(html)))
  return { html, toc, words, minutes: readingMinutes(words) }
}

/* Rendered bodies are kept until the page changes (keyed by its content), at most 300 of them */
const cache = new Map<string, Rendered>()
function hash(s: string) {
  let h = 5381
  for (let i = 0; i < s.length; i++) h = (h * 33) ^ s.charCodeAt(i)
  return (h >>> 0).toString(36) + s.length.toString(36)
}

export async function renderBody(page: { body_json?: PageDoc | null; body?: string | null }): Promise<Rendered> {
  const hasDoc = !!page.body_json?.content?.length
  const source = hasDoc ? JSON.stringify(page.body_json) : (page.body ?? '')
  if (!source.trim()) return { html: '', toc: [], words: 0, minutes: 0 }
  const key = (hasDoc ? 'd' : 'm') + hash(source)
  const hit = cache.get(key)
  if (hit) return hit
  const hl = await getHighlighter().catch((err) => { console.warn('[render] highlighter unavailable', (err as Error).message); return null })
  const out = hasDoc ? renderDoc(page.body_json, { highlight: highlightWith(hl) }) : renderMarkdown(source, hl)
  if (cache.size >= 300) cache.delete(cache.keys().next().value!)
  cache.set(key, out)
  return out
}
