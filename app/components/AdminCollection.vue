<script setup lang="ts">
/*
 * All the pages of one kind as a table: search, filter by state, sort, and the Highlight
 * ticks. New drafts (not published yet) are listed with the rest.
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { ago, pageTitle, type DraftRow, type PageCollection } from '~/utils/adminPages'

const props = defineProps<{ coll: PageCollection; rows: Record<string, unknown>[]; drafts: DraftRow[]; sb: SupabaseClient }>()
const emit = defineEmits<{ open: [id: number]; new: []; changed: [] }>()

type Item = { id: number; row: Record<string, unknown>; draft: DraftRow | null; state: 'live' | 'draft' | 'new' | 'scheduled'; edited: boolean; updated: string }
const today = new Date().toISOString().slice(0, 10)

const items = computed<Item[]>(() => {
  const byRow = new Map(props.drafts.map((d) => [d.row_id, d]))
  const saved = props.rows.map((r): Item => {
    const id = Number(r.id)
    const draft = byRow.get(id) ?? null
    const published = !props.coll.hasStatus || r.status === 'published'
    const state = !published ? 'draft' : props.coll.hasStatus && String(r.published_at ?? '') > today ? 'scheduled' : 'live'
    const updated = [String(r.updated_at ?? ''), draft?.updated_at ?? ''].sort().at(-1)!
    return { id, row: draft ? { ...r, ...draft.data } : r, draft, state, edited: !!draft, updated }
  })
  const fresh = props.drafts.filter((d) => d.row_id < 0).map((d): Item => ({ id: d.row_id, row: d.data, draft: d, state: 'new', edited: true, updated: d.updated_at }))
  return [...fresh, ...saved]
})

const q = ref('')
const filter = ref<'all' | 'live' | 'draft' | 'edited'>('all')
const sort = ref<'updated' | 'title' | 'natural'>('natural')
const shown = computed(() => {
  const needle = q.value.trim().toLowerCase()
  let list = items.value.filter((it) => {
    if (filter.value === 'live' && !['live', 'scheduled'].includes(it.state)) return false
    if (filter.value === 'draft' && !['draft', 'new'].includes(it.state)) return false
    if (filter.value === 'edited' && !it.edited) return false
    if (!needle) return true
    return [pageTitle(props.coll, it.row), it.row.slug, it.row.organisation, ...((it.row.tags as string[]) ?? []), ...((it.row.stack as string[]) ?? [])]
      .some((v) => String(v ?? '').toLowerCase().includes(needle))
  })
  if (sort.value === 'updated') list = [...list].sort((a, b) => b.updated.localeCompare(a.updated))
  if (sort.value === 'title') list = [...list].sort((a, b) => pageTitle(props.coll, a.row).localeCompare(pageTitle(props.coll, b.row)))
  return list
})
const counts = computed(() => ({
  all: items.value.length,
  live: items.value.filter((i) => ['live', 'scheduled'].includes(i.state)).length,
  draft: items.value.filter((i) => ['draft', 'new'].includes(i.state)).length,
  edited: items.value.filter((i) => i.edited).length,
}))
const STATE = { live: 'Live', draft: 'Draft', new: 'New draft', scheduled: 'Scheduled' }

/* Highlight: five slots shared by projects and experiences, ticked straight from the list */
const toggle = computed(() => props.coll.def.toggle)
const toggled = ref(0)
const toggleError = ref('')
async function countToggled() {
  const t = toggle.value
  if (!t) return
  let n = 0
  for (const table of t.shared ?? [props.coll.def.table]) {
    const { count } = await props.sb.from(table).select('id', { count: 'exact', head: true }).eq(t.key, true)
    n += count ?? 0
  }
  toggled.value = n
}
watch(() => props.rows, countToggled, { immediate: true })
const atMax = computed(() => !!toggle.value?.max && toggled.value >= toggle.value.max)
async function flip(it: Item) {
  const t = toggle.value!
  const r = props.rows.find((x) => Number(x.id) === it.id)
  if (!r) return
  const next = !r[t.key]
  r[t.key] = next
  toggled.value += next ? 1 : -1
  const { error } = await props.sb.from(props.coll.def.table).update({ [t.key]: next }).eq('id', it.id)
  if (error) { r[t.key] = !next; toggled.value += next ? -1 : 1; toggleError.value = error.message }
  else emit('changed')
}

