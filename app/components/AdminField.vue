<script setup lang="ts">
/*
 * One field of an admin row: the control only, without its label (AdminEditor puts it in a
 * FormField, AdminPage in a property row). It reads and writes form[field.key] directly, in
 * the form's own shapes (lists and links as lines of text; see AdminEditor's toForm).
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { marked } from 'marked'
import { TAG_COLORS, type Field, type TableDef } from '~/utils/adminSchema'
import type { MediaItem, Tag } from '~~/shared/types'

const props = defineProps<{ field: Field; form: Record<string, unknown>; def: TableDef; sb: SupabaseClient; rowId?: number | null; inputId: string; placeholder?: string }>()
const emit = defineEmits<{ error: [message: string] }>()
const f = computed(() => props.field)
const form = props.form // the parent's reactive form: written in place

/* A single file (cover, photo, logo, CV): photos are resized on the way, see utils/upload.ts */
const { supabaseUrl, supabaseAnonKey } = useRuntimeConfig().public
const uploading = ref<number | null>(null)
async function upload(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  uploading.value = 0
  try {
    const m = await uploadMedia({ sb: props.sb, url: supabaseUrl, key: supabaseAnonKey }, props.def.table, file, (p) => { uploading.value = p }, { thumb: false })
    form[f.value.key] = m.src
  } catch (err) {
    emit('error', (err as Error).message)
  } finally {
    uploading.value = null
    input.value = ''
  }
}

/* Tag picker: choose an existing tag, recolour it, or add a new one in place */
const tagList = ref<Tag[]>([])
async function loadTags() {
  const { data } = await props.sb.from('tags').select('*').order('name')
  tagList.value = (data as Tag[]) ?? []
}
const newTag = reactive({ open: false, name: '', color: TAG_COLORS[0]! })
async function addTag() {
  const name = newTag.name.trim()
  if (!name) return
  const { data, error } = await props.sb.from('tags').insert({ name, color: newTag.color }).select().single()
  if (error) { emit('error', error.message); return }
  await loadTags()
  form[f.value.key] = (data as Tag).id
  Object.assign(newTag, { open: false, name: '' })
}
const pickedTag = computed(() => tagList.value.find((t) => t.id === Number(form[f.value.key])) ?? null)
async function recolor(t: Tag, color: string) {
  const prev = t.color
  t.color = color
  const { error } = await props.sb.from('tags').update({ color }).eq('id', t.id)
  if (error) { t.color = prev; emit('error', error.message) }
}

/* Links to other tables (a project's role, a post's project): options grouped like the lists */
type Opt = { id: number; label: string }
const refOpts = ref<{ group: string; opts: Opt[] }[]>([])
const suggestions = ref<string[]>([])
onMounted(async () => {
  const fd = f.value
  if (fd.type === 'tag') loadTags()
  if (fd.type === 'ref' && fd.ref) {
    const r = fd.ref
    const { data, error } = await props.sb.from(r.table).select(r.select).order(r.order.col, { ascending: r.order.asc })
    if (error) { emit('error', error.message); return }
    const groups = new Map<string, Opt[]>()
    for (const row of (data ?? []) as unknown as Record<string, unknown>[]) {
      if (props.def.table === r.table && row.id === props.rowId) continue
      const g = r.group ? String(row[r.group] ?? '') : ''
      groups.set(g, [...(groups.get(g) ?? []), { id: Number(row.id), label: r.label(row) }])
    }
    refOpts.value = [...groups].map(([group, opts]) => ({ group, opts }))
  }
  if (fd.suggest) {
    const { data } = await props.sb.from(fd.suggest.table).select(fd.suggest.col)
    suggestions.value = [...new Set(((data ?? []) as unknown as Record<string, unknown>[]).map((r) => String(r[fd.suggest!.col] ?? '')).filter(Boolean))].sort()
  }
})

const preview = ref(false)
const mdHtml = computed(() => (preview.value ? marked.parse(String(form[f.value.key] ?? ''), { async: false }) : ''))
const val = computed(() => String(form[f.value.key] ?? ''))
</script>

