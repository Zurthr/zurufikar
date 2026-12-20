<script setup lang="ts">
/*
 * A post, project or role as one page, the way it reads: cover, icon, title, summary, its
 * properties, then the body in the block editor. Every change is kept as a draft within a
 * second (the drafts table, admin only), so nothing is lost and nothing goes live until
 * Publish / Update. Each publish keeps a copy in the page's history.
 *
 * id > 0 is a saved row. id < 0 is a new page that so far exists only as a draft.
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { marked } from 'marked'
import { renderDoc } from '~~/shared/pageDoc'
import type { MediaItem, PageDoc } from '~~/shared/types'
import { ago, needsMigration, pageTitle, type PageCollection } from '~/utils/adminPages'
import type { PageLink } from '~/utils/editorKit'

const props = defineProps<{ coll: PageCollection; id: number; sb: SupabaseClient; pages: PageLink[] }>()
const emit = defineEmits<{ published: [id: number]; deleted: []; changed: [] }>()

const def = props.coll.def
const site = useRuntimeConfig().public.siteUrl.replace(/\/$/, '')
const today = () => new Date().toISOString().slice(0, 10)

/* ── Loading ── */
const loading = ref(true)
const loadError = ref('')
const live = ref<Record<string, unknown> | null>(null)
const form = reactive<Record<string, unknown>>({})
const baseline = ref('') // the live row, as the form would save it: to tell whether anything changed
const draftAt = ref<string | null>(null)
const editorKey = ref(0) // bumped to restart the editor with other content (discard, restore)
const legacyHtml = ref('')
const restored = ref(false)
let watching = false

const migrationHelp = 'Run supabase/migrations/2026-12-20-pages.sql in the Supabase SQL Editor: the page editor needs its drafts table and new columns.'

function fill(data: Record<string, unknown> | null) {
  watching = false
  for (const k of Object.keys(form)) delete form[k]
  Object.assign(form, formFrom(def, data))
  legacyHtml.value = !form.body_json && form.body ? marked.parse(String(form.body), { async: false }) as string : ''
  editorKey.value++
  nextTick(() => { watching = true })
}

async function load() {
  loading.value = true
  loadError.value = ''
  const [rowRes, draftRes] = await Promise.all([
    props.id > 0 ? props.sb.from(def.table).select('*').eq('id', props.id).maybeSingle() : Promise.resolve({ data: null, error: null }),
    props.sb.from('drafts').select('data, updated_at').eq('collection', props.coll.key).eq('row_id', props.id).maybeSingle(),
  ])
  loading.value = false
  const err = rowRes.error?.message ?? draftRes.error?.message
  if (err) { loadError.value = needsMigration(err) ? migrationHelp : err; return }
  if (props.id > 0 && !rowRes.data) { loadError.value = 'This page no longer exists.'; return }
  live.value = rowRes.data as Record<string, unknown> | null
  baseline.value = JSON.stringify(payloadFrom(def, formFrom(def, live.value)))
  draftAt.value = (draftRes.data?.updated_at as string | undefined) ?? null
  fill((draftRes.data?.data as Record<string, unknown> | undefined) ?? live.value)
  dirty.value = !!draftRes.data && JSON.stringify(payloadFrom(def, form)) !== baseline.value
  // a new page is listed in the sidebar from the start, as a draft
  if (props.id < 0 && !draftRes.data) saveDraft()
}
onMounted(load)

/* ── Autosave to drafts ── */
const dirty = ref(false) // differs from what's live
const saveState = ref<'idle' | 'waiting' | 'saving' | 'saved' | 'error'>('idle')
const saveError = ref('')
let timer: ReturnType<typeof setTimeout> | undefined

watch(form, () => {
  if (!watching) return
  saveState.value = 'waiting'
  clearTimeout(timer)
  timer = setTimeout(saveDraft, 900)
}, { deep: true })

async function saveDraft() {
  clearTimeout(timer)
  timer = undefined
  const p = payloadFrom(def, form)
  const same = props.id > 0 && JSON.stringify(p) === baseline.value
  dirty.value = !same
  saveState.value = 'saving'
  const q = same
    ? props.sb.from('drafts').delete().eq('collection', props.coll.key).eq('row_id', props.id)
    : props.sb.from('drafts').upsert({ collection: props.coll.key, row_id: props.id, data: p, updated_at: new Date().toISOString() })
  const { error } = await q
  if (error) { saveState.value = 'error'; saveError.value = needsMigration(error.message) ? migrationHelp : error.message; return }
  saveState.value = 'saved'
  saveError.value = ''
  draftAt.value = same ? null : new Date().toISOString()
  emit('changed')
}
// leaving the page with a change still waiting: save it on the way out
onBeforeUnmount(() => { if (timer) saveDraft() })
function beforeUnload(e: BeforeUnloadEvent) { if (timer || saveState.value === 'saving') e.preventDefault() }
onMounted(() => window.addEventListener('beforeunload', beforeUnload))
onBeforeUnmount(() => window.removeEventListener('beforeunload', beforeUnload))

