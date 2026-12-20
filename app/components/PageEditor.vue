<script setup lang="ts">
/*
 * The block editor for page bodies (posts, projects, roles). Type "/" for blocks and "@" to link
 * another page; select text for formatting; drag the ⋮⋮ grip to move a block, or + to add one.
 * Pictures pasted or dropped in are uploaded straight away. Saves TipTap JSON (v-model).
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { EditorContent, useEditor } from '@tiptap/vue-3'
import type { Content } from '@tiptap/core'
import { BubbleMenu } from '@tiptap/vue-3/menus'
import DragHandle from '@tiptap/extension-drag-handle-vue-3'
import type { Node as PMNode } from '@tiptap/pm/model'
import type { SuggestionKeyDownProps, SuggestionProps } from '@tiptap/suggestion'
import type { PageDoc } from '~~/shared/types'
import { docIsEmpty } from '~~/shared/pageDoc'
import { pageExtensions, type MenuHandlers, type MenuItem, type PageLink } from '~/utils/editorKit'

const props = defineProps<{
  modelValue: PageDoc | null
  legacyHtml?: string // an older Markdown body, already turned into HTML, to start from
  sb: SupabaseClient
  folder: string
  pages?: PageLink[]
}>()
const emit = defineEmits<{ 'update:modelValue': [doc: PageDoc]; words: [n: number] }>()

const { supabaseUrl, supabaseAnonKey } = useRuntimeConfig().public
const target = { sb: props.sb, url: supabaseUrl, key: supabaseAnonKey }
const upload = (file: File, onProgress?: (p: number) => void) => uploadMedia(target, props.folder, file, onProgress ?? (() => {}), { thumb: false })
provide(PAGE_EDITOR, { sb: props.sb, folder: props.folder, upload })

/* ── "/" and "@" menus: one list drawn here, fed by either suggestion plugin ── */
const menu = reactive({ open: false, kind: '' as 'slash' | 'mention' | '', items: [] as MenuItem[], index: 0, x: 0, y: 0, run: null as null | ((it: MenuItem) => void) })
const menuEl = ref<HTMLElement | null>(null)
function place(p: SuggestionProps<MenuItem>) {
  const r = p.clientRect?.()
  if (!r) return
  const below = r.bottom + 6
  const room = window.innerHeight - below
  menu.x = Math.min(r.left, window.innerWidth - 300)
  menu.y = room < 280 ? Math.max(8, r.top - 6 - Math.min(320, menu.items.length * 44 + 16)) : below
}
const handlers = (kind: 'slash' | 'mention'): MenuHandlers => ({
  open: (p) => { Object.assign(menu, { open: true, kind, items: p.items, index: 0, run: p.command }); place(p) },
  update: (p) => { menu.items = p.items; menu.index = Math.min(menu.index, Math.max(0, p.items.length - 1)); menu.run = p.command; place(p) },
  key: ({ event }: SuggestionKeyDownProps) => {
    if (!menu.open) return false
    if (event.key === 'ArrowDown') { menu.index = (menu.index + 1) % Math.max(1, menu.items.length); scrollPick(); return true }
    if (event.key === 'ArrowUp') { menu.index = (menu.index - 1 + menu.items.length) % Math.max(1, menu.items.length); scrollPick(); return true }
    if (event.key === 'Enter' || event.key === 'Tab') { const it = menu.items[menu.index]; if (it) { menu.run?.(it); return true } return false }
    if (event.key === 'Escape') { menu.open = false; return true }
    return false
  },
  close: () => { menu.open = false },
})
function scrollPick() { nextTick(() => menuEl.value?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' })) }

/* ── Pictures pasted or dropped in ── */
const uploads = ref(0)
const uploadPct = ref(0)
const uploadError = ref('')
async function insertFiles(files: File[], at?: number) {
  const pics = files.filter((f) => f.type.startsWith('image/'))
  if (!pics.length) return false
  uploadError.value = ''
  for (const f of pics) {
    uploads.value++
    try {
      const m = await upload(f, (p) => { uploadPct.value = p })
      const node = { type: 'image', attrs: { src: m.src, w: m.w, h: m.h, alt: '', caption: '' } }
      const ed = editor.value!
      if (at !== undefined) ed.chain().insertContentAt(at, node).run()
      else ed.chain().focus().insertContent(node).run()
    } catch (err) {
      uploadError.value = (err as Error).message
    } finally { uploads.value-- }
  }
  return true
}

const editor = useEditor({
  content: (!docIsEmpty(props.modelValue) ? props.modelValue : (props.legacyHtml || '')) as Content,
  extensions: pageExtensions({ slash: handlers('slash'), mention: handlers('mention'), pages: () => props.pages ?? [] }),
  editorProps: {
    attributes: { class: 'prose page-prose', 'aria-label': 'Page body', spellcheck: 'true' },
    handlePaste: (_view, event) => {
      const files = [...(event.clipboardData?.files ?? [])]
      if (!files.some((f) => f.type.startsWith('image/'))) return false
      insertFiles(files)
      return true
    },
    handleDrop: (view, event, _slice, moved) => {
      if (moved) return false
      const files = [...(event.dataTransfer?.files ?? [])]
      if (!files.some((f) => f.type.startsWith('image/'))) return false
      event.preventDefault()
      const at = view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos
      insertFiles(files, at)
      return true
    },
  },
  onCreate: ({ editor: ed }) => emit('words', ed.storage.characterCount.words()),
  onUpdate: ({ editor: ed }) => {
    emit('update:modelValue', ed.getJSON() as PageDoc)
    emit('words', ed.storage.characterCount.words())
  },
})
onBeforeUnmount(() => editor.value?.destroy())

/* ── Formatting bubble (on a text selection) ── */
const linkOpen = ref(false)
const linkHref = ref('')
const linkInput = ref<HTMLInputElement | null>(null)
function openLink() {
  linkHref.value = editor.value?.getAttributes('link').href ?? ''
  linkOpen.value = true
  nextTick(() => linkInput.value?.focus())
}
function applyLink() {
  const href = linkHref.value.trim()
  const chain = editor.value!.chain().focus().extendMarkRange('link')
  if (href) chain.setLink({ href }).run()
  else chain.unsetLink().run()
  linkOpen.value = false
}
const showBubble = ({ state, from, to }: { state: { selection: unknown }; from: number; to: number }) =>
  from !== to && !(state.selection as { node?: unknown }).node && !editor.value?.isActive('codeBlock')
const marks = [
  { id: 'bold', label: 'B', title: 'Bold (Ctrl+B)', run: () => editor.value!.chain().focus().toggleBold().run() },
  { id: 'italic', label: 'I', title: 'Italic (Ctrl+I)', run: () => editor.value!.chain().focus().toggleItalic().run() },
  { id: 'underline', label: 'U', title: 'Underline (Ctrl+U)', run: () => editor.value!.chain().focus().toggleUnderline().run() },
  { id: 'strike', label: 'S', title: 'Strikethrough', run: () => editor.value!.chain().focus().toggleStrike().run() },
  { id: 'code', label: '</>', title: 'Inline code (Ctrl+E)', run: () => editor.value!.chain().focus().toggleCode().run() },
]
const turnInto = computed(() => {
  const e = editor.value
  if (!e) return 'p'
  for (const l of [2, 3, 4]) if (e.isActive('heading', { level: l })) return `h${l}`
  if (e.isActive('bulletList')) return 'ul'
  if (e.isActive('orderedList')) return 'ol'
  if (e.isActive('taskList')) return 'todo'
  if (e.isActive('blockquote')) return 'quote'
  return 'p'
})
function turn(v: string) {
  const c = editor.value!.chain().focus()
  if (v === 'p') c.setParagraph().run()
  else if (v.startsWith('h')) c.setHeading({ level: Number(v[1]) as 2 | 3 | 4 }).run()
  else if (v === 'ul') c.toggleBulletList().run()
  else if (v === 'ol') c.toggleOrderedList().run()
  else if (v === 'todo') c.toggleTaskList().run()
  else if (v === 'quote') c.toggleBlockquote().run()
}

/* ── Block grip: + adds a block below and opens the menu ── */
const hovered = ref<{ node: PMNode; pos: number } | null>(null)
function onNodeChange({ node, pos }: { node: PMNode | null; pos: number }) { hovered.value = node ? { node, pos } : null }
function addBelow() {
  const ed = editor.value
  const h = hovered.value
  if (!ed || !h) return
  if (h.node.type.name === 'paragraph' && !h.node.content.size) {
    ed.chain().focus(h.pos + 1).insertContent('/').run()
    return
  }
  const at = h.pos + h.node.nodeSize
  ed.chain().insertContentAt(at, { type: 'paragraph', content: [{ type: 'text', text: '/' }] }).focus(at + 2).run()
}

defineExpose({ focus: () => editor.value?.chain().focus('start').run() })
</script>

<template>
  <div class="page-editor">
    <template v-if="editor">
      <DragHandle :editor="editor" class="ed-grip" :on-node-change="onNodeChange">
        <button type="button" class="ed-grip-add" title="Add a block below" aria-label="Add a block below" @click="addBelow">+</button>
        <span class="ed-grip-drag" title="Drag to move" aria-hidden="true">⋮⋮</span>
      </DragHandle>

      <BubbleMenu :editor="editor" :should-show="showBubble" class="ed-bubble">
        <template v-if="!linkOpen">
          <select :value="turnInto" aria-label="Turn into" @change="turn(($event.target as HTMLSelectElement).value)">
            <option value="p">Text</option>
            <option value="h2">Heading</option>
            <option value="h3">Subheading</option>
            <option value="h4">Small heading</option>
            <option value="ul">Bulleted list</option>
            <option value="ol">Numbered list</option>
            <option value="todo">To-do list</option>
            <option value="quote">Quote</option>
          </select>
          <button v-for="m in marks" :key="m.id" type="button" :class="`ed-mark-${m.id}`" :title="m.title" :aria-pressed="editor.isActive(m.id)" @click="m.run">{{ m.label }}</button>
          <button type="button" title="Link (Ctrl+K)" :aria-pressed="editor.isActive('link')" @click="openLink">Link</button>
        </template>
        <form v-else class="ed-link" @submit.prevent="applyLink">
          <input ref="linkInput" v-model="linkHref" type="text" placeholder="https://… or /work/slug" aria-label="Link address" @keydown.esc.prevent="linkOpen = false">
          <button type="submit">{{ linkHref ? 'Apply' : 'Remove' }}</button>
        </form>
      </BubbleMenu>
    </template>

    <EditorContent :editor="editor" />

    <ul
      v-if="menu.open && menu.items.length"
      ref="menuEl"
      class="ed-menu"
      role="listbox"
      :aria-label="menu.kind === 'slash' ? 'Blocks' : 'Pages'"
      :style="{ left: `${menu.x}px`, top: `${menu.y}px` }"
    >
      <li v-if="menu.kind === 'slash'" class="ed-menu-head label" role="presentation">Blocks</li>
      <li v-else class="ed-menu-head label" role="presentation">Link to a page</li>
      <li
        v-for="(it, i) in menu.items"
        :key="it.id"
        role="option"
        :aria-selected="i === menu.index"
        @mousedown.prevent="menu.run?.(it)"
        @mousemove="menu.index = i"
      >
        <span class="ed-menu-icon" aria-hidden="true">{{ it.icon }}</span>
        <span class="ed-menu-text"><strong>{{ it.title }}</strong><small v-if="it.hint">{{ it.hint }}</small></span>
      </li>
    </ul>
    <p v-else-if="menu.open && menu.kind === 'mention'" class="ed-menu ed-menu-none label" :style="{ left: `${menu.x}px`, top: `${menu.y}px` }">No page by that name</p>

    <p v-if="uploads" class="ed-status label" role="status">Uploading {{ uploads }} picture{{ uploads > 1 ? 's' : '' }}… {{ Math.round(uploadPct * 100) }}%</p>
    <p v-if="uploadError" class="ed-error" role="alert">{{ uploadError }}</p>
  </div>
</template>

<style>
/* Not scoped: the blocks are drawn by their own components inside the editor */
.page-editor { position: relative; }
.page-editor .ProseMirror { min-height: 16rem; padding-bottom: var(--s-8); outline: none; font-size: var(--t-md); }
.page-editor .ProseMirror > * + * { margin-top: var(--s-3); }
.page-editor .ProseMirror p.is-empty::before,
.page-editor .ProseMirror :is(h2, h3, h4).is-empty::before {
  content: attr(data-placeholder);
  float: left;
  height: 0;
  color: var(--c-line);
  pointer-events: none;
}
.page-editor .ProseMirror .h-anchor { display: none; }
.page-editor .ProseMirror-selectednode { outline: 2px solid var(--c-accent); outline-offset: 2px; }
.page-editor .ProseMirror ::selection { background: color-mix(in srgb, var(--c-accent) 35%, transparent); }
.page-editor ul[data-type='taskList'] { padding-left: 0; list-style: none; }
.page-editor ul[data-type='taskList'] li { display: flex; gap: var(--s-2); align-items: flex-start; }
.page-editor ul[data-type='taskList'] li > label { margin-top: 0.25em; }
.page-editor ul[data-type='taskList'] li > label input { accent-color: var(--c-accent); }
.page-editor ul[data-type='taskList'] li > div { flex: 1; }
.page-editor ul[data-type='taskList'] li[data-checked='true'] > div { color: var(--c-muted); text-decoration: line-through; }

/* grip beside the hovered block */
.ed-grip { display: flex; align-items: center; gap: 2px; padding-right: var(--s-1); transition: opacity var(--d-fast); }
.ed-grip-add, .ed-grip-drag { display: grid; place-items: center; width: 1.25rem; height: 1.5rem; padding: 0; border: 0; background: none; color: var(--c-muted); font-family: var(--f-mono); font-size: var(--t-sm); line-height: 1; cursor: pointer; }
.ed-grip-drag { cursor: grab; letter-spacing: -0.2em; }
.ed-grip-add:hover, .ed-grip-drag:hover { background: var(--c-card); color: var(--c-text); }

/* formatting bubble */
.ed-bubble { display: flex; align-items: center; gap: 1px; padding: 2px; border: var(--b-line); background: var(--c-bg-deep); box-shadow: 0 8px 24px rgb(0 0 0 / 0.35); z-index: 20; }
.ed-bubble button, .ed-bubble select { height: 1.75rem; padding: 0 var(--s-2); border: 0; background: none; color: var(--c-text); font-family: var(--f-mono); font-size: var(--t-xs); cursor: pointer; }
.ed-bubble select { width: auto; max-width: 9rem; border-right: var(--b-line); background: var(--c-bg-deep); }
.ed-bubble button:hover { background: var(--c-card); }
.ed-bubble button[aria-pressed='true'] { color: var(--c-accent); }
.ed-mark-bold { font-weight: 700; }
.ed-mark-italic { font-style: italic; }
.ed-mark-underline { text-decoration: underline; }
.ed-mark-strike { text-decoration: line-through; }
.ed-link { display: flex; gap: 1px; }
.ed-link input { width: 16rem; height: 1.75rem; padding: 0 var(--s-2); border: 0; background: var(--c-bg); font-size: var(--t-sm); }

/* "/" and "@" menu */
.ed-menu { position: fixed; z-index: 30; width: 18rem; max-height: 20rem; margin: 0; padding: var(--s-1); overflow-y: auto; list-style: none; border: var(--b-line); background: var(--c-bg-deep); box-shadow: 0 12px 32px rgb(0 0 0 / 0.4); }
.ed-menu-head { padding: var(--s-1) var(--s-2); color: var(--c-muted); }
.ed-menu-none { padding: var(--s-2) var(--s-3); color: var(--c-muted); }
.ed-menu [role='option'] { display: flex; align-items: center; gap: var(--s-3); padding: var(--s-1) var(--s-2); cursor: pointer; }
.ed-menu [aria-selected='true'] { background: var(--c-card); }
.ed-menu-icon { display: grid; place-items: center; flex: none; width: 2rem; height: 2rem; border: var(--b-line); background: var(--c-bg); font-family: var(--f-mono); font-size: var(--t-xs); }
.ed-menu-text { display: grid; min-width: 0; }
.ed-menu-text strong { font-size: var(--t-sm); font-weight: 500; }
.ed-menu-text small { overflow: hidden; color: var(--c-muted); font-size: var(--t-xs); text-overflow: ellipsis; white-space: nowrap; }

/* blocks */
.page-editor :is(.ed-empty, .ed-gallery, .ed-figure) :is(input:not([type='file']):not([type='checkbox']), select):not(.ed-cap input) {
  padding: var(--s-1) var(--s-2);
  border: var(--b-line);
  background: var(--c-bg-deep);
  color: var(--c-text);
  font-size: var(--t-sm);
}
.ed-figure { position: relative; }
.ed-figure.is-selected > * { outline: 2px solid var(--c-accent); outline-offset: 2px; }
.ed-figure figure { margin: 0; }
.ed-figure .ed-framed { margin-inline: auto; }
.ed-figure .ed-framed img { height: 100%; }
.page-editor .ed-cap select.ed-chip { width: auto; min-height: 0; padding: 2px var(--s-1); font-size: var(--t-xs); }
/* image and text: the layout is .pf-split from page.css */
.ed-split { position: relative; padding: var(--s-2); border: 1px dashed transparent; }
.ed-split:hover, .ed-split:focus-within { border-color: var(--c-line); }
.ed-split.is-selected { outline: 2px solid var(--c-accent); outline-offset: 2px; }
.ed-split figure { margin: 0; }
.ed-split .pf-split-media { display: grid; gap: var(--s-1); align-self: start; }
.ed-split-cap { width: 100%; padding: var(--s-1) 0; border: 0; border-bottom: var(--b-width) solid transparent; background: none; color: var(--c-muted); font-size: var(--t-sm); }
.ed-split-cap:focus { border-bottom-color: var(--c-line); outline: none; color: var(--c-text); }
.ed-split-tools { display: flex; flex-wrap: wrap; gap: var(--s-1); opacity: 0; transition: opacity var(--d-fast) var(--ease); }
.ed-split:is(:hover, :focus-within) .ed-split-tools, .ed-split.is-selected .ed-split-tools { opacity: 1; }
.page-editor .ed-split-tools select.ed-chip { width: auto; min-height: 0; padding: 2px var(--s-1); font-size: var(--t-xs); }
.ed-split .pf-split-text { min-height: 2.5em; }
.ed-empty { display: flex; flex-wrap: wrap; align-items: center; gap: var(--s-2) var(--s-3); padding: var(--s-4); border: var(--b-dash); background: var(--c-card); }
.ed-empty input { flex: 1; min-width: 12rem; }
.ed-btn { display: inline-flex; align-items: center; height: 2rem; padding: 0 var(--s-3); border: var(--b-line); background: var(--c-bg); color: var(--c-text); font-family: var(--f-mono); font-size: var(--t-xs); cursor: pointer; }
.ed-btn:hover { border-color: var(--c-accent); }
.ed-cap { display: flex; align-items: center; gap: var(--s-2); margin-top: var(--s-1); }
.ed-cap input { flex: 1; padding: var(--s-1) 0; border: 0; border-bottom: var(--b-width) solid transparent; background: none; color: var(--c-muted); font-size: var(--t-sm); text-align: center; }
.ed-cap input:focus { border-bottom-color: var(--c-line); outline: none; color: var(--c-text); }
.ed-alt { width: 100%; margin-top: var(--s-1); font-size: var(--t-sm); }
.ed-chip { flex: none; padding: 2px var(--s-2); border: var(--b-line); background: var(--c-bg); color: var(--c-muted); font-family: var(--f-mono); font-size: var(--t-xs); cursor: pointer; }
.ed-chip:hover, .ed-chip[aria-pressed='true'] { color: var(--c-text); border-color: var(--c-text); }
.ed-chip.warn { border-color: var(--c-accent); color: var(--c-accent); }
.ed-progress { position: relative; flex: 1; padding: var(--s-1) var(--s-2); border: var(--b-line); font-family: var(--f-mono); font-size: var(--t-xs); }
.ed-progress span { position: absolute; inset: 0 auto 0 0; background: color-mix(in srgb, var(--c-accent) 25%, transparent); }
.ed-error { width: 100%; color: var(--c-accent); font-size: var(--t-sm); }
.ed-status { position: sticky; bottom: var(--s-3); display: inline-block; padding: var(--s-1) var(--s-2); border: var(--b-line); background: var(--c-bg-deep); }
.ed-embed { position: relative; aspect-ratio: 16 / 9; border: var(--b-line); background: var(--c-bg-deep); }
.ed-embed iframe { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; pointer-events: none; }
.ed-gallery-bar { display: flex; flex-wrap: wrap; align-items: center; gap: var(--s-2); margin-bottom: var(--s-2); }
.ed-gallery-bar select { width: auto; padding: 2px var(--s-2); font-size: var(--t-xs); }
.ed-callout-icon { padding: 0; border: 0; background: none; cursor: pointer; }
.ed-toggle-head { display: flex; align-items: center; gap: var(--s-2); }
.ed-toggle-head input { flex: 1; padding: 0; border: 0; background: none; font-weight: 600; }
.ed-toggle-head input:focus { outline: none; }
.ed-toggle-btn { width: 1.5rem; height: 1.5rem; padding: 0; border: 0; background: none; color: var(--c-muted); cursor: pointer; transition: transform var(--d-fast); }
.ed-toggle.is-open .ed-toggle-btn { transform: rotate(90deg); }
.ed-toggle .pf-toggle-body { margin-top: var(--s-2); padding-left: var(--s-5); }
.ed-code { position: relative; }
.ed-code-lang { position: absolute; top: var(--s-1); right: var(--s-1); z-index: 1; width: auto; padding: 2px var(--s-1); border: var(--b-line); background: var(--c-bg); font-family: var(--f-mono); font-size: var(--t-xs); opacity: 0.6; }
.ed-code:hover .ed-code-lang, .ed-code-lang:focus { opacity: 1; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
</style>