const when = (it: Item) => {
  const r = it.row
  if (props.coll.key === 'posts') return r.published_at ? fmtDate(String(r.published_at)) : '—'
  if (props.coll.key === 'projects') return r.year ? String(r.year) : '—'
  return r.start ? `${fmtMonth(String(r.start))} → ${fmtMonth((r.end as string | null) ?? null)}` : '—'
}
</script>

<template>
  <section class="coll">
    <header class="coll-head">
      <h1>{{ coll.label }}</h1>
      <UiButton type="button" @click="emit('new')">New {{ coll.one }}</UiButton>
    </header>

    <div class="tools">
      <input v-model="q" type="search" :placeholder="`Search ${coll.label.toLowerCase()}`" :aria-label="`Search ${coll.label.toLowerCase()}`">
      <div class="chips" role="group" aria-label="Show">
        <button v-for="f in (['all', 'live', 'draft', 'edited'] as const)" :key="f" type="button" :aria-pressed="filter === f" @click="filter = f">
          {{ f === 'all' ? 'All' : f === 'live' ? 'Live' : f === 'draft' ? 'Drafts' : 'Unpublished changes' }} <span class="n">{{ counts[f] }}</span>
        </button>
      </div>
      <select v-model="sort" aria-label="Sort">
        <option value="natural">{{ coll.key === 'posts' ? 'Newest first' : coll.key === 'projects' ? 'Site order' : 'Newest role first' }}</option>
        <option value="updated">Recently edited</option>
        <option value="title">A to Z</option>
      </select>
    </div>
    <p v-if="toggleError" class="error" role="alert">{{ toggleError }}</p>

    <table class="list">
      <thead>
        <tr>
          <th v-if="toggle" class="tog">{{ toggle.label }} <span class="muted">{{ toggled }}/{{ toggle.max }}</span></th>
          <th>{{ coll.key === 'experiences' ? 'Role' : 'Title' }}</th>
          <th>State</th>
          <th>{{ coll.key === 'posts' ? 'Date' : coll.key === 'projects' ? 'Year' : 'When' }}</th>
          <th class="right">Edited</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="it in shown" :key="it.id" class="row" @click="emit('open', it.id)">
          <td v-if="toggle" class="tog" @click.stop>
            <input
              v-if="it.id > 0"
              type="checkbox"
              :checked="!!it.row[toggle.key]"
              :disabled="!it.row[toggle.key] && atMax"
              :title="!it.row[toggle.key] && atMax ? `All ${toggle.max} slots are used (projects and experiences share them); untick one first` : undefined"
              :aria-label="`${toggle.label}: ${pageTitle(coll, it.row)}`"
              @change="flip(it)"
            >
          </td>
          <td class="title-cell">
            <button type="button" class="open" @click.stop="emit('open', it.id)">
              <span class="ico" aria-hidden="true">{{ it.row.icon || coll.icon }}</span>
              <span class="t">{{ pageTitle(coll, it.row) }}</span>
            </button>
            <span v-if="coll.key === 'posts' && (it.row.tags as string[])?.length" class="sub">{{ (it.row.tags as string[]).join(' · ') }}</span>
          </td>
          <td>
            <span class="pill" :class="`is-${it.state}`">{{ STATE[it.state] }}</span>
            <span v-if="it.edited && it.state !== 'new'" class="pill is-edited" title="Has changes that aren't published">Edited</span>
          </td>
          <td class="muted">{{ when(it) }}</td>
          <td class="muted right">{{ ago(it.updated) }}</td>
        </tr>
        <tr v-if="!shown.length"><td :colspan="toggle ? 5 : 4" class="muted empty">{{ q || filter !== 'all' ? 'Nothing matches.' : `No ${coll.label.toLowerCase()} yet.` }}</td></tr>
      </tbody>
    </table>
  </section>