const status = computed(() => {
  if (saveState.value === 'error') return 'Not saved'
  if (saveState.value === 'waiting' || saveState.value === 'saving') return 'Saving…'
  if (!live.value) return draftAt.value ? `Draft · saved ${ago(draftAt.value)}` : 'Draft'
  if (dirty.value) return `Unpublished changes · saved ${ago(draftAt.value)}`
  return props.coll.hasStatus && live.value.status !== 'published' ? 'Draft · not on the site' : `Live · updated ${ago(live.value.updated_at as string)}`
})
// keep "saved 2m ago" fresh
const tick = ref(0)
let ticker: ReturnType<typeof setInterval>
onMounted(() => { ticker = setInterval(() => tick.value++, 30000) })
onBeforeUnmount(() => clearInterval(ticker))
const statusText = computed(() => (tick.value, status.value))

/* ── Slug from the title on new pages ── */
watch(() => def.slugFrom?.(form), (slug) => {
  if (watching && !live.value && slug !== undefined && 'slug' in form) form.slug = slug
})

/* ── Publish, update, unpublish, discard, delete ── */
const isLivePost = computed(() => props.coll.hasStatus && live.value?.status === 'published')
const primary = computed(() => (!live.value || (props.coll.hasStatus && !isLivePost.value) ? 'Publish' : 'Update'))
const publishing = ref(false)
const actionError = ref('')
const notice = ref('')
let noticeTimer: ReturnType<typeof setTimeout>
function flash(msg: string) { notice.value = msg; clearTimeout(noticeTimer); noticeTimer = setTimeout(() => { notice.value = '' }, 3500) }

async function publish(target?: 'published' | 'draft') {
  clearTimeout(timer)
  timer = undefined
  actionError.value = ''
  const p = payloadFrom(def, form)
  if (props.coll.hasStatus) {
    p.status = target ?? (primary.value === 'Publish' ? 'published' : (live.value?.status ?? 'draft'))
    if (p.status === 'published' && !p.published_at) p.published_at = today()
    // the rendered body, for feeds and for a build from before the block editor
    if (p.body_json) p.body = renderDoc(p.body_json as PageDoc).html
  }
  const missing = def.fields.find((f) => f.required && !String(p[f.key] ?? '').trim())
  if (missing) { actionError.value = `${missing.label.replace(/ \(.*\)$/, '')} is required before publishing.`; return }
  publishing.value = true
  const q = live.value
    ? props.sb.from(def.table).update(p).eq('id', live.value.id as number).select().single()
    : props.sb.from(def.table).insert(p).select().single()
  const { data, error } = await q
  if (error) { publishing.value = false; actionError.value = needsMigration(error.message) ? migrationHelp : error.message; return }
  const row = data as Record<string, unknown>
  const rowId = Number(row.id)
  // history: the first time, also keep the version from before this editor
  const rev = props.sb.from('revisions')
  if (live.value) {
    const { count } = await rev.select('id', { count: 'exact', head: true }).eq('collection', props.coll.key).eq('row_id', rowId)
    if (!count) await rev.insert({ collection: props.coll.key, row_id: rowId, data: payloadFrom(def, formFrom(def, live.value)), reason: 'save' })
  }
  const { error: revErr } = await rev.insert({ collection: props.coll.key, row_id: rowId, data: p, reason: restored.value ? 'restore' : 'publish' })
  await props.sb.from('drafts').delete().eq('collection', props.coll.key).eq('row_id', props.id)
  publishing.value = false
  restored.value = false
  const wasNew = !live.value
  live.value = row
  baseline.value = JSON.stringify(payloadFrom(def, formFrom(def, row)))
  draftAt.value = null
  dirty.value = false
  saveState.value = 'idle'
  watching = false
  Object.assign(form, formFrom(def, row))
  nextTick(() => { watching = true })
  flash(revErr ? `Saved, but its history couldn't be kept: ${revErr.message}` : p.status === 'draft' ? 'Taken off the site' : wasNew ? 'Published' : 'Updated')
  emit('published', rowId)
}

