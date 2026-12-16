<script setup lang="ts">
import type { Session } from '@supabase/supabase-js'
import { tables, type TableDef } from '~/utils/adminSchema'

definePageMeta({ layout: false })
useHead({ title: 'Admin', meta: [{ name: 'robots', content: 'noindex, nofollow' }] })

const sb = useSupabase()
const session = ref<Session | null>(null)
const isAdmin = ref<boolean | null>(null)
const email = ref('')
const password = ref('')
const authError = ref('')

const active = ref<TableDef>(tables[0]!)
const rows = ref<Record<string, unknown>[]>([])
const editing = ref<Record<string, unknown> | null | 'new'>(null)
const loading = ref(false)
const listError = ref('')

async function checkAdmin() {
  if (!sb || !session.value) { isAdmin.value = null; return }
  const { data } = await sb.from('admins').select('user_id').eq('user_id', session.value.user.id).maybeSingle()
  isAdmin.value = !!data
  if (isAdmin.value) load()
}

onMounted(async () => {
  if (!sb) return
  session.value = (await sb.auth.getSession()).data.session
  sb.auth.onAuthStateChange((_e, s) => { session.value = s; checkAdmin() })
  checkAdmin()
})

async function signIn() {
  authError.value = ''
  const { error } = await sb!.auth.signInWithPassword({ email: email.value, password: password.value })
  if (error) authError.value = error.message
  password.value = ''
}
const signOut = () => sb!.auth.signOut()

async function load() {
  loading.value = true
  listError.value = ''
  const d = active.value
  const { data, error } = await sb!.from(d.table).select('*').order(d.order.col, { ascending: d.order.asc, nullsFirst: false })
  loading.value = false
  if (error) { listError.value = error.message; return }
  rows.value = data ?? []
  countToggled()
  editing.value = d.single ? (rows.value[0] ?? 'new') : null
}

const palette = ref(false) // the Palette tab instead of a table
function pick(d: TableDef) { palette.value = false; active.value = d; load() }

async function remove(r: Record<string, unknown>) {
  if (!confirm(`Delete "${r[active.value.title]}"? This cannot be undone.`)) return
  const { error } = await sb!.from(active.value.table).delete().eq('id', r.id as number)
  if (error) listError.value = error.message
  else load()
}

/* Rows under a heading per organisation (Experience), newest group first, like LinkedIn */
const grouped = computed(() => {
  const by = active.value.groupBy
  if (!by) return [{ name: '', rows: rows.value }]
  const m = new Map<string, Record<string, unknown>[]>()
  for (const r of rows.value) {
    const k = String(r[by] ?? '').trim()
    m.set(k, [...(m.get(k) ?? []), r])
  }
  return [...m].map(([name, list]) => ({ name, rows: list }))
})

const editRow = computed(() => (editing.value === 'new' ? null : editing.value))

/* Quick toggle from the list (Highlight), saved straight away. The limit counts
   across every table that shares it (projects and experiences share five slots). */
const toggled = ref(0)
async function countToggled() {
  const t = active.value.toggle
  if (!t) { toggled.value = 0; return }
  let n = 0
  for (const table of t.shared ?? [active.value.table]) {
    const { count } = await sb!.from(table).select('id', { count: 'exact', head: true }).eq(t.key, true)
    n += count ?? 0
  }
  toggled.value = n
}
const atMax = computed(() => !!active.value.toggle?.max && toggled.value >= active.value.toggle.max)
async function flip(r: Record<string, unknown>) {
  const t = active.value.toggle!
  const next = !r[t.key]
  r[t.key] = next // optimistic
  toggled.value += next ? 1 : -1
  const { error } = await sb!.from(active.value.table).update({ [t.key]: next }).eq('id', r.id as number)
  if (error) { r[t.key] = !next; toggled.value += next ? -1 : 1; listError.value = error.message }
}
</script>

