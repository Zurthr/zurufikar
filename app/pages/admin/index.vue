<script setup lang="ts">
/*
 * The admin: a sidebar of pages (posts, projects, roles) and site settings, Ctrl+K to jump
 * anywhere, and the page open in the middle. Where you are is kept in the address
 * (?v=posts&id=12), so a reload or the back button lands in the same place.
 */
import type { Session } from '@supabase/supabase-js'
import { tables, type TableDef } from '~/utils/adminSchema'
import { PAGE_COLLECTIONS, ago, needsMigration, pageCollection, pageTitle, type CommandItem, type DraftRow, type PageKind } from '~/utils/adminPages'
import type { PageLink } from '~/utils/editorKit'

definePageMeta({ layout: false })
useHead({ title: 'Admin', meta: [{ name: 'robots', content: 'noindex, nofollow' }] })

const sb = useSupabase()
const route = useRoute()
const router = useRouter()
const session = ref<Session | null>(null)
const isAdmin = ref<boolean | null>(null)
const email = ref('')
const password = ref('')
const authError = ref('')

async function checkAdmin() {
  if (!sb || !session.value) { isAdmin.value = null; return }
  const { data } = await sb.from('admins').select('user_id').eq('user_id', session.value.user.id).maybeSingle()
  isAdmin.value = !!data
  if (isAdmin.value) loadPages()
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

/* ── Where we are ── */
const view = computed(() => String(route.query.v ?? 'home'))
const idParam = computed(() => (route.query.id === undefined ? null : String(route.query.id)))
const coll = computed(() => pageCollection(view.value))
const pageId = computed(() => (coll.value && idParam.value && idParam.value !== 'new' ? Number(idParam.value) : null))
const go = (v: string, id?: number | string) => router.push({ query: id === undefined ? { v } : { v, id: String(id) } })
const SIMPLE = tables.filter((d) => !pageCollection(d.table))

/* ── Pages and drafts, for the sidebar, lists and Ctrl+K ── */
const pageRows = reactive<Record<PageKind, Record<string, unknown>[]>>({ posts: [], projects: [], experiences: [] })
const drafts = ref<DraftRow[]>([])
const pagesError = ref('')
async function loadDrafts() {
  const { data, error } = await sb!.from('drafts').select('*').order('updated_at', { ascending: false })
  if (error) { pagesError.value = needsMigration(error.message) ? 'The page editor needs the pages migration: run supabase/migrations/2026-12-20-pages.sql in the Supabase SQL Editor.' : error.message; return }
  drafts.value = (data as DraftRow[]) ?? []
}
async function loadPages() {
  pagesError.value = ''
  await Promise.all([
    ...PAGE_COLLECTIONS.map(async (c) => {
      const { data, error } = await sb!.from(c.def.table).select('*').order(c.def.order.col, { ascending: c.def.order.asc, nullsFirst: false })
      if (error) pagesError.value = error.message
      else pageRows[c.key] = (data ?? []) as Record<string, unknown>[]
    }),
    loadDrafts(),
  ])
}
let draftTimer: ReturnType<typeof setTimeout> | undefined
function draftsChanged() { clearTimeout(draftTimer); draftTimer = setTimeout(loadDrafts, 400) }

const draftsOf = (k: PageKind) => drafts.value.filter((d) => d.collection === k)
const editedIds = computed(() => new Set(drafts.value.map((d) => `${d.collection}:${d.row_id}`)))

/** The sidebar list under each kind: new drafts first, then the most recently edited */
function treeOf(k: PageKind) {
  const c = pageCollection(k)!
  const fresh = draftsOf(k).filter((d) => d.row_id < 0).map((d) => ({ id: d.row_id, title: pageTitle(c, d.data), icon: d.data.icon as string | null, isNew: true, edited: true, at: d.updated_at }))
  const saved = pageRows[k].map((r) => {
    const d = drafts.value.find((x) => x.collection === k && x.row_id === r.id)
    return { id: Number(r.id), title: pageTitle(c, d ? { ...r, ...d.data } : r), icon: (d?.data.icon ?? r.icon) as string | null, isNew: false, edited: !!d, at: d?.updated_at ?? String(r.updated_at ?? '') }
  })
  return [...fresh, ...saved]
}
const open = reactive<Record<string, boolean>>({ posts: true, projects: false, experiences: false })
const showAll = reactive<Record<string, boolean>>({})

function newPage(k: PageKind) { open[k] = true; go(k, -Date.now()) }
function onPublished(id: number) {
  loadPages()
  if (pageId.value !== null && pageId.value < 0) router.replace({ query: { v: view.value, id: String(id) } })
}
function onDeleted() { loadPages(); go(view.value) }

/* Other pages, for "@" links in the editor */
const pageLinks = computed<PageLink[]>(() => [
  ...pageRows.posts.filter((r) => r.slug).map((r) => ({ title: String(r.title), href: `/blog/${r.slug}`, kind: 'Post', icon: r.icon as string | null })),
  ...pageRows.projects.filter((r) => r.slug).map((r) => ({ title: String(r.title), href: `/work/${r.slug}`, kind: 'Project', icon: r.icon as string | null })),
  ...pageRows.experiences.filter((r) => r.slug).map((r) => ({ title: `${r.role}, ${r.organisation}`, href: `/experience/${r.slug}`, kind: 'Role', icon: r.icon as string | null })),
])

/* ── Home: what you were working on ── */
const recent = computed(() => PAGE_COLLECTIONS.flatMap((c) => treeOf(c.key).map((p) => ({ ...p, c })))
  .filter((p) => p.at).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 8))