async function discard() {
  if (!live.value || !confirm('Discard the unpublished changes and go back to the live page?')) return
  clearTimeout(timer)
  timer = undefined
  await props.sb.from('drafts').delete().eq('collection', props.coll.key).eq('row_id', props.id)
  draftAt.value = null
  dirty.value = false
  saveState.value = 'idle'
  fill(live.value)
  emit('changed')
}

async function remove() {
  const name = pageTitle(props.coll, form)
  const msg = live.value
    ? `Delete "${name}" from the site? Its drafts go too. This can't be undone.`
    : `Delete the draft "${name}"?`
  if (!confirm(msg)) return
  clearTimeout(timer)
  timer = undefined
  if (live.value) {
    const { error } = await props.sb.from(def.table).delete().eq('id', live.value.id as number)
    if (error) { actionError.value = error.message; return }
  }
  await props.sb.from('drafts').delete().eq('collection', props.coll.key).eq('row_id', props.id)
  emit('deleted')
}

/* ── History and preview ── */
const historyOpen = ref(false)
function restore(data: Record<string, unknown>) {
  fill(data)
  restored.value = true
  historyOpen.value = false
  saveDraft()
  flash('Restored as unpublished changes. Update to put it live.')
}
const previewing = ref(false)
const previewHtml = computed(() => {
  if (!previewing.value) return ''
  const doc = form.body_json as PageDoc | null
  return doc?.content?.length ? renderDoc(cleanDoc(doc)).html : legacyHtml.value
})

/* ── Menu ── */
const menuOpen = ref(false)
const livePath = computed(() => props.coll.path(form))
async function copyLink() {
  await navigator.clipboard?.writeText(`${site}${livePath.value}`)
  flash('Link copied')
  menuOpen.value = false
}

/* ── Keyboard: Ctrl+S saves the draft now, Ctrl+Enter publishes ── */
function onKey(e: KeyboardEvent) {
  if (!(e.ctrlKey || e.metaKey)) return
  if (e.key === 's') { e.preventDefault(); if (timer) saveDraft() }
  else if (e.key === 'Enter') { e.preventDefault(); if (dirty.value || !live.value) publish() }
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))

/* ── Cover: upload, move, remove ── */
const { supabaseUrl, supabaseAnonKey } = useRuntimeConfig().public
const coverUploading = ref<number | null>(null)
const coverPicker = ref(false)
async function coverFile(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  coverUploading.value = 0
  coverPicker.value = false
  try {
    const m = await uploadMedia({ sb: props.sb, url: supabaseUrl, key: supabaseAnonKey }, def.table, file, (p) => { coverUploading.value = p }, { thumb: false })
    form.cover = m.src
    form.cover_pos = ''
  } catch (err) { actionError.value = (err as Error).message } finally { coverUploading.value = null }
}
function coverFrom(src: string) { form.cover = src; form.cover_pos = ''; coverPicker.value = false }
const coverPos = computed(() => (form.cover_pos === '' || form.cover_pos == null ? 50 : Number(form.cover_pos)))
const moving = ref(false)
let drag: { y: number; pos: number; h: number } | null = null
function moveStart(e: PointerEvent) {
  if (!moving.value) return
  drag = { y: e.clientY, pos: coverPos.value, h: (e.currentTarget as HTMLElement).clientHeight }
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
}
function moveOn(e: PointerEvent) {
  if (!drag) return
  form.cover_pos = Math.round(Math.min(100, Math.max(0, drag.pos - ((e.clientY - drag.y) / drag.h) * 100)))
}
function moveEnd() { drag = null }
const galleryItems = computed(() => ((form.media as MediaItem[] | undefined) ?? []).filter((m) => m.kind === 'image'))

/* ── Icon ── */
const ICONS = ['📝', '💡', '🚀', '🧠', '🛠️', '📊', '🤖', '🎮', '📦', '🧪', '🔥', '⭐', '🎯', '📚', '🧩', '⚙️', '🌱', '🏆', '💼', '🎨', '🔍', '📈', '🗂️', '✨', '🧭', '🛰️', '🧱', '🎧']
const iconOpen = ref(false)
const iconText = ref('')
function pickIcon(i: string | null) { form.icon = i ?? ''; iconOpen.value = false; iconText.value = '' }

