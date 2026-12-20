/*
 * The block editor's pieces: which blocks it has, how each is drawn while editing, and the
 * "/" and "@" menus. What it saves is TipTap JSON; shared/pageDoc.ts turns that into the
 * public HTML, so every node here has a matching case there.
 */
import { Extension, Node, mergeAttributes, type Editor, type NodeViewRenderer, type Range } from '@tiptap/core'
import { VueNodeViewRenderer } from '@tiptap/vue-3'
import StarterKit from '@tiptap/starter-kit'
import Image from '@tiptap/extension-image'
import CodeBlock from '@tiptap/extension-code-block'
import { TaskItem, TaskList } from '@tiptap/extension-list'
import { CharacterCount, Placeholder } from '@tiptap/extensions'
import Suggestion, { type SuggestionOptions, type SuggestionProps, type SuggestionKeyDownProps } from '@tiptap/suggestion'
import { PluginKey } from '@tiptap/pm/state'
import EditorImage from '~/components/editor/EditorImage.vue'
import EditorGallery from '~/components/editor/EditorGallery.vue'
import EditorEmbed from '~/components/editor/EditorEmbed.vue'
import EditorCallout from '~/components/editor/EditorCallout.vue'
import EditorToggle from '~/components/editor/EditorToggle.vue'
import EditorSplit from '~/components/editor/EditorSplit.vue'
import EditorCode from '~/components/editor/EditorCode.vue'

const json = (v: unknown) => JSON.stringify(v ?? null)
const parseJson = <T>(s: string | null, fallback: T): T => { try { return s ? JSON.parse(s) as T : fallback } catch { return fallback } }

/* ── Blocks ─────────────────────────────────────────────────────────────── */

/** A picture on its own line, with alt text and a caption */
export const Figure: Node = Image.extend({
  name: 'image',
  inline: false,
  group: 'block',
  draggable: true,
  addAttributes() {
    return {
      src: { default: '' },
      alt: { default: '' },
      caption: { default: '' },
      w: { default: null },
      h: { default: null },
      frame: { default: null }, // auto (null), window, mat or bleed: see shared/media.ts frameOf
    }
  },
  parseHTML() {
    return [
      {
        tag: 'figure.pf-image',
        getAttrs: (el) => {
          const img = (el as HTMLElement).querySelector('img')
          return img ? { src: img.getAttribute('src'), alt: img.getAttribute('alt') ?? '', caption: (el as HTMLElement).querySelector('figcaption')?.textContent ?? '', w: Number(img.getAttribute('width')) || null, h: Number(img.getAttribute('height')) || null } : false
        },
      },
      { tag: 'img[src]', getAttrs: (el) => ({ src: (el as HTMLElement).getAttribute('src'), alt: (el as HTMLElement).getAttribute('alt') ?? '', caption: (el as HTMLElement).getAttribute('title') ?? '' }) },
    ]
  },
  renderHTML({ HTMLAttributes: a }) {
    return ['figure', { class: 'pf-image' }, ['img', { src: a.src, alt: a.alt, width: a.w, height: a.h }], ['figcaption', {}, a.caption ?? '']]
  },
  addNodeView(): NodeViewRenderer { return VueNodeViewRenderer(EditorImage) },
})

/** Several pictures and clips laid out together (same items as a project gallery) */
export const Gallery: Node = Node.create({
  name: 'gallery',
  group: 'block',
  atom: true,
  draggable: true,
  addAttributes() {
    return {
      items: { default: [], parseHTML: (el) => parseJson(el.getAttribute('data-items'), []), renderHTML: (a) => ({ 'data-items': json(a.items) }) },
      layout: { default: 'auto', parseHTML: (el) => el.getAttribute('data-layout') ?? 'auto', renderHTML: (a) => ({ 'data-layout': a.layout }) },
    }
  },
  parseHTML() { return [{ tag: 'div[data-gallery]' }] },
  renderHTML({ HTMLAttributes }) { return ['div', mergeAttributes({ 'data-gallery': '' }, HTMLAttributes)] },
  addNodeView(): NodeViewRenderer { return VueNodeViewRenderer(EditorGallery) },
})

/** A YouTube or Vimeo video */
export const Embed: Node = Node.create({
  name: 'embed',
  group: 'block',
  atom: true,
  draggable: true,
  addAttributes() {
    return {
      src: { default: '', parseHTML: (el) => el.getAttribute('data-embed') ?? '', renderHTML: (a) => ({ 'data-embed': a.src }) },
      caption: { default: '', parseHTML: (el) => el.getAttribute('data-caption') ?? '', renderHTML: (a) => ({ 'data-caption': a.caption }) },
    }
  },
  parseHTML() { return [{ tag: 'figure[data-embed]' }] },
  renderHTML({ HTMLAttributes }) { return ['figure', HTMLAttributes] },
  addNodeView(): NodeViewRenderer { return VueNodeViewRenderer(EditorEmbed) },
})

