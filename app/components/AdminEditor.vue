<script setup lang="ts">
import type { SupabaseClient } from '@supabase/supabase-js'
import { marked } from 'marked'
import { TAG_COLORS, type Field, type TableDef } from '~/utils/adminSchema'
import type { Tag } from '~~/shared/types'

const props = defineProps<{ def: TableDef; row: Record<string, unknown> | null; sb: SupabaseClient }>()
const emit = defineEmits<{ saved: []; cancel: [] }>()

type Links = { label: string; url: string }[]
const toForm = (f: Field, v: unknown): unknown => {
  if (f.type === 'list' || f.type === 'images') return ((v as string[]) ?? []).join('\n')
  if (f.type === 'links') return ((v as Links) ?? []).map((l) => `${l.label} | ${l.url}`).join('\n')
  if (f.type === 'bool') return !!v
  return v ?? ''
}
const fromForm = (f: Field, v: unknown): unknown => {
  const lines = () => String(v ?? '').split('\n').map((s) => s.trim()).filter(Boolean)
  if (f.type === 'list' || f.type === 'images') return lines()
  if (f.type === 'links') return lines().map((l) => { const [label, ...u] = l.split('|'); return { label: label!.trim(), url: u.join('|').trim() } })
  if (f.type === 'number' || f.type === 'tag' || f.type === 'ref') return v === '' || v === null ? null : Number(v)
  if (f.type === 'bool') return !!v
  return v === '' ? null : v
}

const source = props.row ?? props.def.blank()
const form = reactive<Record<string, unknown>>(Object.fromEntries(props.def.fields.map((f) => [f.key, toForm(f, source[f.key])])))
const saving = ref(false)
const error = ref('')
const preview = ref(false)
const isNew = computed(() => !props.row)