/* ── Title, summary, properties ── */
const editor = ref<{ focus: () => void } | null>(null)
const titleEl = ref<HTMLTextAreaElement | null>(null)
function grow(e?: Event) {
  const el = (e?.target as HTMLTextAreaElement | undefined) ?? titleEl.value
  if (!el) return
  el.style.height = 'auto'
  el.style.height = `${el.scrollHeight}px`
}
watch(loading, (l) => { if (!l) nextTick(() => { grow(); document.querySelectorAll<HTMLTextAreaElement>('.lead-input').forEach((el) => grow({ target: el } as unknown as Event)); if (!live.value && !form[props.coll.titleKey]) titleEl.value?.focus() }) })

const hidden = computed(() => [...props.coll.placed, ...(props.coll.hasStatus ? ['status'] : [])])
const props_ = computed(() => def.fields.filter((f) => !hidden.value.includes(f.key) && f.type !== 'doc'))
const mediaField = computed(() => def.fields.find((f) => f.type === 'media' && props.coll.placed.includes(f.key)))
const seoFields = computed(() => def.fields.filter((f) => ['seo_title', 'seo_description', 'og_image'].includes(f.key)))
const propsOpen = ref(true)
const seoOpen = ref(false)
const words = ref(0)

/* Social preview: what a shared link shows */
const seo = computed(() => ({
  title: String(form.seo_title || form.title || 'Untitled'),
  description: String(form.seo_description || form.excerpt || ''),
  image: String(form.og_image || form.cover || ''),
  url: `${site.replace(/^https?:\/\//, '')}${livePath.value}`,
}))
const pages = computed(() => props.pages.filter((p) => p.href !== livePath.value))
</script>