<template>
  <div class="admin">
    <!-- Not configured -->
    <div v-if="!sb" class="gate">
      <p class="label accent">Admin</p>
      <h1>Supabase isn't connected</h1>
      <p>Set <code>NUXT_PUBLIC_SUPABASE_URL</code> and <code>NUXT_PUBLIC_SUPABASE_ANON_KEY</code>, then restart. Until then the site shows the bundled seed content. Setup steps are in the README.</p>
      <UiButton to="/" variant="ghost">← Back to site</UiButton>
    </div>

    <!-- Sign in -->
    <form v-else-if="!session" class="gate" @submit.prevent="signIn">
      <p class="label accent">Admin</p>
      <h1 class="display">Sign in</h1>
      <FormField id="email" label="Email"><input id="email" v-model="email" type="email" autocomplete="username" required></FormField>
      <FormField id="password" label="Password"><input id="password" v-model="password" type="password" autocomplete="current-password" required></FormField>
      <p v-if="authError" class="error" role="alert">{{ authError }}</p>
      <UiButton type="submit">Sign in</UiButton>
    </form>

    <!-- Signed in, not an admin -->
    <div v-else-if="isAdmin === false" class="gate">
      <p class="label accent">Admin</p>
      <h1>No access</h1>
      <p>{{ session.user.email }} is signed in but isn't listed in <code>public.admins</code>.</p>
      <UiButton variant="ghost" @click="signOut">Sign out</UiButton>
    </div>

    <!-- Dashboard -->
    <div v-else-if="isAdmin" class="dash">
      <aside class="side">
        <NuxtLink to="/" class="brand"><Wordmark /> <span class="label">admin</span></NuxtLink>
        <nav aria-label="Content">
          <button v-for="d in tables" :key="d.table" :aria-current="d === active && !palette ? 'page' : undefined" @click="pick(d)">{{ d.label }}</button>
          <button class="nav-sep" :aria-current="palette ? 'page' : undefined" @click="palette = true">Palette</button>
        </nav>
        <div class="side-foot">
          <p class="label">{{ session.user.email }}</p>
          <button class="link" @click="signOut">Sign out</button>
        </div>
      </aside>

      <main class="main">
        <AdminPalette v-if="palette" :sb="sb" />
        <p v-if="listError && !palette" class="error" role="alert">{{ listError }}</p>
        <AdminEditor
          v-if="editing && !palette"
          :key="`${active.table}-${editRow?.id ?? 'new'}`"
          :def="active"
          :row="editRow"
          :sb="sb"
          @saved="load"
          @cancel="editing = null"
        />
        <template v-else-if="!palette">
          <header class="list-head">
            <h1>{{ active.label }}</h1>
            <UiButton @click="editing = 'new'">New</UiButton>
          </header>
          <p v-if="loading" class="label">Loading…</p>
          <table v-else class="list">
            <thead v-if="active.toggle">
              <tr>
                <th class="tog">{{ active.toggle.label }}<span v-if="active.toggle.max" class="muted"> {{ toggled }}/{{ active.toggle.max }}</span></th>
                <th colspan="3" />
              </tr>
            </thead>
            <tbody v-for="g in grouped" :key="g.name">
              <tr v-if="g.name" class="group-row">
                <th :colspan="active.toggle ? 4 : 3">{{ g.name }} <span class="muted">· {{ g.rows.length }} {{ g.rows.length === 1 ? 'role' : 'roles' }}</span></th>
              </tr>
              <tr v-for="(r, i) in g.rows" :key="String(r.id)" :class="{ 'is-older': g.name && i > 0 }">
                <td v-if="active.toggle" class="tog">
                  <input
                    type="checkbox"
                    :checked="!!r[active.toggle.key]"
                    :disabled="!r[active.toggle.key] && atMax"
                    :title="!r[active.toggle.key] && atMax ? `All ${active.toggle.max} slots are used${active.toggle.shared ? ' (projects and experiences share them)' : ''}; untick one first` : undefined"
                    :aria-label="`${active.toggle.label}: ${r[active.title]}`"
                    @change="flip(r)"
                  >
                </td>
                <td>
                  <span v-if="active.swatch" class="tag-chip" :style="{ '--tag': String(r[active.swatch]) }">{{ r[active.title] }}</span>
                  <button v-else class="link" @click="editing = r">{{ r[active.title] }}</button>
                  <button v-if="active.swatch" class="link edit-sm" @click="editing = r">Edit</button>
                </td>
                <td class="muted">{{ active.sub ? (active.sub === 'start' ? `${fmtMonth(String(r.start))} → ${fmtMonth(r.end as string | null)}` : r[active.sub]) : '' }}</td>
                <td class="right"><button class="link danger" @click="remove(r)">Delete</button></td>
              </tr>
            </tbody>
            <tbody v-if="!rows.length"><tr><td class="muted">Nothing yet.</td></tr></tbody>
          </table>
        </template>
      </main>
    </div>

    <p v-else class="gate label">Checking access…</p>
  </div>