const unpublished = computed(() => PAGE_COLLECTIONS.flatMap((c) => treeOf(c.key).filter((p) => p.edited).map((p) => ({ ...p, c }))))

/* ── Ctrl+K ── */
const cmdOpen = ref(false)
const commands = computed<CommandItem[]>(() => [
  ...PAGE_COLLECTIONS.map((c): CommandItem => ({ id: `new-${c.key}`, title: `New ${c.one}`, icon: '+', group: 'Actions', keywords: `create add ${c.label}`, run: () => newPage(c.key) })),
  ...PAGE_COLLECTIONS.flatMap((c) => treeOf(c.key).map((p): CommandItem => ({
    id: `${c.key}-${p.id}`, title: p.title, sub: `${c.label}${p.isNew ? ' · draft' : p.edited ? ' · edited' : ''}`, icon: p.icon || c.icon, group: 'Pages', run: () => go(c.key, p.id),
  }))),
  ...PAGE_COLLECTIONS.map((c): CommandItem => ({ id: `go-${c.key}`, title: `All ${c.label.toLowerCase()}`, icon: '≡', group: 'Go to', run: () => go(c.key) })),
  ...SIMPLE.map((d): CommandItem => ({ id: `go-${d.table}`, title: d.label, icon: '⚙', group: 'Go to', run: () => go(d.table) })),
  { id: 'go-library', title: 'Media library', icon: '▦', group: 'Go to', keywords: 'files images uploads', run: () => go('library') },
  { id: 'go-palette', title: 'Palette', icon: '◐', group: 'Go to', keywords: 'colours theme', run: () => go('palette') },
  { id: 'go-home', title: 'Home', icon: '⌂', group: 'Go to', run: () => go('home') },
  { id: 'site', title: 'View the site', icon: '↗', group: 'Go to', run: () => window.open('/', '_blank') },
])
function onKey(e: KeyboardEvent) {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && isAdmin.value) {
    // inside the editor Ctrl+K is the link button only when text is selected
    if ((e.target as HTMLElement).closest?.('.ProseMirror') && window.getSelection()?.toString()) return
    e.preventDefault()
    cmdOpen.value = !cmdOpen.value
  }
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
const mac = ref(false)
onMounted(() => { mac.value = /Mac|iPhone|iPad/.test(navigator.platform) })

/* ── The smaller tables: a list and a form, as before ── */
const simple = computed<TableDef | null>(() => SIMPLE.find((d) => d.table === view.value) ?? null)
const rows = ref<Record<string, unknown>[]>([])
const loading = ref(false)
const listError = ref('')
async function loadSimple() {
  const d = simple.value
  if (!d || !sb || !isAdmin.value) return
  loading.value = true
  listError.value = ''
  const { data, error } = await sb.from(d.table).select('*').order(d.order.col, { ascending: d.order.asc, nullsFirst: false })
  loading.value = false
  if (error) { listError.value = error.message; return }
  rows.value = data ?? []
}
watch([simple, isAdmin], loadSimple, { immediate: true })
const editRow = computed(() => {
  const d = simple.value
  if (!d) return undefined
  if (d.single) return rows.value[0] ?? null
  if (idParam.value === null) return undefined
  if (idParam.value === 'new') return null
  return rows.value.find((r) => String(r.id) === idParam.value) ?? undefined
})
async function removeRow(r: Record<string, unknown>) {
  if (!confirm(`Delete "${r[simple.value!.title]}"? This cannot be undone.`)) return
  const { error } = await sb!.from(simple.value!.table).delete().eq('id', r.id as number)
  if (error) listError.value = error.message
  else loadSimple()
}
function savedSimple() { loadSimple(); if (!simple.value?.single) go(view.value) }

