<script setup lang="ts">
/*
 * The admin's gallery field: a card per picture or clip, in display order.
 * Add files by dropping them anywhere on the field, pasting (Ctrl/Cmd+V while the field has focus),
 * browsing, or by URL. Reorder by dragging a card or with its ← → buttons. Each card takes alt text
 * (what a screen reader hears) and a caption. ★ makes it the page's cover.
 * Items saved before sizes were stored are measured here, so the next save fills them in.
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Frame, MediaItem } from '~~/shared/types'
import { mediaFromUrl } from '~~/shared/media'

const props = defineProps<{ sb: SupabaseClient; folder: string; id: string; cover?: string | null; canCover?: boolean }>()
const items = defineModel<MediaItem[]>({ required: true })
const emit = defineEmits<{ 'set-cover': [src: string] }>()

const { supabaseUrl, supabaseAnonKey } = useRuntimeConfig().public
const target = { sb: props.sb, url: supabaseUrl, key: supabaseAnonKey }

const set = (list: MediaItem[]) => { items.value = list }
const patch = (i: number, p: Partial<MediaItem>) => set(items.value.map((m, j) => (j === i ? { ...m, ...p } : m)))
const move = (from: number, to: number) => {
  if (to < 0 || to >= items.value.length || from === to) return
  const list = [...items.value]
  const [m] = list.splice(from, 1)
  list.splice(to, 0, m!)
  set(list)
}
const remove = (i: number) => set(items.value.filter((_, j) => j !== i))

/* ── Uploads: run side by side, land in the order they were added ─────────── */
interface Pending { id: number; name: string; progress: number; error: string; preview: string | null; done: MediaItem | null }
const pending = ref<Pending[]>([])
let seq = 0
function flush() {
  // move finished uploads into the gallery, front of the queue first, so order is kept
  const ready: MediaItem[] = []
  while (pending.value[0]?.done) {
    const p = pending.value.shift()!
    if (p.preview) URL.revokeObjectURL(p.preview)
    ready.push(p.done!)
  }
  if (ready.length) set([...items.value, ...ready])
}
async function add(files: FileList | File[]) {
  for (const file of [...files]) {
    if (!/^(image|video)\//.test(file.type)) continue
    const p = reactive<Pending>({ id: ++seq, name: file.name, progress: 0, error: '', preview: file.type.startsWith('image/') ? URL.createObjectURL(file) : null, done: null })
    pending.value.push(p)
    uploadMedia(target, props.folder, file, (x) => { p.progress = x })
      .then((m) => { p.done = m; flush() })
      .catch((e: Error) => { p.error = e.message })
  }
}
function dropPending(id: number) {
  const p = pending.value.find((x) => x.id === id)
  if (p?.preview) URL.revokeObjectURL(p.preview)
  pending.value = pending.value.filter((x) => x.id !== id)
  flush()
}
onBeforeUnmount(() => pending.value.forEach((p) => p.preview && URL.revokeObjectURL(p.preview)))

function pick(e: Event) {
  const input = e.target as HTMLInputElement
  if (input.files) add(input.files)
  input.value = ''
}
function paste(e: ClipboardEvent) {
  const files = [...(e.clipboardData?.files ?? [])]
  if (files.length) { e.preventDefault(); add(files) }
}

/* ── Drag: files from the desktop, or a card to a new place ──────────────── */
const dragFrom = ref<number | null>(null)
const dragOver = ref<number | null>(null)
const fileOver = ref(false)
const hasFiles = (e: DragEvent) => !!e.dataTransfer?.types.includes('Files')
function fieldOver(e: DragEvent) { if (hasFiles(e)) { e.preventDefault(); fileOver.value = true } }
function fieldDrop(e: DragEvent) {
  fileOver.value = false
  if (hasFiles(e)) { e.preventDefault(); add(e.dataTransfer!.files) }
}
function cardStart(i: number, e: DragEvent) {
  dragFrom.value = i
  e.dataTransfer!.effectAllowed = 'move'
  e.dataTransfer!.setData('text/plain', String(i))
}
function cardOver(i: number, e: DragEvent) { if (dragFrom.value !== null) { e.preventDefault(); dragOver.value = i } }
function cardDrop(i: number, e: DragEvent) {
  if (dragFrom.value === null) return
  e.preventDefault()
  e.stopPropagation()
  move(dragFrom.value, i)
  dragFrom.value = dragOver.value = null
}
const cardEnd = () => { dragFrom.value = dragOver.value = null }

/* ── Add by URL ───────────────────────────────────────────────────────────── */
const url = ref('')
async function addUrl() {
  const src = url.value.trim()
  if (!src) return
  const m = mediaFromUrl(src)
  const size = await measure(src, m.kind)
  set([...items.value, { ...m, w: size?.w ?? null, h: size?.h ?? null }])
  url.value = ''
}

/* ── Measure items saved without a size ──────────────────────────────────── */
onMounted(async () => {
  const missing = items.value.map((m, i) => ({ m, i })).filter(({ m }) => !m.w || !m.h)
  for (const { m } of missing) {
    const size = await measure(m.src, m.kind)
    const i = items.value.findIndex((x) => x.src === m.src)
    if (size && i >= 0) patch(i, size)
  }
})

const missingAlt = computed(() => items.value.filter((m) => !m.alt.trim()).length)
</script>

<template>
  <div class="mf" :class="{ 'is-over': fileOver }" @dragover="fieldOver" @dragleave.self="fileOver = false" @drop="fieldDrop" @paste="paste">
    <p v-if="items.length" class="label mf-sum">
      {{ items.length }} {{ items.length === 1 ? 'item' : 'items' }}
      <span v-if="missingAlt" class="mf-warn">&nbsp;· {{ missingAlt }} without alt text</span>
      <span class="muted">&nbsp;· drag to reorder</span>
    </p>

    <ol class="mf-grid">
      <li
        v-for="(m, i) in items"
        :key="m.src + i"
        class="mf-card"
        :class="{ 'is-dragging': dragFrom === i, 'is-target': dragOver === i && dragFrom !== i }"
        draggable="true"
        @dragstart="cardStart(i, $event)"
        @dragover="cardOver(i, $event)"
        @drop="cardDrop(i, $event)"
        @dragend="cardEnd"
      >
        <div class="mf-thumb">
          <video v-if="m.kind === 'video'" :src="m.src" muted playsinline preload="metadata" />
          <img v-else :src="m.thumb || m.src" alt="" draggable="false">
          <span class="mf-no label">{{ pad2(i + 1) }}</span>
          <span v-if="m.kind === 'video'" class="mf-kind label">clip</span>
          <span v-if="m.w && m.h" class="mf-size label">{{ m.w }}×{{ m.h }}</span>
        </div>
        <div class="mf-tools">
          <button type="button" :disabled="i === 0" :aria-label="`Move item ${i + 1} earlier`" @click="move(i, i - 1)">←</button>
          <button type="button" :disabled="i === items.length - 1" :aria-label="`Move item ${i + 1} later`" @click="move(i, i + 1)">→</button>
          <button v-if="canCover" type="button" :aria-pressed="cover === m.src" :title="cover === m.src ? 'This is the cover' : 'Use as cover'" :aria-label="`Use item ${i + 1} as cover`" @click="emit('set-cover', m.src)">★</button>
          <a :href="m.src" target="_blank" rel="noopener" :aria-label="`Open item ${i + 1}`">↗</a>
          <button type="button" class="mf-del" :aria-label="`Remove item ${i + 1}`" @click="remove(i)">✕</button>
        </div>
        <input
          :id="i === 0 ? id : undefined"
          :value="m.alt"
          type="text"
          :class="{ 'is-empty': !m.alt.trim() }"
          placeholder="Alt text: what's in it"
          :aria-label="`Alt text for item ${i + 1}`"
          @input="patch(i, { alt: ($event.target as HTMLInputElement).value })"
          @keydown.enter.prevent
        >
        <input
          :value="m.caption ?? ''"
          type="text"
          placeholder="Caption (optional)"
          :aria-label="`Caption for item ${i + 1}`"
          @input="patch(i, { caption: ($event.target as HTMLInputElement).value || null })"
          @keydown.enter.prevent
        >
        <label class="mf-frame">
          <span class="label">Frame</span>
          <select :value="m.frame ?? 'auto'" :aria-label="`Frame for item ${i + 1}`" @change="patch(i, { frame: ($event.target as HTMLSelectElement).value === 'auto' ? null : ($event.target as HTMLSelectElement).value as Frame })">
            <option v-for="[v, l] in FRAMES" :key="v" :value="v">{{ l }}</option>
          </select>
        </label>
      </li>

      <li v-for="p in pending" :key="`p${p.id}`" class="mf-card is-pending">
        <div class="mf-thumb">
          <img v-if="p.preview" :src="p.preview" alt="">
          <span class="mf-name label">{{ p.name }}</span>
        </div>
        <p v-if="p.error" class="mf-err" role="alert">{{ p.error }} <button type="button" class="link" @click="dropPending(p.id)">Dismiss</button></p>
        <div v-else class="mf-bar" role="progressbar" :aria-label="`Uploading ${p.name}`" aria-valuemin="0" aria-valuemax="100" :aria-valuenow="Math.round(p.progress * 100)">
          <span :style="{ width: `${Math.round(p.progress * 100)}%` }" />
        </div>
      </li>
    </ol>

    <div class="mf-add">
      <label class="mf-drop" tabindex="0" @keydown.enter.prevent="($event.currentTarget as HTMLElement).querySelector('input')?.click()">
        <input type="file" accept="image/*,video/mp4,video/webm" multiple class="sr" @change="pick">
        <span><b>Drop</b> pictures or clips here, <b>paste</b>, or <u>browse</u></span>
        <span class="label muted">Photos are resized to WebP before upload</span>
      </label>
      <!-- not a <form>: this sits inside the editor's form -->
      <div class="mf-url">
        <input v-model="url" type="text" placeholder="…or add by path or URL, e.g. /Assets/Images/x.webp" aria-label="Add by path or URL" @keydown.enter.prevent="addUrl">
        <button type="button" class="link" @click="addUrl">Add</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.muted { color: var(--c-muted); }
.mf { display: grid; gap: var(--s-3); padding: var(--s-1); outline: 2px dashed transparent; outline-offset: 2px; transition: outline-color var(--d-fast) var(--ease); }
.mf.is-over { outline-color: var(--c-accent); }
.mf-sum { color: var(--c-muted); }
.mf-warn { color: var(--c-accent); }
.mf-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(11rem, 1fr)); gap: var(--s-3); margin: 0; padding: 0; list-style: none; }
.mf-grid:empty { display: none; }