// Suggest a slug from the title on new rows
watch(() => form.title, (t) => {
  if (isNew.value && 'slug' in form) form.slug = String(t ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
})

async function upload(f: Field, e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  error.value = ''
  const path = `${props.def.table}/${Date.now()}-${file.name.replace(/[^\w.-]+/g, '-')}`
  const { error: err } = await props.sb.storage.from('media').upload(path, file, { upsert: false })
  if (err) { error.value = err.message; return }
  const url = props.sb.storage.from('media').getPublicUrl(path).data.publicUrl
  form[f.key] = f.type === 'images' ? [String(form[f.key] ?? ''), url].filter(Boolean).join('\n') : url
}

async function save() {
  saving.value = true
  error.value = ''
  const missing = props.def.fields.find((f) => f.required && !String(form[f.key] ?? '').trim())
  if (missing) { error.value = `${missing.label} is required.`; saving.value = false; return }
  const payload = Object.fromEntries(props.def.fields.map((f) => [f.key, fromForm(f, form[f.key])]))
  if (props.def.table === 'posts') payload.updated_at = new Date().toISOString()
  const q = props.def.single
    ? props.sb.from(props.def.table).upsert({ id: 1, ...payload })
    : isNew.value
      ? props.sb.from(props.def.table).insert(payload)
      : props.sb.from(props.def.table).update(payload).eq('id', props.row!.id as number)
  const { error: err } = await q
  saving.value = false
  if (err) error.value = err.message
  else emit('saved')
}

/* Tag picker: choose an existing tag, recolour it, or add a new one in place */
const tagList = ref<Tag[]>([])
const hasTag = props.def.fields.some((f) => f.type === 'tag')
async function loadTags() {
  const { data } = await props.sb.from('tags').select('*').order('name')
  tagList.value = (data as Tag[]) ?? []
}
if (hasTag) onMounted(loadTags)
const newTag = reactive({ open: false, name: '', color: TAG_COLORS[0]! })
async function addTag(f: Field) {
  const name = newTag.name.trim()
  if (!name) return
  const { data, error: err } = await props.sb.from('tags').insert({ name, color: newTag.color }).select().single()
  if (err) { error.value = err.message; return }
  await loadTags()
  form[f.key] = (data as Tag).id
  Object.assign(newTag, { open: false, name: '' })
}
const pickedTag = (f: Field) => tagList.value.find((t) => t.id === Number(form[f.key])) ?? null
async function recolor(t: Tag, color: string) {
  const prev = t.color
  t.color = color
  const { error: err } = await props.sb.from('tags').update({ color }).eq('id', t.id)
  if (err) { t.color = prev; error.value = err.message }
}

/* Links to other tables (a project's role, a post's project): options grouped like the lists */
type Opt = { id: number; label: string }
const refOpts = reactive<Record<string, { group: string; opts: Opt[] }[]>>({})
const suggestions = reactive<Record<string, string[]>>({})
onMounted(async () => {
  for (const f of props.def.fields) {
    if (f.type === 'ref' && f.ref) {
      const r = f.ref
      const { data, error: err } = await props.sb.from(r.table).select(r.select).order(r.order.col, { ascending: r.order.asc })
      if (err) { error.value = err.message; continue }
      const groups = new Map<string, Opt[]>()
      for (const row of (data ?? []) as unknown as Record<string, unknown>[]) {
        if (props.def.table === r.table && row.id === props.row?.id) continue
        const g = r.group ? String(row[r.group] ?? '') : ''
        groups.set(g, [...(groups.get(g) ?? []), { id: Number(row.id), label: r.label(row) }])
      }
      refOpts[f.key] = [...groups].map(([group, opts]) => ({ group, opts }))
    }
    if (f.suggest) {
      const { data } = await props.sb.from(f.suggest.table).select(f.suggest.col)
      suggestions[f.key] = [...new Set(((data ?? []) as Record<string, unknown>[]).map((r) => String(r[f.suggest!.col] ?? '')).filter(Boolean))].sort()
    }
  }
})

const html = computed(() => (preview.value ? marked.parse(String(form.body ?? ''), { async: false }) : ''))
</script>

<template>
  <form class="editor" @submit.prevent="save">
    <header class="editor-head">
      <p class="label">{{ def.label }} · {{ isNew ? 'New' : 'Edit' }}</p>
      <div class="actions">
        <a v-if="def.table === 'posts' && !isNew && form.status === 'published'" :href="`/blog/${form.slug}`" target="_blank" class="label">View live ↗</a>
        <UiButton v-if="!def.single" variant="ghost" @click="emit('cancel')">Cancel</UiButton>
        <UiButton type="submit">{{ saving ? 'Saving…' : 'Save' }}</UiButton>
      </div>
    </header>
    <p v-if="error" class="error" role="alert">{{ error }}</p>

    <template v-for="f in def.fields" :key="f.key">
      <FormField v-if="f.type === 'bool'" :id="`f-${f.key}`" :label="f.label" :hint="f.hint">
        <input :id="`f-${f.key}`" v-model="form[f.key]" type="checkbox" class="check">
      </FormField>
      <FormField v-else-if="f.type === 'select'" :id="`f-${f.key}`" :label="f.label" :hint="f.hint">
        <select :id="`f-${f.key}`" v-model="form[f.key]">
          <option v-for="o in f.options" :key="o" :value="o">{{ o || '—' }}</option>
        </select>
      </FormField>
      <FormField v-else-if="f.type === 'color'" :id="`f-${f.key}`" :label="f.label" :hint="f.hint">
        <div class="swatches">
          <button v-for="c in TAG_COLORS" :key="c" type="button" class="sw" :style="{ background: c }" :aria-pressed="form[f.key] === c" :aria-label="c" @click="form[f.key] = c" />
          <input :id="`f-${f.key}`" v-model="form[f.key] as string" type="color" class="sw-custom" aria-label="Any colour">
          <span class="tag-chip" :style="{ '--tag': String(form[f.key]) }">{{ form.name || 'Preview' }}</span>
        </div>
      </FormField>
      <FormField v-else-if="f.type === 'tag'" :id="`f-${f.key}`" :label="f.label" :hint="f.hint">
        <div class="tag-row">
          <select :id="`f-${f.key}`" v-model="form[f.key]">
            <option value="">No tag</option>
            <option v-for="t in tagList" :key="t.id" :value="t.id">{{ t.name }}</option>
          </select>
          <span v-if="pickedTag(f)" class="tag-chip" :style="{ '--tag': pickedTag(f)!.color }">{{ pickedTag(f)!.name }}</span>
          <button type="button" class="link-btn" @click="newTag.open = !newTag.open">{{ newTag.open ? 'Cancel' : '+ New tag' }}</button>
        </div>
        <!-- colour of the chosen tag (changes it on every experience that uses it) -->
        <div v-if="pickedTag(f) && !newTag.open" class="swatches">
          <span class="label">Colour</span>
          <button v-for="c in TAG_COLORS" :key="c" type="button" class="sw" :style="{ background: c }" :aria-pressed="pickedTag(f)!.color === c" :aria-label="c" @click="recolor(pickedTag(f)!, c)" />
          <input type="color" class="sw-custom" :value="pickedTag(f)!.color" aria-label="Any colour" @change="recolor(pickedTag(f)!, ($event.target as HTMLInputElement).value)">
        </div>
        <div v-if="newTag.open" class="new-tag">
          <input v-model="newTag.name" type="text" placeholder="Tag name, e.g. Freelance" aria-label="New tag name" @keydown.enter.prevent="addTag(f)">
          <div class="swatches">
            <button v-for="c in TAG_COLORS" :key="c" type="button" class="sw" :style="{ background: c }" :aria-pressed="newTag.color === c" :aria-label="c" @click="newTag.color = c" />
            <input v-model="newTag.color" type="color" class="sw-custom" aria-label="Any colour">
            <span class="tag-chip" :style="{ '--tag': newTag.color }">{{ newTag.name || 'Preview' }}</span>
          </div>
          <UiButton type="button" @click="addTag(f)">Add tag</UiButton>
        </div>
      </FormField>
      <FormField v-else-if="f.type === 'ref'" :id="`f-${f.key}`" :label="f.label" :hint="f.hint">
        <select :id="`f-${f.key}`" v-model="form[f.key]">
          <option value="">None</option>
          <template v-for="g in refOpts[f.key] ?? []" :key="g.group">
            <optgroup v-if="g.group" :label="g.group">
              <option v-for="o in g.opts" :key="o.id" :value="o.id">{{ o.label }}</option>
            </optgroup>
            <template v-else>
              <option v-for="o in g.opts" :key="o.id" :value="o.id">{{ o.label }}</option>
            </template>
          </template>
        </select>
      </FormField>
      <FormField v-else-if="f.type === 'markdown'" :id="`f-${f.key}`" :label="f.label" hint="Markdown. Use the preview to check it before publishing.">
        <div class="md-tabs">
          <button type="button" :aria-pressed="!preview" @click="preview = false">Write</button>
          <button type="button" :aria-pressed="preview" @click="preview = true">Preview</button>
        </div>
        <textarea v-show="!preview" :id="`f-${f.key}`" v-model="form[f.key] as string" rows="18" />
        <!-- eslint-disable-next-line vue/no-v-html -->
        <div v-if="preview" class="prose md-preview" v-html="html" />
      </FormField>
      <FormField v-else-if="['textarea', 'list', 'links', 'images'].includes(f.type)" :id="`f-${f.key}`" :label="f.label" :hint="f.hint">
        <textarea :id="`f-${f.key}`" v-model="form[f.key] as string" :rows="f.type === 'textarea' ? 3 : 4" />
        <input v-if="f.type === 'images'" type="file" accept="image/*" :aria-label="`Upload to ${f.label}`" @change="upload(f, $event)">
      </FormField>
      <FormField v-else :id="`f-${f.key}`" :label="f.label" :hint="f.hint">
        <input
          :id="`f-${f.key}`"
          v-model="form[f.key]"
          :type="f.type === 'number' ? 'number' : f.type === 'month' ? 'month' : f.type === 'date' ? 'date' : 'text'"
          :required="f.required"
          :list="f.suggest ? `dl-${f.key}` : undefined"
        >
        <datalist v-if="f.suggest" :id="`dl-${f.key}`">
          <option v-for="v in suggestions[f.key] ?? []" :key="v" :value="v" />
        </datalist>
        <div v-if="f.type === 'image'" class="upload">
          <input type="file" accept="image/*,video/mp4,application/pdf" :aria-label="`Upload ${f.label}`" @change="upload(f, $event)">
          <img v-if="form[f.key] && !isVideo(String(form[f.key])) && !String(form[f.key]).endsWith('.pdf')" :src="String(form[f.key])" alt="" class="thumb">
        </div>
      </FormField>
    </template>
  </form>
</template>

<style scoped>
.editor { display: grid; gap: var(--s-4); }
.editor-head { position: sticky; top: 0; z-index: 2; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--s-3); padding-block: var(--s-3); border-bottom: var(--b-line); background: var(--c-bg); }
.actions { display: flex; align-items: center; gap: var(--s-3); }
.error { padding: var(--s-2) var(--s-3); border: var(--b-width) solid var(--c-accent); color: var(--c-accent); font-size: var(--t-sm); }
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