<template>
  <div class="page" :class="{ 'is-previewing': previewing }">
    <!-- top bar -->
    <header class="bar">
      <p class="crumbs label">
        <span>{{ coll.label }}</span>
        <span aria-hidden="true">/</span>
        <span class="crumb-title">{{ loading ? '…' : pageTitle(coll, form) }}</span>
      </p>
      <p class="state label" :class="{ warn: saveState === 'error', edited: dirty && saveState !== 'error' }" role="status">{{ loading ? '' : statusText }}</p>
      <div class="bar-actions">
        <button type="button" class="tool" :aria-pressed="previewing" @click="previewing = !previewing">{{ previewing ? 'Edit' : 'Preview' }}</button>
        <button v-if="live" type="button" class="tool" @click="historyOpen = true">History</button>
        <div class="more">
          <button type="button" class="tool" aria-label="More actions" :aria-expanded="menuOpen" @click="menuOpen = !menuOpen">⋯</button>
          <div v-if="menuOpen" class="more-menu" role="menu" @click.self="menuOpen = false">
            <a v-if="live && (!coll.hasStatus || isLivePost)" role="menuitem" :href="livePath" target="_blank" rel="noopener" @click="menuOpen = false">Open on the site ↗</a>
            <button v-if="live && (!coll.hasStatus || isLivePost)" type="button" role="menuitem" @click="copyLink">Copy link</button>
            <button v-if="dirty && live" type="button" role="menuitem" @click="menuOpen = false; discard()">Discard changes</button>
            <button v-if="isLivePost" type="button" role="menuitem" @click="menuOpen = false; publish('draft')">Unpublish</button>
            <button type="button" role="menuitem" class="danger" @click="menuOpen = false; remove()">Delete {{ coll.one }}</button>
          </div>
        </div>
        <UiButton type="button" :disabled="publishing || loading || !!loadError || (!!live && !dirty && primary === 'Update')" @click="publish()">
          {{ publishing ? 'Publishing…' : primary }}
        </UiButton>
      </div>
    </header>

    <p v-if="loadError" class="error" role="alert">{{ loadError }}</p>
    <p v-if="saveError" class="error" role="alert">{{ saveError }}</p>
    <p v-if="actionError" class="error" role="alert">{{ actionError }}</p>
    <p v-if="notice" class="notice" role="status">{{ notice }}</p>
    <p v-if="loading" class="label pad">Loading…</p>

    <template v-else-if="!loadError">
      <!-- cover -->
      <div
        v-if="form.cover"
        class="cover"
        :class="{ moving }"
        @pointerdown="moveStart"
        @pointermove="moveOn"
        @pointerup="moveEnd"
        @pointercancel="moveEnd"
      >
        <video v-if="isVideo(String(form.cover))" :src="String(form.cover)" muted loop autoplay playsinline :style="{ objectPosition: `50% ${coverPos}%` }" />
        <img v-else :src="String(form.cover)" alt="" draggable="false" :style="{ objectPosition: `50% ${coverPos}%` }">
        <div class="cover-tools">
          <template v-if="!moving">
            <button type="button" @click="coverPicker = !coverPicker">Change</button>
            <button type="button" @click="moving = true">Reposition</button>
            <button type="button" @click="form.cover = ''; form.cover_pos = ''">Remove</button>
          </template>
          <template v-else>
            <span class="label">Drag the picture up or down</span>
            <button type="button" @click="moving = false">Done</button>
          </template>
        </div>
      </div>

      <div class="sheet" :class="{ 'has-cover': !!form.cover }">
        <!-- icon and cover pickers -->
        <div class="pickers">
          <button v-if="form.icon" type="button" class="icon-big" aria-label="Change icon" @click="iconOpen = !iconOpen">{{ form.icon }}</button>
          <div class="add-row">
            <button v-if="!form.icon" type="button" class="ghost" @click="iconOpen = !iconOpen">☺ Add icon</button>
            <button v-if="!form.cover" type="button" class="ghost" @click="coverPicker = !coverPicker">▭ Add cover</button>
            <span v-if="coverUploading !== null" class="label" role="status">Uploading cover… {{ Math.round(coverUploading * 100) }}%</span>
          </div>
          <div v-if="iconOpen" class="pop icon-pop">
            <div class="icon-grid">
              <button v-for="i in ICONS" :key="i" type="button" :aria-label="`Use ${i}`" @click="pickIcon(i)">{{ i }}</button>
            </div>
            <form class="pop-row" @submit.prevent="iconText && pickIcon(iconText)">
              <input v-model="iconText" maxlength="4" placeholder="Any emoji" aria-label="Any emoji">
              <button type="submit" class="ghost">Use</button>
              <button v-if="form.icon" type="button" class="ghost" @click="pickIcon(null)">Remove</button>
            </form>
          </div>
          <div v-if="coverPicker" class="pop cover-pop">
            <label class="ghost upload-btn">Upload a picture<input type="file" accept="image/*,video/mp4" class="sr-only" @change="coverFile"></label>
            <template v-if="galleryItems.length">
              <p class="label">Or one from the gallery</p>
              <div class="cover-grid">
                <button v-for="m in galleryItems" :key="m.src" type="button" :aria-label="`Use ${m.alt || 'this picture'}`" @click="coverFrom(m.src)"><img :src="m.thumb || m.src" alt=""></button>
              </div>
            </template>
          </div>
        </div>

        <!-- title and summary -->
        <textarea
          ref="titleEl"
          v-model="form[coll.titleKey] as string"
          class="title-input"
          rows="1"
          :placeholder="coll.key === 'experiences' ? 'Role' : 'Untitled'"
          :aria-label="coll.key === 'experiences' ? 'Role' : 'Title'"
          @input="grow"
          @keydown.enter.prevent="editor?.focus()"
        />
        <textarea
          v-if="coll.leadKey"
          v-model="form[coll.leadKey] as string"
          class="lead-input"
          rows="1"
          :placeholder="`${coll.leadLabel}: a sentence or two for cards and previews`"
          :aria-label="coll.leadLabel"
          @input="grow"
        />

        <!-- preview -->
        <article v-if="previewing" class="preview">
          <p class="label">Preview · how the page reads</p>
          <ul v-if="coll.key === 'experiences' && String(form.bullets ?? '').trim()" class="bullets">
            <li v-for="(b, i) in String(form.bullets).split('\n').filter(Boolean)" :key="i">{{ b }}</li>
          </ul>
          <ProseBody v-if="previewHtml" :html="previewHtml" :label="pageTitle(coll, form)" />
          <p v-else class="muted">The body is empty.</p>
          <MediaGallery v-if="mediaField && (form.media as MediaItem[]).length" class="preview-gallery" :items="form.media as MediaItem[]" :label="pageTitle(coll, form)" />
        </article>

        <template v-else>
          <!-- properties -->
          <section class="props-sec">
            <button type="button" class="sec-head" :aria-expanded="propsOpen" @click="propsOpen = !propsOpen">
              <span class="chev" aria-hidden="true">▸</span> Properties <span class="muted">· {{ props_.length }}</span>
            </button>
            <div v-show="propsOpen" class="props">
              <div v-for="f in props_" :key="f.key" class="prop" :class="`prop-${f.type}`">
                <label :for="`p-${f.key}`" class="prop-label" :title="f.hint">{{ f.label.replace(/ \(.*\)$/, '') }}<span v-if="f.required" class="req" aria-hidden="true">*</span></label>
                <div class="prop-control">
                  <AdminField :field="f" :form="form" :def="def" :sb="sb" :row-id="(live?.id as number) ?? null" :input-id="`p-${f.key}`" :placeholder="['list', 'links'].includes(f.type) ? 'Empty · one per line' : 'Empty'" @error="actionError = $event" />
                  <p v-if="f.hint" class="prop-hint">{{ f.hint }}</p>
                </div>
              </div>
            </div>
          </section>

          <!-- gallery -->
          <section v-if="mediaField" class="props-sec">
            <p class="sec-head static">{{ mediaField.label }} <span class="muted">· {{ (form.media as MediaItem[]).length }}</span></p>
            <p v-if="mediaField.hint" class="prop-hint shown">{{ mediaField.hint }}</p>
            <AdminField :field="mediaField" :form="form" :def="def" :sb="sb" :row-id="(live?.id as number) ?? null" input-id="p-media" @error="actionError = $event" />
          </section>

          <!-- search and social -->
          <section v-if="seoFields.length" class="props-sec">
            <button type="button" class="sec-head" :aria-expanded="seoOpen" @click="seoOpen = !seoOpen">
              <span class="chev" aria-hidden="true">▸</span> Search and social
            </button>
            <div v-show="seoOpen" class="seo">
              <div class="seo-card" aria-label="Link preview">
                <img v-if="seo.image" :src="seo.image" alt="">
                <div class="seo-text">
                  <span class="seo-url">{{ seo.url }}</span>
                  <strong>{{ seo.title }}</strong>
                  <span class="seo-desc">{{ seo.description || 'No description: add an excerpt or one below.' }}</span>
                </div>
              </div>
              <div class="props">
                <div v-for="f in seoFields" :key="f.key" class="prop">
                  <label :for="`p-${f.key}`" class="prop-label">{{ f.label }}</label>
                  <div class="prop-control">
                    <AdminField :field="f" :form="form" :def="def" :sb="sb" :input-id="`p-${f.key}`" @error="actionError = $event" />
                    <p class="prop-hint shown">
                      {{ f.hint }}
                      <template v-if="f.key === 'seo_title'"> · {{ seo.title.length }}/60</template>
                      <template v-if="f.key === 'seo_description'"> · {{ seo.description.length }}/155</template>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <!-- body -->
          <div class="body-wrap">
            <p v-if="legacyHtml && !form.body_json" class="legacy label">Written in Markdown before the block editor. It opens here as blocks; publishing saves it in the new form.</p>
            <PageEditor
              :key="editorKey"
              ref="editor"
              :model-value="form.body_json as PageDoc | null"
              :legacy-html="legacyHtml"
              :sb="sb"
              :folder="def.table"
              :pages="pages"
              @update:model-value="form.body_json = $event"
              @words="words = $event"
            />
          </div>
        </template>
      </div>

      <footer class="foot label">
        <span>{{ words }} words · {{ Math.max(1, Math.round(words / 230)) }} min read</span>
        <span class="keys">Ctrl+S save now · Ctrl+Enter {{ primary.toLowerCase() }} · / blocks · @ link a page</span>
      </footer>
    </template>

    <AdminHistory v-if="historyOpen && live" :coll="coll" :row-id="Number(live.id)" :sb="sb" :current="payloadFrom(def, form)" @restore="restore" @close="historyOpen = false" />
  </div>