/** A boxed note with an icon */
export const Callout: Node = Node.create({
  name: 'callout',
  group: 'block',
  content: 'block+',
  defining: true,
  addAttributes() {
    return {
      icon: { default: '💡', parseHTML: (el) => el.getAttribute('data-icon') ?? '💡', renderHTML: (a) => ({ 'data-icon': a.icon }) },
      tone: { default: 'note', parseHTML: (el) => el.getAttribute('data-callout') ?? 'note', renderHTML: (a) => ({ 'data-callout': a.tone }) },
    }
  },
  parseHTML() { return [{ tag: 'aside[data-callout]' }] },
  renderHTML({ HTMLAttributes }) { return ['aside', HTMLAttributes, 0] },
  addNodeView(): NodeViewRenderer { return VueNodeViewRenderer(EditorCallout) },
})

/** A line that opens to show more */
export const Toggle: Node = Node.create({
  name: 'toggle',
  group: 'block',
  content: 'block+',
  defining: true,
  addAttributes() {
    return { summary: { default: '', parseHTML: (el) => el.getAttribute('data-summary') ?? '', renderHTML: (a) => ({ 'data-summary': a.summary }) } }
  },
  parseHTML() { return [{ tag: 'details[data-summary]' }] },
  renderHTML({ HTMLAttributes }) { return ['details', HTMLAttributes, 0] },
  addNodeView(): NodeViewRenderer { return VueNodeViewRenderer(EditorToggle) },
})

/** A picture beside text: the text side holds any blocks; side is where the picture goes; text is 'plain' or 'card' */
export const Split: Node = Node.create({
  name: 'split',
  group: 'block',
  content: 'block+',
  defining: true,
  isolating: true,
  draggable: true,
  addAttributes() {
    const data = (name: string, fallback: unknown = null) => ({
      default: fallback,
      parseHTML: (el: HTMLElement) => el.getAttribute(`data-${name}`) ?? fallback,
      renderHTML: (a: Record<string, unknown>) => ({ [`data-${name}`]: a[name] }),
    })
    return { src: data('src', ''), alt: data('alt', ''), caption: data('caption', ''), w: data('w'), h: data('h'), frame: data('frame'), side: data('side', 'left'), text: data('text', 'plain') }
  },
  parseHTML() { return [{ tag: 'div[data-split]' }] },
  renderHTML({ HTMLAttributes }) { return ['div', { ...HTMLAttributes, 'data-split': '' }, 0] },
  addNodeView(): NodeViewRenderer { return VueNodeViewRenderer(EditorSplit) },
})

const Code: Node = CodeBlock.extend({
  addNodeView(): NodeViewRenderer { return VueNodeViewRenderer(EditorCode) },
})

/* ── Menus ("/" for blocks, "@" for links to pages) ─────────────────────── */

export interface MenuItem {
  id: string
  title: string
  hint?: string
  icon: string
  keywords?: string
  run: (editor: Editor, range: Range) => void
}

export interface MenuHandlers {
  open: (p: SuggestionProps<MenuItem>) => void
  update: (p: SuggestionProps<MenuItem>) => void
  key: (p: SuggestionKeyDownProps) => boolean
  close: () => void
}

/** A page another page can link to with "@" */
export interface PageLink { title: string; href: string; kind: string; icon?: string | null }

const block = (editor: Editor, range: Range) => editor.chain().focus().deleteRange(range)

export const SLASH_ITEMS: MenuItem[] = [
  { id: 'p', title: 'Text', hint: 'Plain paragraph', icon: '¶', keywords: 'paragraph plain', run: (e, r) => block(e, r).setParagraph().run() },
  { id: 'h2', title: 'Heading', hint: 'Section title, listed in the contents', icon: 'H2', keywords: 'h2 title section', run: (e, r) => block(e, r).setHeading({ level: 2 }).run() },
  { id: 'h3', title: 'Subheading', hint: 'Smaller section title', icon: 'H3', keywords: 'h3', run: (e, r) => block(e, r).setHeading({ level: 3 }).run() },
  { id: 'h4', title: 'Small heading', icon: 'H4', keywords: 'h4', run: (e, r) => block(e, r).setHeading({ level: 4 }).run() },
  { id: 'ul', title: 'Bulleted list', icon: '•', keywords: 'bullet unordered ul', run: (e, r) => block(e, r).toggleBulletList().run() },
  { id: 'ol', title: 'Numbered list', icon: '1.', keywords: 'ordered number ol', run: (e, r) => block(e, r).toggleOrderedList().run() },
  { id: 'todo', title: 'To-do list', icon: '☐', keywords: 'task check checkbox', run: (e, r) => block(e, r).toggleTaskList().run() },
  { id: 'quote', title: 'Quote', icon: '❝', keywords: 'blockquote', run: (e, r) => block(e, r).toggleBlockquote().run() },
  { id: 'callout', title: 'Callout', hint: 'A boxed note with an icon', icon: '💡', keywords: 'note tip warning box', run: (e, r) => block(e, r).wrapIn('callout').run() },
  { id: 'toggle', title: 'Toggle', hint: 'A line that opens to show more', icon: '▸', keywords: 'details collapse fold accordion', run: (e, r) => block(e, r).wrapIn('toggle').run() },
  { id: 'code', title: 'Code', hint: 'Highlighted on the page', icon: '</>', keywords: 'codeblock snippet pre', run: (e, r) => block(e, r).setCodeBlock().run() },
  { id: 'hr', title: 'Divider', icon: '—', keywords: 'hr rule line separator', run: (e, r) => block(e, r).setHorizontalRule().run() },
  { id: 'image', title: 'Image', hint: 'Upload or link a picture', icon: '▣', keywords: 'picture photo img upload', run: (e, r) => block(e, r).insertContent({ type: 'image', attrs: { src: '' } }).run() },
  { id: 'split', title: 'Image and text', hint: 'A picture beside a few paragraphs', icon: '◧', keywords: 'columns two side by side split media', run: (e, r) => block(e, r).insertContent({ type: 'split', attrs: { src: '' }, content: [{ type: 'paragraph' }] }).run() },
  { id: 'gallery', title: 'Gallery', hint: 'Several pictures together', icon: '▦', keywords: 'images photos grid album', run: (e, r) => block(e, r).insertContent({ type: 'gallery', attrs: { items: [] } }).run() },
  { id: 'video', title: 'Video', hint: 'YouTube or Vimeo', icon: '▶', keywords: 'embed youtube vimeo', run: (e, r) => block(e, r).insertContent({ type: 'embed', attrs: { src: '' } }).run() },
  { id: 'link', title: 'Link to a page', hint: 'A post, project or role', icon: '@', keywords: 'mention page reference', run: (e, r) => block(e, r).insertContent('@').run() },
]

