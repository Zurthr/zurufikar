<script setup lang="ts">
/*
 * Every file in the media bucket, with where each one is used. Copy a link to reuse a file,
 * upload new ones, and delete files nothing uses any more (with their small copies).
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { ago } from '~/utils/adminPages'

const props = defineProps<{ sb: SupabaseClient }>()

const FOLDERS = ['posts', 'projects', 'experiences', 'recommendations', 'profile', 'library']
interface FileRow { path: string; folder: string; name: string; size: number; type: string; created: string; url: string; thumb: string | null; thumbPath: string | null; used: string[] }

const files = ref<FileRow[]>([])
const loading = ref(true)
const error = ref('')
const folder = ref('all')
const unusedOnly = ref(false)
const q = ref('')

async function usage(): Promise<{ label: string; text: string }[]> {
  const read = async (table: string, label: (r: Record<string, unknown>) => string) => {
    const { data } = await props.sb.from(table).select('*')
    return ((data ?? []) as Record<string, unknown>[]).map((r) => ({ label: label(r), text: JSON.stringify(r) }))
  }
  const drafts = await props.sb.from('drafts').select('collection, row_id, data')
  const lists = await Promise.all([
    read('posts', (r) => `Post: ${r.title}`),
    read('projects', (r) => `Project: ${r.title}`),
    read('experiences', (r) => `Role: ${r.role}, ${r.organisation}`),
    read('recommendations', (r) => `Recommendation: ${r.person_name}`),
    read('profile', () => 'Profile'),
  ])
  const draftUse = ((drafts.data ?? []) as Record<string, unknown>[]).map((d) => ({ label: `Draft: ${(d.data as Record<string, unknown>)?.title ?? (d.data as Record<string, unknown>)?.role ?? 'untitled'}`, text: JSON.stringify(d.data) }))
  return [...lists.flat(), ...draftUse]
}

async function load() {
  loading.value = true
  error.value = ''
  const bucket = props.sb.storage.from('media')
  const [lists, uses] = await Promise.all([
    Promise.all(FOLDERS.map(async (f) => {
      const { data, error: err } = await bucket.list(f, { limit: 1000, sortBy: { column: 'created_at', order: 'desc' } })
      if (err) throw err
      return (data ?? []).filter((o) => o.id).map((o) => ({ folder: f, o }))
    })).catch((e: Error) => { error.value = e.message; return [] as never[] }),
    usage(),
  ])
  const all = lists.flat()
  const thumbs = new Map(all.filter(({ o }) => o.name.endsWith('.thumb.webp')).map(({ folder: f, o }) => [`${f}/${o.name.replace(/\.thumb\.webp$/, '')}`, `${f}/${o.name}`]))
  files.value = all.filter(({ o }) => !o.name.endsWith('.thumb.webp')).map(({ folder: f, o }) => {
    const path = `${f}/${o.name}`
    const thumbPath = thumbs.get(path.replace(/\.[^.]+$/, '')) ?? null
    return {
      path,
      folder: f,
      name: o.name.replace(/^\d{10,}-/, ''),
      size: Number(o.metadata?.size ?? 0),
      type: String(o.metadata?.mimetype ?? ''),
      created: String(o.created_at ?? ''),
      url: bucket.getPublicUrl(path).data.publicUrl,
      thumb: thumbPath ? bucket.getPublicUrl(thumbPath).data.publicUrl : null,
      thumbPath,
      used: uses.filter((u) => u.text.includes(path)).map((u) => u.label),
    }
  })
  loading.value = false
}
onMounted(load)

const shown = computed(() => files.value.filter((f) =>
  (folder.value === 'all' || f.folder === folder.value)
  && (!unusedOnly.value || !f.used.length)
  && (!q.value.trim() || f.name.toLowerCase().includes(q.value.trim().toLowerCase()))))
const total = computed(() => files.value.reduce((n, f) => n + f.size, 0))
const unused = computed(() => files.value.filter((f) => !f.used.length).length)
const size = (b: number) => (b > 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1e3))} KB`)

const notice = ref('')
async function copy(f: FileRow) {
  await navigator.clipboard?.writeText(f.url)
  notice.value = `Copied the link to ${f.name}`
  setTimeout(() => { notice.value = '' }, 2500)
}
async function remove(f: FileRow) {
  if (f.used.length) return
  if (!confirm(`Delete ${f.name}${f.thumbPath ? ' and its small copy' : ''}? Nothing on the site uses it. This can't be undone.`)) return
  const { error: err } = await props.sb.storage.from('media').remove([f.path, ...(f.thumbPath ? [f.thumbPath] : [])])
  if (err) { error.value = err.message; return }
  files.value = files.value.filter((x) => x !== f)
}

/* Upload into the library folder, to use anywhere by its link */
const { supabaseUrl, supabaseAnonKey } = useRuntimeConfig().public
const progress = ref<number | null>(null)
async function add(list: FileList | File[] | null | undefined) {
  const picked = [...(list ?? [])]
  if (!picked.length) return
  error.value = ''
  for (const file of picked) {
    progress.value = 0
    try { await uploadMedia({ sb: props.sb, url: supabaseUrl, key: supabaseAnonKey }, 'library', file, (p) => { progress.value = p }) } catch (e) { error.value = (e as Error).message }
  }
  progress.value = null
  load()
}
const over = ref(false)
</script>