const navOpen = ref(false) // phones: the sidebar folds away
watch(() => route.fullPath, () => { navOpen.value = false })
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

    <!-- Workspace -->
    <div v-else-if="isAdmin" class="dash">
      <aside class="side" :class="{ open: navOpen }">
        <div class="side-top">
          <NuxtLink to="/" class="brand"><Wordmark /> <span class="label">admin</span></NuxtLink>
          <button type="button" class="menu-btn" :aria-expanded="navOpen" aria-label="Menu" @click="navOpen = !navOpen">☰</button>
        </div>
        <button type="button" class="search" @click="cmdOpen = true">
          <span>Search and go</span><kbd>{{ mac ? '⌘' : 'Ctrl' }} K</kbd>
        </button>

        <nav class="tree" aria-label="Pages">
          <button type="button" class="row" :aria-current="view === 'home' ? 'page' : undefined" @click="go('home')"><span class="ico">⌂</span> Home</button>
          <p class="sec label">Pages</p>
          <div v-for="c in PAGE_COLLECTIONS" :key="c.key" class="branch">
            <div class="row-wrap">
              <button type="button" class="caret" :aria-expanded="open[c.key]" :aria-label="`${open[c.key] ? 'Fold' : 'Unfold'} ${c.label}`" @click="open[c.key] = !open[c.key]">▸</button>
              <button type="button" class="row" :aria-current="view === c.key && pageId === null ? 'page' : undefined" @click="go(c.key)">
                {{ c.label }} <span class="n">{{ pageRows[c.key].length }}</span>
              </button>
              <button type="button" class="add" :aria-label="`New ${c.one}`" :title="`New ${c.one}`" @click="newPage(c.key)">+</button>
            </div>
            <ul v-if="open[c.key]" class="leaves">
              <li v-for="p in (showAll[c.key] ? treeOf(c.key) : treeOf(c.key).slice(0, 8))" :key="p.id">
                <button type="button" class="row leaf" :aria-current="view === c.key && pageId === p.id ? 'page' : undefined" @click="go(c.key, p.id)">
                  <span class="ico">{{ p.icon || c.icon }}</span>
                  <span class="t">{{ p.title }}</span>
                  <span v-if="p.isNew" class="dot new" title="Not published yet" />
                  <span v-else-if="p.edited" class="dot" title="Unpublished changes" />
                </button>
              </li>
              <li v-if="treeOf(c.key).length > 8">
                <button type="button" class="row leaf more" @click="showAll[c.key] = !showAll[c.key]">{{ showAll[c.key] ? 'Show fewer' : `${treeOf(c.key).length - 8} more` }}</button>
              </li>
            </ul>
          </div>

          <p class="sec label">Site</p>
          <button v-for="d in SIMPLE" :key="d.table" type="button" class="row" :aria-current="view === d.table ? 'page' : undefined" @click="go(d.table)">{{ d.label }}</button>
          <button type="button" class="row" :aria-current="view === 'library' ? 'page' : undefined" @click="go('library')">Media library</button>
          <button type="button" class="row" :aria-current="view === 'palette' ? 'page' : undefined" @click="go('palette')">Palette</button>
        </nav>

        <div class="side-foot">
          <a href="/" target="_blank" class="label">View site ↗</a>
          <p class="label muted">{{ session.user.email }}</p>
          <button class="link" @click="signOut">Sign out</button>
        </div>
      </aside>

      <main class="main">
        <p v-if="pagesError" class="error banner" role="alert">{{ pagesError }}</p>

        <!-- a page -->
        <AdminPage
          v-if="coll && pageId !== null"
          :key="`${coll.key}-${pageId}`"
          :coll="coll"
          :id="pageId"
          :sb="sb"
          :pages="pageLinks"
          @published="onPublished"
          @deleted="onDeleted"
          @changed="draftsChanged"
        />

        <!-- all pages of a kind -->
        <AdminCollection
          v-else-if="coll"
          :coll="coll"
          :rows="pageRows[coll.key]"
          :drafts="draftsOf(coll.key)"
          :sb="sb"
          @open="go(coll.key, $event)"
          @new="newPage(coll.key)"
          @changed="loadPages"
        />

        <AdminLibrary v-else-if="view === 'library'" :sb="sb" />
        <div v-else-if="view === 'palette'" class="pad"><AdminPalette :sb="sb" /></div>

        <!-- smaller tables -->
        <div v-else-if="simple" class="pad narrow">
          <p v-if="listError" class="error" role="alert">{{ listError }}</p>
          <AdminEditor
            v-if="editRow !== undefined"
            :key="`${simple.table}-${editRow?.id ?? 'new'}`"
            :def="simple"
            :row="editRow"
            :sb="sb"
            @saved="savedSimple"
            @cancel="go(simple.table)"
          />
          <template v-else>
            <header class="list-head">
              <h1>{{ simple.label }}</h1>
              <UiButton @click="go(simple.table, 'new')">New</UiButton>
            </header>
            <p v-if="loading" class="label">Loading…</p>
            <table v-else class="list">
              <tbody>
                <tr v-for="r in rows" :key="String(r.id)">
                  <td>
                    <span v-if="simple.swatch" class="tag-chip" :style="{ '--tag': String(r[simple.swatch]) }">{{ r[simple.title] }}</span>
                    <button v-else class="link" @click="go(simple.table, String(r.id))">{{ r[simple.title] }}</button>
                    <button v-if="simple.swatch" class="link edit-sm" @click="go(simple.table, String(r.id))">Edit</button>
                  </td>
                  <td class="muted">{{ simple.sub ? r[simple.sub] : '' }}</td>
                  <td class="right"><button class="link danger" @click="removeRow(r)">Delete</button></td>
                </tr>
                <tr v-if="!rows.length"><td class="muted">Nothing yet.</td></tr>
              </tbody>
            </table>
          </template>
        </div>

        <!-- home -->
        <section v-else class="home pad">
          <h1>Welcome back</h1>
          <div class="quick">
            <button v-for="c in PAGE_COLLECTIONS" :key="c.key" type="button" class="quick-btn" @click="newPage(c.key)">
              <span class="ico">{{ c.icon }}</span> New {{ c.one }}
            </button>
          </div>
          <template v-if="unpublished.length">
            <h2 class="label">Not published yet</h2>
            <ul class="cards">
              <li v-for="p in unpublished" :key="`${p.c.key}-${p.id}`">
                <button type="button" @click="go(p.c.key, p.id)">
                  <span class="ico">{{ p.icon || p.c.icon }}</span>
                  <span class="t">{{ p.title }}</span>
                  <span class="label muted">{{ p.isNew ? `New ${p.c.one}` : 'Edited' }} · {{ ago(p.at) }}</span>
                </button>
              </li>
            </ul>
          </template>
          <h2 class="label">Recently edited</h2>
          <ul class="cards">
            <li v-for="p in recent" :key="`${p.c.key}-${p.id}`">
              <button type="button" @click="go(p.c.key, p.id)">
                <span class="ico">{{ p.icon || p.c.icon }}</span>
                <span class="t">{{ p.title }}</span>
                <span class="label muted">{{ p.c.label }} · {{ ago(p.at) }}<template v-if="editedIds.has(`${p.c.key}:${p.id}`)"> · edited</template></span>
              </button>
            </li>
          </ul>
          <p class="tip label">Tip: {{ mac ? '⌘' : 'Ctrl' }}+K jumps to any page. In a page, type / for blocks and @ to link another page.</p>
        </section>
      </main>

      <AdminCommand v-model="cmdOpen" :items="commands" />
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
.banner { margin: var(--s-3) var(--s-4) 0; }
.dash { display: grid; min-height: 100vh; }
@media (min-width: 52rem) { .dash { grid-template-columns: 16rem minmax(0, 1fr); } }