.mf-card { display: grid; gap: var(--s-1); padding: var(--s-1); border: var(--b-line); background: var(--c-card); cursor: grab; }
.mf-card.is-dragging { opacity: 0.4; }
.mf-card.is-target { border-color: var(--c-accent); box-shadow: inset 3px 0 0 var(--c-accent); }
.mf-card.is-pending { cursor: default; }
.mf-thumb {
  position: relative;
  aspect-ratio: 4 / 3;
  overflow: hidden;
  border: var(--b-line);
  background-color: var(--c-bg-deep);
  background-image: radial-gradient(var(--c-line) var(--b-width), transparent var(--b-width));
  background-size: var(--s-2) var(--s-2);
}
.mf-thumb img, .mf-thumb video { width: 100%; height: 100%; object-fit: contain; pointer-events: none; }
.is-pending .mf-thumb img { opacity: 0.5; }
.mf-no, .mf-kind, .mf-size, .mf-name {
  position: absolute;
  padding: 0 var(--s-1);
  border: var(--b-line);
  background: var(--c-bg);
  font-size: 0.625rem;
}
.mf-no { top: var(--s-1); left: var(--s-1); color: var(--c-accent); }
.mf-kind { top: var(--s-1); right: var(--s-1); }
.mf-size { bottom: var(--s-1); right: var(--s-1); color: var(--c-muted); }
.mf-name { bottom: var(--s-1); left: var(--s-1); right: var(--s-1); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.mf-tools { display: flex; gap: var(--s-1); }
.mf-tools button, .mf-tools a {
  flex: 1;
  display: grid;
  place-items: center;
  min-height: var(--s-4);
  padding: 0;
  border: var(--b-line);
  background: var(--c-bg);
  color: var(--c-muted);
  font-size: var(--t-xs);
  text-decoration: none;
  cursor: pointer;
}
.mf-tools button:hover:not(:disabled), .mf-tools a:hover, .mf-tools [aria-pressed='true'] { border-color: var(--c-accent); color: var(--c-accent); }
.mf-tools button:disabled { opacity: 0.35; cursor: default; }
.mf-tools .mf-del:hover { color: var(--c-text); border-color: var(--c-text); }
/* FormField styles inputs at full height; these are tighter */
.mf-card input { min-height: var(--s-5) !important; padding: var(--s-1) var(--s-2) !important; font-size: var(--t-xs); }
.mf-frame { display: flex; align-items: center; gap: var(--s-2); color: var(--c-muted); }
.mf-frame select { flex: 1; min-height: var(--s-5) !important; padding: 0 var(--s-2) !important; font-size: var(--t-xs); }
.mf-card input.is-empty { border-color: color-mix(in srgb, var(--c-accent) 45%, var(--c-line)) !important; }

.mf-bar { height: var(--s-2); border: var(--b-line); background: var(--c-bg-deep); }
.mf-bar span { display: block; height: 100%; background: var(--c-accent); transition: width var(--d-fast) linear; }
.mf-err { color: var(--c-accent); font-size: var(--t-xs); }

.mf-add { display: grid; gap: var(--s-2); }
.mf-drop {
  display: grid;
  gap: var(--s-1);
  place-items: center;
  padding: var(--s-4) var(--s-3);
  border: var(--b-width) dashed var(--c-line);
  background: var(--c-bg-deep);
  text-align: center;
  font-size: var(--t-sm);
  cursor: pointer;
}
.mf-drop:hover, .mf-drop:focus-visible, .mf.is-over .mf-drop { border-color: var(--c-accent); outline: none; }
.mf-drop b { color: var(--c-accent); font-weight: 500; }
.mf-url { display: flex; gap: var(--s-2); align-items: center; }
.link { padding: 0; border: 0; background: none; color: var(--c-accent); font-family: var(--f-mono); font-size: var(--t-sm); cursor: pointer; }
</style>