</template>

<style scoped>
.page { min-height: 100vh; padding-bottom: var(--s-8); }
.bar { position: sticky; top: 0; z-index: 10; display: flex; flex-wrap: wrap; align-items: center; gap: var(--s-2) var(--s-4); padding: var(--s-2) var(--s-4); border-bottom: var(--b-line); background: color-mix(in srgb, var(--c-bg) 92%, transparent); backdrop-filter: blur(6px); }
.crumbs { display: flex; gap: var(--s-2); min-width: 0; color: var(--c-muted); }
.crumb-title { overflow: hidden; color: var(--c-text); text-overflow: ellipsis; white-space: nowrap; max-width: 22rem; }
.state { margin-right: auto; color: var(--c-muted); }
.state.warn { color: var(--c-accent); }
.state.edited::before { content: ''; display: inline-block; width: 6px; height: 6px; margin-right: var(--s-2); background: var(--c-accent); vertical-align: middle; }
.bar-actions :deep(button:disabled) { opacity: 0.45; cursor: default; }
.bar-actions { display: flex; align-items: center; gap: var(--s-1); }
.tool { height: 2.25rem; padding: 0 var(--s-3); border: var(--b-width) solid transparent; background: none; color: var(--c-muted); font-family: var(--f-mono); font-size: var(--t-xs); cursor: pointer; }
.tool:hover, .tool[aria-pressed='true'], .tool[aria-expanded='true'] { border-color: var(--c-line); color: var(--c-text); }
.more { position: relative; }
.more-menu { position: absolute; right: 0; top: calc(100% + 4px); z-index: 20; display: grid; min-width: 12rem; padding: var(--s-1); border: var(--b-line); background: var(--c-bg-deep); box-shadow: 0 12px 32px rgb(0 0 0 / 0.4); }
.more-menu > * { padding: var(--s-2) var(--s-3); border: 0; background: none; color: var(--c-text); font-size: var(--t-sm); text-align: left; text-decoration: none; cursor: pointer; }
.more-menu > *:hover { background: var(--c-card); }
.more-menu .danger { color: var(--c-accent); }
.error { margin: var(--s-3) var(--s-4) 0; padding: var(--s-2) var(--s-3); border: var(--b-width) solid var(--c-accent); color: var(--c-accent); font-size: var(--t-sm); }
.notice { position: fixed; bottom: var(--s-4); left: 50%; z-index: 50; transform: translateX(-50%); padding: var(--s-2) var(--s-4); border: var(--b-line); background: var(--c-bg-deep); font-size: var(--t-sm); box-shadow: 0 8px 24px rgb(0 0 0 / 0.4); }
.pad { padding: var(--s-5); }
.muted { color: var(--c-muted); }