<template>
  <input v-if="f.type === 'bool'" :id="inputId" v-model="form[f.key]" type="checkbox" class="check">

  <select v-else-if="f.type === 'select'" :id="inputId" v-model="form[f.key]">
    <option v-for="o in f.options" :key="o" :value="o">{{ o || '—' }}</option>
  </select>

  <div v-else-if="f.type === 'color'" class="swatches">
    <button v-for="c in TAG_COLORS" :key="c" type="button" class="sw" :style="{ background: c }" :aria-pressed="form[f.key] === c" :aria-label="c" @click="form[f.key] = c" />
    <input :id="inputId" v-model="form[f.key] as string" type="color" class="sw-custom" aria-label="Any colour">
    <span class="tag-chip" :style="{ '--tag': val }">{{ form.name || 'Preview' }}</span>
  </div>

  <div v-else-if="f.type === 'tag'" class="tag-field">
    <div class="tag-row">
      <select :id="inputId" v-model="form[f.key]">
        <option value="">No tag</option>
        <option v-for="t in tagList" :key="t.id" :value="t.id">{{ t.name }}</option>
      </select>
      <span v-if="pickedTag" class="tag-chip" :style="{ '--tag': pickedTag.color }">{{ pickedTag.name }}</span>
      <button type="button" class="link-btn" @click="newTag.open = !newTag.open">{{ newTag.open ? 'Cancel' : '+ New tag' }}</button>
    </div>
    <!-- colour of the chosen tag (changes it on every experience that uses it) -->
    <div v-if="pickedTag && !newTag.open" class="swatches">
      <span class="label">Colour</span>
      <button v-for="c in TAG_COLORS" :key="c" type="button" class="sw" :style="{ background: c }" :aria-pressed="pickedTag.color === c" :aria-label="c" @click="recolor(pickedTag, c)" />
      <input type="color" class="sw-custom" :value="pickedTag.color" aria-label="Any colour" @change="recolor(pickedTag, ($event.target as HTMLInputElement).value)">
    </div>
    <div v-if="newTag.open" class="new-tag">
      <input v-model="newTag.name" type="text" placeholder="Tag name, e.g. Freelance" aria-label="New tag name" @keydown.enter.prevent="addTag">
      <div class="swatches">
        <button v-for="c in TAG_COLORS" :key="c" type="button" class="sw" :style="{ background: c }" :aria-pressed="newTag.color === c" :aria-label="c" @click="newTag.color = c" />
        <input v-model="newTag.color" type="color" class="sw-custom" aria-label="Any colour">
        <span class="tag-chip" :style="{ '--tag': newTag.color }">{{ newTag.name || 'Preview' }}</span>
      </div>
      <UiButton type="button" @click="addTag">Add tag</UiButton>
    </div>
  </div>

  <select v-else-if="f.type === 'ref'" :id="inputId" v-model="form[f.key]">
    <option value="">None</option>
    <template v-for="g in refOpts" :key="g.group">
      <optgroup v-if="g.group" :label="g.group">
        <option v-for="o in g.opts" :key="o.id" :value="o.id">{{ o.label }}</option>
      </optgroup>
      <template v-else>
        <option v-for="o in g.opts" :key="o.id" :value="o.id">{{ o.label }}</option>
      </template>
    </template>
  </select>

  <div v-else-if="f.type === 'markdown'" class="md">
    <div class="md-tabs">
      <button type="button" :aria-pressed="!preview" @click="preview = false">Write</button>
      <button type="button" :aria-pressed="preview" @click="preview = true">Preview</button>
    </div>
    <textarea v-show="!preview" :id="inputId" v-model="form[f.key] as string" rows="18" />
    <!-- eslint-disable-next-line vue/no-v-html -->
    <div v-if="preview" class="prose md-preview" v-html="mdHtml" />
  </div>

  <AdminMediaField
    v-else-if="f.type === 'media'"
    :id="inputId"
    :model-value="form[f.key] as MediaItem[]"
    :sb="sb"
    :folder="def.table"
    :cover="'cover' in form ? String(form.cover ?? '') : null"
    :can-cover="'cover' in form"
    @update:model-value="form[f.key] = $event"
    @set-cover="form.cover = $event"
  />

  <textarea v-else-if="['textarea', 'list', 'links'].includes(f.type)" :id="inputId" v-model="form[f.key] as string" :rows="f.type === 'textarea' ? 3 : 4" :placeholder="placeholder" />

  <div v-else class="plain">
    <input
      :id="inputId"
      v-model="form[f.key]"
      :type="f.type === 'number' ? 'number' : f.type === 'month' ? 'month' : f.type === 'date' ? 'date' : 'text'"
      :required="f.required"
      :placeholder="placeholder"
      :list="f.suggest ? `${inputId}-dl` : undefined"
    >
    <datalist v-if="f.suggest" :id="`${inputId}-dl`">
      <option v-for="v in suggestions" :key="v" :value="v" />
    </datalist>
    <div v-if="f.type === 'image'" class="upload">
      <input type="file" accept="image/*,video/mp4,application/pdf" :aria-label="`Upload ${f.label}`" :disabled="uploading !== null" @change="upload">
      <span v-if="uploading !== null" class="label" role="status">Uploading… {{ Math.round(uploading * 100) }}%</span>
      <img v-if="val && !isVideo(val) && !val.endsWith('.pdf')" :src="val" alt="" class="thumb">
    </div>
  </div>
</template>

<style scoped>
.check { width: var(--s-4); height: var(--s-4); accent-color: var(--c-accent); }
.md-tabs { display: flex; }
.md-tabs button { padding: var(--s-1) var(--s-3); border: var(--b-line); background: none; font-family: var(--f-mono); font-size: var(--t-xs); cursor: pointer; }
.md-tabs button[aria-pressed='true'] { border-color: var(--c-accent); color: var(--c-accent); }
.md-preview { min-height: 12rem; padding: var(--s-4); border: var(--b-line); background: var(--c-card); }
.upload { display: flex; align-items: center; gap: var(--s-3); margin-top: var(--s-1); font-size: var(--t-sm); }
.tag-row { display: flex; flex-wrap: wrap; align-items: center; gap: var(--s-3); }
.tag-row select { width: auto; min-width: 12rem; }
.swatches { display: flex; flex-wrap: wrap; align-items: center; gap: var(--s-2); margin-top: var(--s-2); }
.sw { width: 1.5rem; height: 1.5rem; padding: 0; border: 2px solid transparent; outline: 1px solid var(--c-line); cursor: pointer; }
.sw[aria-pressed='true'] { border-color: var(--c-bg); outline: 2px solid var(--c-text); }
.sw-custom { width: 2rem; height: 1.5rem; padding: 0; border: var(--b-line); background: none; cursor: pointer; }
.new-tag { display: grid; gap: var(--s-2); margin-top: var(--s-2); padding: var(--s-3); border: var(--b-line); background: var(--c-card); }
.link-btn { padding: 0; border: 0; background: none; font-family: var(--f-mono); font-size: var(--t-sm); color: var(--c-accent); cursor: pointer; }
.thumb { width: var(--s-8); height: var(--s-6); object-fit: cover; border: var(--b-line); }
</style>