<template>
  <section class="lib" :class="{ over }" @dragover.prevent="over = true" @dragleave.self="over = false" @drop.prevent="over = false; add($event.dataTransfer?.files)">
    <header class="lib-head">
      <div>
        <h1>Media library</h1>
        <p class="label muted">{{ files.length }} files · {{ size(total) }} · {{ unused }} unused</p>
      </div>
      <label class="up">
        {{ progress === null ? 'Upload' : `Uploading… ${Math.round(progress * 100)}%` }}
        <input type="file" multiple accept="image/*,video/mp4,application/pdf" class="sr-only" :disabled="progress !== null" @change="add(($event.target as HTMLInputElement).files); ($event.target as HTMLInputElement).value = ''">
      </label>
    </header>

    <div class="tools">
      <input v-model="q" type="search" placeholder="Search files" aria-label="Search files">
      <div class="chips" role="group" aria-label="Folder">
        <button v-for="f in ['all', ...FOLDERS]" :key="f" type="button" :aria-pressed="folder === f" @click="folder = f">{{ f === 'all' ? 'All' : f }}</button>
      </div>
      <label class="check"><input v-model="unusedOnly" type="checkbox"> Unused only</label>
    </div>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <p v-if="notice" class="notice" role="status">{{ notice }}</p>
    <p v-if="loading" class="label">Loading…</p>

    <ul v-else class="grid">
      <li v-for="f in shown" :key="f.path" class="card">
        <a :href="f.url" target="_blank" rel="noopener" class="media" :aria-label="`Open ${f.name}`">
          <video v-if="f.type.startsWith('video')" :src="f.url" muted preload="metadata" />
          <img v-else-if="f.type.startsWith('image')" :src="f.thumb || f.url" alt="" loading="lazy">
          <span v-else class="doc label">{{ f.name.split('.').pop() }}</span>
        </a>
        <div class="meta">
          <strong :title="f.name">{{ f.name }}</strong>
          <span class="label muted">{{ f.folder }} · {{ size(f.size) }} · {{ ago(f.created) }}</span>
          <span v-if="f.used.length" class="used" :title="f.used.join('\n')">{{ f.used[0] }}<template v-if="f.used.length > 1"> +{{ f.used.length - 1 }}</template></span>
          <span v-else class="unused">Unused</span>
        </div>
        <div class="acts">
          <button type="button" @click="copy(f)">Copy link</button>
          <button v-if="!f.used.length" type="button" class="danger" @click="remove(f)">Delete</button>
        </div>
      </li>
      <li v-if="!shown.length" class="muted">No files here.</li>
    </ul>
  </section>
</template>

<style scoped>
.lib { min-height: 100vh; max-width: 72rem; padding: var(--s-4) var(--gutter) var(--s-8); }
.lib.over { outline: 2px dashed var(--c-accent); outline-offset: -8px; }
.lib-head { display: flex; align-items: center; justify-content: space-between; gap: var(--s-3); padding-block: var(--s-3) var(--s-4); }
.lib-head h1 { font-size: var(--t-xl); }
.up { display: inline-flex; align-items: center; height: 2.5rem; padding: 0 var(--s-4); background: var(--c-accent); color: var(--c-on-accent); font-family: var(--f-mono); font-size: var(--t-sm); cursor: pointer; }
.tools { display: flex; flex-wrap: wrap; align-items: center; gap: var(--s-2) var(--s-3); margin-bottom: var(--s-4); }
.tools input[type='search'] { flex: 1; min-width: 12rem; max-width: 18rem; padding: var(--s-2) var(--s-3); border: var(--b-line); background: var(--c-bg-deep); font-size: var(--t-sm); }
.chips { display: flex; flex-wrap: wrap; gap: var(--s-1); }
.chips button { padding: var(--s-1) var(--s-2); border: var(--b-line); background: none; color: var(--c-muted); font-family: var(--f-mono); font-size: var(--t-xs); cursor: pointer; }
.chips button[aria-pressed='true'] { border-color: var(--c-text); color: var(--c-text); }
.check { display: flex; align-items: center; gap: var(--s-2); font-size: var(--t-sm); color: var(--c-muted); }
.check input { accent-color: var(--c-accent); }
.error { margin-bottom: var(--s-3); padding: var(--s-2) var(--s-3); border: var(--b-width) solid var(--c-accent); color: var(--c-accent); font-size: var(--t-sm); }
.notice { margin-bottom: var(--s-3); color: var(--c-muted); font-size: var(--t-sm); }
.muted { color: var(--c-muted); }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(13rem, 1fr)); gap: var(--s-3); margin: 0; padding: 0; list-style: none; }
.card { display: flex; flex-direction: column; border: var(--b-line); background: var(--c-card); min-width: 0; }
.media { display: grid; place-items: center; aspect-ratio: 4 / 3; overflow: hidden; background: var(--c-bg-deep); }
.media :is(img, video) { width: 100%; height: 100%; object-fit: cover; }
.doc { text-transform: uppercase; color: var(--c-muted); }
.meta { display: grid; gap: 2px; padding: var(--s-2) var(--s-2) 0; min-width: 0; }
.meta strong { overflow: hidden; font-size: var(--t-sm); font-weight: 500; text-overflow: ellipsis; white-space: nowrap; }
.used { overflow: hidden; font-size: var(--t-xs); text-overflow: ellipsis; white-space: nowrap; color: #3ecf8e; }
.unused { font-size: var(--t-xs); color: var(--c-accent); }
.acts { display: flex; gap: var(--s-1); padding: var(--s-2); margin-top: auto; }
.acts button { padding: 2px var(--s-2); border: var(--b-line); background: var(--c-bg); color: var(--c-text); font-family: var(--f-mono); font-size: var(--t-xs); cursor: pointer; }
.acts button:hover { border-color: var(--c-text); }
.acts .danger { color: var(--c-accent); }
</style>
