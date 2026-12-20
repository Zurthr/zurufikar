<script setup lang="ts">
/*
 * A page's history: every published version, newest first. Pick one to read it and see what
 * differs from the page as it is now; Restore loads it into the editor as unpublished changes.
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { marked } from 'marked'
import { renderDoc } from '~~/shared/pageDoc'
import type { PageDoc } from '~~/shared/types'
import { ago, type PageCollection, type RevisionRow } from '~/utils/adminPages'

const props = defineProps<{ coll: PageCollection; rowId: number; sb: SupabaseClient; current: Record<string, unknown> }>()
const emit = defineEmits<{ restore: [data: Record<string, unknown>]; close: [] }>()

const list = ref<RevisionRow[]>([])
const loading = ref(true)
const error = ref('')
const picked = ref<RevisionRow | null>(null)

onMounted(async () => {
  const { data, error: err } = await props.sb.from('revisions').select('*')
    .eq('collection', props.coll.key).eq('row_id', props.rowId)
    .order('created_at', { ascending: false }).limit(100)
  loading.value = false
  if (err) { error.value = err.message; return }
  list.value = (data as RevisionRow[]) ?? []
  picked.value = list.value[0] ?? null
})

const REASON = { save: 'Before editing here', publish: 'Published', restore: 'Restored' } as const
const when = (iso: string) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })

const body = computed(() => {
  const d = picked.value?.data
  if (!d) return ''
  if ((d.body_json as PageDoc | null)?.content?.length) return renderDoc(d.body_json as PageDoc).html
  return d.body ? marked.parse(String(d.body), { async: false }) as string : ''
})

/* Which fields differ from the page as it is in the editor now */
const changed = computed(() => {
  const d = picked.value?.data
  if (!d) return []
  // the Markdown body is only a copy of the block body once a page has one
  const skip = ['icon', 'cover_pos', ...(d.body_json || props.current.body_json ? ['body'] : [])]
  const names = props.coll.def.fields
    .filter((f) => !skip.includes(f.key) && f.key in d)
    .filter((f) => JSON.stringify(d[f.key] ?? null) !== JSON.stringify(props.current[f.key] ?? null))
    .map((f) => (f.type === 'doc' || f.type === 'markdown' ? 'Body' : f.label.replace(/ \(.*\)$/, '')))
  return [...new Set(names)]
})
</script>

<template>
  <div class="history" role="dialog" aria-label="Page history">
    <header class="h-head">
      <p class="label">History</p>
      <button type="button" class="x" aria-label="Close history" @click="emit('close')">✕</button>
    </header>
    <p v-if="loading" class="label pad">Loading…</p>
    <p v-else-if="error" class="err pad" role="alert">{{ error }}</p>
    <p v-else-if="!list.length" class="muted pad">No versions yet. Each time you publish, a copy is kept here.</p>
    <div v-else class="h-body">
      <ol class="h-list">
        <li v-for="(r, i) in list" :key="r.id">
          <button type="button" :aria-current="picked?.id === r.id ? 'true' : undefined" @click="picked = r">
            <strong>{{ when(r.created_at) }}</strong>
            <span class="label">{{ i === 0 && r.reason !== 'save' ? 'Live now' : REASON[r.reason] }} · {{ ago(r.created_at) }}</span>
          </button>
        </li>
      </ol>
      <article v-if="picked" class="h-view">
        <div class="h-actions">
          <p class="label muted">
            <template v-if="changed.length">Differs from now in: {{ changed.join(', ') }}</template>
            <template v-else>Same as the page now</template>
          </p>
          <UiButton type="button" :disabled="!changed.length" @click="emit('restore', picked.data)">Restore this version</UiButton>
        </div>
        <h2>{{ picked.data[coll.titleKey] || 'Untitled' }}</h2>
        <p v-if="coll.leadKey && picked.data[coll.leadKey]" class="lead">{{ picked.data[coll.leadKey] }}</p>
        <!-- eslint-disable-next-line vue/no-v-html -- admin-authored -->
        <div class="prose" v-html="body" />
      </article>
    </div>
  </div>
</template>

<style scoped>
.history { position: fixed; inset: 0 0 0 auto; z-index: 40; display: flex; flex-direction: column; width: min(60rem, 100vw); border-left: var(--b-line); background: var(--c-bg); box-shadow: -16px 0 48px rgb(0 0 0 / 0.4); }
.h-head { display: flex; align-items: center; justify-content: space-between; padding: var(--s-3) var(--s-4); border-bottom: var(--b-line); }
.x { padding: var(--s-1) var(--s-2); border: 0; background: none; color: var(--c-muted); cursor: pointer; }
.x:hover { color: var(--c-text); }
.pad { padding: var(--s-4); }
.muted { color: var(--c-muted); }
.err { color: var(--c-accent); }
.h-body { display: grid; grid-template-columns: 15rem 1fr; flex: 1; min-height: 0; }
.h-list { margin: 0; padding: var(--s-2); overflow-y: auto; list-style: none; border-right: var(--b-line); }
.h-list button { display: grid; gap: 2px; width: 100%; padding: var(--s-2); border: var(--b-width) solid transparent; background: none; color: var(--c-text); text-align: left; cursor: pointer; }
.h-list button:hover { background: var(--c-card); }
.h-list button[aria-current] { border-color: var(--c-line); background: var(--c-card); }
.h-list strong { font-size: var(--t-sm); font-weight: 500; }
.h-view { padding: var(--s-4) var(--s-5) var(--s-8); overflow-y: auto; }
.h-actions { position: sticky; top: calc(-1 * var(--s-4)); display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--s-3); margin: calc(-1 * var(--s-4)) calc(-1 * var(--s-5)) var(--s-4); padding: var(--s-3) var(--s-5); border-bottom: var(--b-line); background: var(--c-bg); }
.h-view h2 { font-size: var(--t-2xl); }
.lead { margin-top: var(--s-2); color: var(--c-muted); font-size: var(--t-lg); }
.h-view .prose { margin-top: var(--s-5); }
@media (max-width: 40rem) { .h-body { grid-template-columns: 1fr; grid-template-rows: auto 1fr; } .h-list { max-height: 12rem; border-right: 0; border-bottom: var(--b-line); } }
</style>