.cover { position: relative; height: clamp(10rem, 28vh, 17rem); overflow: hidden; background: var(--c-bg-deep); }
.cover :is(img, video) { width: 100%; height: 100%; object-fit: cover; user-select: none; }
.cover.moving { cursor: ns-resize; }
.cover-tools { position: absolute; right: var(--s-3); bottom: var(--s-3); display: flex; align-items: center; gap: 1px; padding: 2px; border: var(--b-line); background: var(--c-bg-deep); opacity: 0; transition: opacity var(--d-fast); }
.cover:hover .cover-tools, .cover:focus-within .cover-tools, .cover.moving .cover-tools { opacity: 1; }
.cover-tools button { padding: var(--s-1) var(--s-2); border: 0; background: none; color: var(--c-text); font-family: var(--f-mono); font-size: var(--t-xs); cursor: pointer; }
.cover-tools button:hover { background: var(--c-card); }
.cover-tools .label { padding-inline: var(--s-2); }

.sheet { max-width: 46rem; margin: 0 auto; padding: var(--s-6) var(--s-5) 0; }
.sheet.has-cover { padding-top: 0; }
.pickers { position: relative; }
.icon-big { display: block; margin-top: calc(-1 * var(--s-6)); padding: 0; border: 0; background: none; font-size: 4rem; line-height: 1.1; cursor: pointer; }
.sheet:not(.has-cover) .icon-big { margin-top: 0; }
.add-row { display: flex; flex-wrap: wrap; align-items: center; gap: var(--s-1); min-height: 2rem; margin: var(--s-2) 0 var(--s-1); opacity: 0.0; transition: opacity var(--d-fast); }
.sheet:hover .add-row, .add-row:focus-within, .add-row:has(.label) { opacity: 1; }
.ghost { padding: var(--s-1) var(--s-2); border: 0; background: none; color: var(--c-muted); font-family: var(--f-mono); font-size: var(--t-xs); cursor: pointer; }
.ghost:hover { background: var(--c-card); color: var(--c-text); }
.pop { position: absolute; left: 0; top: 100%; z-index: 15; display: grid; gap: var(--s-2); width: min(22rem, 90vw); padding: var(--s-3); border: var(--b-line); background: var(--c-bg-deep); box-shadow: 0 12px 32px rgb(0 0 0 / 0.4); }
.icon-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 2px; }
.icon-grid button { padding: var(--s-1); border: 0; background: none; font-size: 1.4rem; cursor: pointer; }
.icon-grid button:hover { background: var(--c-card); }
.pop-row { display: flex; gap: var(--s-1); }
.pop-row input { flex: 1; min-width: 0; padding: var(--s-1) var(--s-2); border: var(--b-line); background: var(--c-bg); }
.upload-btn { display: block; padding: var(--s-2); border: var(--b-dash); text-align: center; }
.cover-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: var(--s-1); }
.cover-grid button { padding: 0; border: var(--b-line); background: none; cursor: pointer; aspect-ratio: 4 / 3; overflow: hidden; }
.cover-grid button:hover { border-color: var(--c-accent); }
.cover-grid img { width: 100%; height: 100%; object-fit: cover; }