</template>

<style scoped>
.admin { min-height: 100vh; }
.gate { display: grid; gap: var(--s-4); max-width: 26rem; margin: 0 auto; padding: var(--s-9) var(--gutter); }
.gate h1 { font-size: var(--t-2xl); }
.gate code, .dash code { font-family: var(--f-mono); font-size: 0.875em; }
.error { padding: var(--s-2) var(--s-3); border: var(--b-width) solid var(--c-accent); color: var(--c-accent); font-size: var(--t-sm); }
.dash { display: grid; min-height: 100vh; }
@media (min-width: 52rem) { .dash { grid-template-columns: 14rem 1fr; } }
.side { display: flex; flex-direction: column; gap: var(--s-4); padding: var(--s-4); border-right: var(--b-line); background: var(--c-bg-deep); }
.brand { display: flex; align-items: center; gap: var(--s-2); color: var(--c-text); text-decoration: none; }
.side nav { display: flex; flex-wrap: wrap; gap: var(--s-1); }
@media (min-width: 52rem) { .side nav { flex-direction: column; } }
.side nav button { padding: var(--s-2) var(--s-3); border: var(--b-width) solid transparent; background: none; text-align: left; font-family: var(--f-mono); font-size: var(--t-sm); color: var(--c-muted); cursor: pointer; }
.side nav button:hover { color: var(--c-text); }
.side nav .nav-sep { margin-top: var(--s-3); }
.side nav button[aria-current='page'] { border-color: var(--c-line); background: var(--c-card); color: var(--c-text); }
.side-foot { margin-top: auto; display: grid; gap: var(--s-1); }
.link { padding: 0; border: 0; background: none; color: var(--c-text); text-align: left; cursor: pointer; text-decoration: underline; text-decoration-color: var(--c-line); text-underline-offset: 0.2em; }
.link:hover { color: var(--c-accent); }
.danger { color: var(--c-muted); }
.main { padding: var(--s-4) var(--gutter) var(--s-8); max-width: 52rem; }
.list-head { display: flex; align-items: center; justify-content: space-between; padding-block: var(--s-3) var(--s-4); }
.list-head h1 { font-size: var(--t-xl); }
.list { width: 100%; border-collapse: collapse; border-top: var(--b-line); }
.list td { padding: var(--s-2) var(--s-2); border-bottom: var(--b-line); font-size: var(--t-sm); }
.muted { color: var(--c-muted); }
.right { text-align: right; }
.list th { padding: var(--s-2); border-bottom: var(--b-line); font-family: var(--f-mono); font-size: var(--t-xs); font-weight: 400; text-align: left; text-transform: uppercase; letter-spacing: 0.06em; }
.edit-sm { margin-left: var(--s-3); font-size: var(--t-xs); }
.group-row th { padding-top: var(--s-4); font-family: var(--f-sans); font-size: var(--t-sm); font-weight: 600; text-transform: none; letter-spacing: 0; color: var(--c-text); }
.is-older td:nth-last-child(3) { padding-left: var(--s-5); }
.tog { width: 1%; white-space: nowrap; }
.tog input { width: 1rem; height: 1rem; accent-color: var(--c-accent); cursor: pointer; }
.tog input:disabled { cursor: not-allowed; opacity: 0.4; }
</style>
