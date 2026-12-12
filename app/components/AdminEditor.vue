<script setup lang="ts">
import type { SupabaseClient } from '@supabase/supabase-js'
import { marked } from 'marked'
import type { Field, TableDef } from '~/utils/adminSchema'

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
  if (f.type === 'number') return v === '' || v === null ? null : Number(v)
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
        >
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
.thumb { width: var(--s-8); height: var(--s-6); object-fit: cover; border: var(--b-line); }
</style>