.title-input, .lead-input { display: block; width: 100%; padding: 0; border: 0; background: none; color: var(--c-text); resize: none; overflow: hidden; outline: none; }
.title-input { font-family: var(--f-sans); font-size: var(--t-2xl); font-weight: 700; line-height: 1.15; }
.lead-input { margin-top: var(--s-2); color: var(--c-muted); font-size: var(--t-lg); line-height: var(--lh-snug); }
.title-input::placeholder, .lead-input::placeholder { color: var(--c-line); }

.props-sec { margin-top: var(--s-4); border-top: var(--b-line); padding-top: var(--s-2); }
.sec-head { display: flex; align-items: center; gap: var(--s-2); padding: var(--s-1) 0; border: 0; background: none; color: var(--c-text); font-family: var(--f-mono); font-size: var(--t-xs); text-transform: uppercase; letter-spacing: 0.06em; cursor: pointer; }
.sec-head.static { cursor: default; }
.chev { display: inline-block; color: var(--c-muted); transition: transform var(--d-fast); }
.sec-head[aria-expanded='true'] .chev { transform: rotate(90deg); }
.props { display: grid; gap: 2px; margin-top: var(--s-1); }
.prop { display: grid; grid-template-columns: 10rem 1fr; gap: var(--s-3); align-items: start; padding: 2px 0; }
@media (max-width: 40rem) { .prop { grid-template-columns: 1fr; gap: var(--s-1); } }
.prop-label { padding-top: var(--s-2); color: var(--c-muted); font-size: var(--t-sm); }
.req { color: var(--c-accent); margin-left: 2px; }
.prop-control { min-width: 0; }
.prop-control :deep(input:not([type='checkbox']):not([type='file']):not([type='color'])),
.prop-control :deep(textarea),
.prop-control :deep(select) { width: 100%; padding: var(--s-2) var(--s-2); border: var(--b-width) solid transparent; background: none; color: var(--c-text); font-size: var(--t-sm); }
.prop-control :deep(:is(input, textarea)::placeholder) { color: var(--c-line); }
.prop-control :deep(textarea) { min-height: 2.5rem; resize: vertical; font-family: var(--f-sans); field-sizing: content; max-height: 16rem; }
.prop-control :deep(:is(input, textarea, select):hover) { background: var(--c-card); }
.prop-control :deep(:is(input, textarea, select):focus) { border-color: var(--c-line); background: var(--c-bg-deep); outline: none; }
.prop-control :deep(input[type='checkbox']) { margin: var(--s-2) var(--s-2); width: 1rem; height: 1rem; accent-color: var(--c-accent); }
.prop-control :deep(input[type='file']) { font-size: var(--t-xs); }
.prop-hint { display: none; padding: 0 var(--s-2) var(--s-1); color: var(--c-muted); font-size: var(--t-xs); }
.prop:focus-within .prop-hint, .prop-hint.shown { display: block; }
.prop-hint.shown { padding-left: 0; }

.seo { display: grid; gap: var(--s-3); margin-top: var(--s-2); }
.seo-card { display: grid; grid-template-columns: 9rem 1fr; max-width: 34rem; border: var(--b-line); background: var(--c-card); overflow: hidden; }
.seo-card img { width: 100%; height: 100%; min-height: 5.5rem; object-fit: cover; }
.seo-card:not(:has(img)) { grid-template-columns: 1fr; }
.seo-text { display: grid; gap: 2px; padding: var(--s-2) var(--s-3); font-size: var(--t-sm); }
.seo-url { color: var(--c-muted); font-size: var(--t-xs); }
.seo-desc { color: var(--c-muted); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }

.body-wrap { margin-top: var(--s-5); padding-top: var(--s-4); border-top: var(--b-line); }
.body-wrap :deep(.page-editor) { margin-left: 0; }
.legacy { margin-bottom: var(--s-3); padding: var(--s-2) var(--s-3); border: var(--b-dash); color: var(--c-muted); }
.preview { margin-top: var(--s-5); padding-top: var(--s-4); border-top: var(--b-line); }
.preview > .label { margin-bottom: var(--s-4); color: var(--c-accent); }
.preview-gallery { margin-top: var(--s-5); }
.bullets { margin-bottom: var(--s-4); padding-left: var(--s-4); }
.foot { display: flex; flex-wrap: wrap; justify-content: space-between; gap: var(--s-2); max-width: 46rem; margin: var(--s-6) auto 0; padding: var(--s-3) var(--s-5) 0; border-top: var(--b-dash); color: var(--c-muted); }
.keys { color: var(--c-line); }
</style>