.side { display: flex; flex-direction: column; gap: var(--s-3); padding: var(--s-3); border-right: var(--b-line); background: var(--c-bg-deep); }
@media (min-width: 52rem) { .side { position: sticky; top: 0; height: 100vh; overflow-y: auto; } }
.side-top { display: flex; align-items: center; justify-content: space-between; }
.brand { display: flex; align-items: center; gap: var(--s-2); color: var(--c-text); text-decoration: none; }
.menu-btn { display: none; padding: var(--s-1) var(--s-2); border: var(--b-line); background: none; color: var(--c-text); cursor: pointer; }
@media (max-width: 51.99rem) {
  .menu-btn { display: block; }
  .side:not(.open) > :not(.side-top) { display: none; }
}
.search { display: flex; align-items: center; justify-content: space-between; gap: var(--s-2); padding: var(--s-2) var(--s-3); border: var(--b-line); background: var(--c-bg); color: var(--c-muted); font-size: var(--t-sm); cursor: pointer; }
.search:hover { color: var(--c-text); border-color: var(--c-muted); }
kbd { padding: 0 var(--s-1); border: var(--b-line); font-family: var(--f-mono); font-size: var(--t-xs); }

.tree { display: grid; gap: 1px; }
.sec { margin: var(--s-3) 0 var(--s-1); padding-left: var(--s-2); color: var(--c-line); }
.row { display: flex; align-items: center; gap: var(--s-2); width: 100%; min-width: 0; padding: var(--s-1) var(--s-2); border: 0; background: none; color: var(--c-muted); font-size: var(--t-sm); text-align: left; cursor: pointer; }
.row:hover { background: var(--c-card); color: var(--c-text); }
.row[aria-current='page'] { background: var(--c-card); color: var(--c-text); }
.row-wrap { display: flex; align-items: center; }
.row-wrap .row { flex: 1; }
.caret, .add { flex: none; width: 1.5rem; height: 1.75rem; padding: 0; border: 0; background: none; color: var(--c-line); cursor: pointer; }
.caret { transition: transform var(--d-fast); }
.caret[aria-expanded='true'] { transform: rotate(90deg); }
.caret:hover, .add:hover { color: var(--c-text); }
.add { opacity: 0; }
.row-wrap:hover .add, .add:focus-visible { opacity: 1; }
.n { margin-left: auto; color: var(--c-line); font-family: var(--f-mono); font-size: var(--t-xs); }
.leaves { margin: 0 0 var(--s-1); padding: 0 0 0 var(--s-4); list-style: none; }
.leaf { font-size: var(--t-xs); }
.leaf .t { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.leaf.more { color: var(--c-line); }
.ico { flex: none; width: 1.25rem; text-align: center; }
.dot { flex: none; width: 6px; height: 6px; margin-left: auto; background: var(--c-accent); }
.dot.new { background: none; border: 1px solid var(--c-accent); }
.side-foot { margin-top: auto; display: grid; gap: var(--s-1); padding-top: var(--s-3); }
.side-foot a { color: var(--c-muted); text-decoration: none; }
.side-foot a:hover { color: var(--c-text); }
.muted { color: var(--c-muted); }
.link { padding: 0; border: 0; background: none; color: var(--c-text); text-align: left; cursor: pointer; text-decoration: underline; text-decoration-color: var(--c-line); text-underline-offset: 0.2em; }
.link:hover { color: var(--c-accent); }
.danger { color: var(--c-muted); }

.main { min-width: 0; }
.pad { padding: var(--s-4) var(--gutter) var(--s-8); }
.narrow { max-width: 52rem; }
.list-head { display: flex; align-items: center; justify-content: space-between; padding-block: var(--s-3) var(--s-4); }
.list-head h1 { font-size: var(--t-xl); }
.list { width: 100%; border-collapse: collapse; border-top: var(--b-line); }
.list td { padding: var(--s-2); border-bottom: var(--b-line); font-size: var(--t-sm); }
.right { text-align: right; }
.edit-sm { margin-left: var(--s-3); font-size: var(--t-xs); }

.home { max-width: 52rem; }
.home h1 { padding-block: var(--s-3) var(--s-4); font-size: var(--t-xl); }
.home h2 { margin: var(--s-6) 0 var(--s-2); color: var(--c-muted); }
.quick { display: flex; flex-wrap: wrap; gap: var(--s-2); }
.quick-btn { display: flex; align-items: center; gap: var(--s-2); padding: var(--s-3) var(--s-4); border: var(--b-line); background: var(--c-card); color: var(--c-text); font-size: var(--t-sm); cursor: pointer; }
.quick-btn:hover { border-color: var(--c-accent); }
.cards { display: grid; gap: 1px; margin: 0; padding: 0; list-style: none; border-top: var(--b-line); }
.cards button { display: flex; align-items: center; gap: var(--s-3); width: 100%; padding: var(--s-2); border: 0; border-bottom: var(--b-line); background: none; color: var(--c-text); text-align: left; cursor: pointer; }
.cards button:hover { background: var(--c-card); }
.cards .t { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: var(--t-sm); }
.tip { margin-top: var(--s-6); color: var(--c-line); }
</style>