/** Best matches first: title start, then word start, then anywhere (title or keywords) */
export function filterItems<T extends { title: string; keywords?: string }>(list: T[], query: string, max = 12): T[] {
  const q = query.trim().toLowerCase()
  if (!q) return list.slice(0, max)
  const score = (it: T) => {
    const t = it.title.toLowerCase()
    if (t.startsWith(q)) return 0
    if (t.split(/\s+/).some((w) => w.startsWith(q))) return 1
    if (t.includes(q)) return 2
    if ((it.keywords ?? '').toLowerCase().split(/\s+/).some((w) => w.startsWith(q))) return 3
    return 9
  }
  return list.map((it) => [score(it), it] as const).filter(([s]) => s < 9).sort((a, b) => a[0] - b[0]).map(([, it]) => it).slice(0, max)
}

function menu(name: string, char: string, items: SuggestionOptions<MenuItem>['items'], handlers: MenuHandlers, extra: Partial<SuggestionOptions<MenuItem>> = {}) {
  return Extension.create({
    name,
    addProseMirrorPlugins() {
      return [Suggestion<MenuItem>({
        editor: this.editor,
        pluginKey: new PluginKey(name),
        char,
        items,
        command: ({ editor, range, props }) => props.run(editor, range),
        render: () => ({
          onStart: handlers.open,
          onUpdate: handlers.update,
          onKeyDown: handlers.key,
          onExit: handlers.close,
        }),
        ...extra,
      })]
    },
  })
}

/* ── The whole kit ──────────────────────────────────────────────────────── */

export function pageExtensions(o: { slash: MenuHandlers; mention: MenuHandlers; pages: () => PageLink[] }) {
  return [
    StarterKit.configure({
      heading: { levels: [2, 3, 4] },
      codeBlock: false,
      link: { openOnClick: false, autolink: true, defaultProtocol: 'https' },
    }),
    Code,
    TaskList,
    TaskItem.configure({ nested: true }),
    Figure,
    Gallery,
    Embed,
    Callout,
    Toggle,
    Split,
    CharacterCount,
    Placeholder.configure({
      includeChildren: true,
      placeholder: ({ node, editor }) => {
        if (node.type.name === 'heading') return `Heading ${node.attrs.level}`
        if (editor.isEmpty) return 'Start writing, or press / for blocks'
        return "Type / for blocks, @ to link a page"
      },
    }),
    menu('slashMenu', '/', ({ query }) => filterItems(SLASH_ITEMS, query), o.slash, {
      // only at the start of a line or after a space, not inside a URL or a date
      allow: ({ state, range }) => {
        const $from = state.doc.resolve(range.from)
        if ($from.parent.type.name === 'codeBlock') return false
        const before = state.doc.textBetween(Math.max($from.start(), range.from - 1), range.from)
        return before === '' || before === ' '
      },
    }),
    menu('mentionMenu', '@', ({ query }) => filterItems(
      o.pages().map((p): MenuItem => ({
        id: p.href,
        title: p.title,
        hint: p.kind,
        icon: p.icon || (p.kind === 'Post' ? '✎' : p.kind === 'Project' ? '◆' : '◷'),
        run: (e, r) => e.chain().focus().deleteRange(r).insertContent([
          { type: 'text', text: p.title, marks: [{ type: 'link', attrs: { href: p.href } }] },
          { type: 'text', text: ' ' },
        ]).run(),
      })), query, 8), o.mention, { allowSpaces: true }),
  ]
}