</template>

<style scoped>
.coll { max-width: 64rem; padding: var(--s-4) var(--gutter) var(--s-8); }
.coll-head { display: flex; align-items: center; justify-content: space-between; gap: var(--s-3); padding-block: var(--s-3) var(--s-4); }
.coll-head h1 { font-size: var(--t-xl); }
.tools { display: flex; flex-wrap: wrap; align-items: center; gap: var(--s-2) var(--s-3); margin-bottom: var(--s-3); }
.tools input { flex: 1; min-width: 12rem; max-width: 20rem; padding: var(--s-2) var(--s-3); border: var(--b-line); background: var(--c-bg-deep); font-size: var(--t-sm); }
.tools select { width: auto; padding: var(--s-2); border: var(--b-line); background: var(--c-bg-deep); font-size: var(--t-sm); }
.chips { display: flex; flex-wrap: wrap; gap: var(--s-1); }
.chips button { padding: var(--s-1) var(--s-2); border: var(--b-line); background: none; color: var(--c-muted); font-family: var(--f-mono); font-size: var(--t-xs); cursor: pointer; }
.chips button[aria-pressed='true'] { border-color: var(--c-text); color: var(--c-text); }
.n { color: var(--c-line); margin-left: 2px; }
.error { padding: var(--s-2) var(--s-3); border: var(--b-width) solid var(--c-accent); color: var(--c-accent); font-size: var(--t-sm); }
.list { width: 100%; border-collapse: collapse; border-top: var(--b-line); }
.list th { padding: var(--s-2); border-bottom: var(--b-line); font-family: var(--f-mono); font-size: var(--t-xs); font-weight: 400; text-align: left; text-transform: uppercase; letter-spacing: 0.06em; color: var(--c-muted); }
.list td { padding: var(--s-2); border-bottom: var(--b-line); font-size: var(--t-sm); vertical-align: middle; }
.row { cursor: pointer; }
.row:hover { background: var(--c-card); }
.title-cell { min-width: 14rem; }
.open { display: flex; align-items: center; gap: var(--s-2); padding: 0; border: 0; background: none; color: var(--c-text); text-align: left; cursor: pointer; }
.open:hover .t { text-decoration: underline; text-underline-offset: 0.2em; }
.ico { flex: none; width: 1.5rem; text-align: center; }
.sub { display: block; margin: 2px 0 0 2rem; color: var(--c-muted); font-size: var(--t-xs); }
.pill { display: inline-block; padding: 1px var(--s-2); border: var(--b-line); font-family: var(--f-mono); font-size: var(--t-xs); white-space: nowrap; }
.pill.is-live { border-color: #3ecf8e; color: #3ecf8e; }
.pill.is-scheduled { border-color: #4fa3ff; color: #4fa3ff; }
.pill.is-draft, .pill.is-new { color: var(--c-muted); }
.pill.is-edited { margin-left: var(--s-1); border-color: var(--c-accent); color: var(--c-accent); }
.muted { color: var(--c-muted); }
.right { text-align: right; white-space: nowrap; }
.tog { width: 1%; white-space: nowrap; }
.tog input { width: 1rem; height: 1rem; accent-color: var(--c-accent); cursor: pointer; }
.tog input:disabled { cursor: not-allowed; opacity: 0.4; }
.empty { padding: var(--s-5) var(--s-2); }
@media (max-width: 40rem) { .list th:nth-last-child(-n+2), .list td:nth-last-child(-n+2) { display: none; } }
</style>
