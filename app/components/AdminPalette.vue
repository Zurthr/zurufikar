<script setup lang="ts">
/*
 * Admin > Palette: try a palette on a live mock of the site, set the one the
 * whole site uses, and add your own with [+]. Built-in palettes are read-only:
 * change a colour and save it as a new palette. Your own can be renamed,
 * recoloured and deleted.
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { BASE_KEYS, BASE_LABELS, PALETTES, allPalettes, nextPaletteId, paletteVars, type BaseKey, type Palette, type PaletteColors } from '~~/shared/palettes'

const props = defineProps<{ sb: SupabaseClient | null }>()

const live = ref('1.0')
const own = ref<Palette[]>([]) // added with [+]
const list = computed(() => allPalettes(own.value))
const picked = ref('1.0')
const draft = reactive({ ...PALETTES[0]!.colors }) as PaletteColors
const name = ref('')
const error = ref('')
const busy = ref(false)
const note = ref('')

const current = computed(() => list.value.find((p) => p.id === picked.value) ?? list.value[0]!)
const isOwn = computed(() => own.value.some((p) => p.id === picked.value))
const dirty = computed(() => BASE_KEYS.some((k) => current.value.colors[k].toLowerCase() !== draft[k].toLowerCase())
  || (isOwn.value && name.value.trim() !== current.value.name))

function pick(id: string) {
  picked.value = id
  const c = current.value.colors
  for (const k of Object.keys(draft) as (keyof PaletteColors)[]) delete draft[k]
  Object.assign(draft, c)
  name.value = current.value.name
}

onMounted(async () => {
  if (!props.sb) return
  const { data, error: e } = await props.sb.from('profile').select('theme, palettes').eq('id', 1).maybeSingle()
  if (e) { error.value = `${e.message}. Has 2026-12-15-theme.sql been run on the database?`; return }
  live.value = (data?.theme as string) ?? '1.0'
  own.value = allPalettes(data?.palettes).filter((p) => !PALETTES.some((b) => b.id === p.id))
  pick(list.value.some((p) => p.id === live.value) ? live.value : '1.0')
})

function setColor(k: BaseKey, v: string) {
  const x = v.trim().toLowerCase()
  if (!/^#[0-9a-f]{6}$/.test(x)) return
  draft[k] = x
  // a hand-picked colour drops the built-in palette's tuned block-world shades
  for (const d of ['isoTop', 'isoLeft', 'isoRight', 'isoEdge', 'accentLeft', 'accentRight'] as const) delete draft[d]
}

const baseColors = () => Object.fromEntries(BASE_KEYS.map((k) => [k, draft[k]])) as PaletteColors

async function write(patch: Record<string, unknown>, done: string) {
  if (!props.sb) { error.value = 'Not connected to the database.'; return false }
  busy.value = true
  error.value = ''
  const { error: e } = await props.sb.from('profile').update(patch).eq('id', 1)
  busy.value = false
  if (e) { error.value = e.message; return false }
  note.value = `${done} · ${new Date().toLocaleTimeString()}`
  return true
}

/** [+]: a new palette from the colours on screen */
async function add() {
  const p: Palette = { id: nextPaletteId(list.value), name: 'New palette', colors: baseColors() }
  const next = [...own.value, p]
  if (await write({ palettes: next }, `Added ${p.id}`)) { own.value = next; pick(p.id) }
}

async function saveOwn() {
  const next = own.value.map((p) => (p.id === picked.value ? { ...p, name: name.value.trim() || p.id, colors: baseColors() } : p))
  if (await write({ palettes: next }, 'Saved')) { own.value = next; pick(picked.value) }
}

async function removeOwn() {
  if (!confirm(`Delete palette ${picked.value}?`)) return
  const next = own.value.filter((p) => p.id !== picked.value)
  const patch: Record<string, unknown> = { palettes: next }
  if (live.value === picked.value) patch.theme = '1.0' // the site falls back to the original
  if (await write(patch, `Deleted ${picked.value}`)) {
    own.value = next
    if (patch.theme) live.value = '1.0'
    pick('1.0')
  }
}

async function use() {
  if (await write({ theme: picked.value }, `${picked.value} is live`)) live.value = picked.value
}

const previewStyle = computed(() => paletteVars(draft))
const swatches = (c: PaletteColors) => BASE_KEYS.map((k) => c[k])
</script>

<template>
  <section class="pal">
    <header class="pal-head">
      <h1>Palette</h1>
    </header>
    <p v-if="error" class="error" role="alert">{{ error }}</p>

    <div class="presets">
      <button
        v-for="p in list"
        :key="p.id"
        type="button"
        class="preset"
        :class="{ picked: picked === p.id }"
        @click="pick(p.id); note = ''"
      >
        <span class="preset-top">
          <span class="preset-id">{{ p.id }}</span>
          <span class="preset-name">{{ p.name }}</span>
          <span v-if="live === p.id" class="live">Live</span>
        </span>
        <span class="strip"><span v-for="(c, i) in swatches(p.colors)" :key="i" :style="{ background: c }" /></span>
      </button>
      <button type="button" class="preset add" :disabled="busy" aria-label="Add a palette from the colours on screen" @click="add">[+]</button>
    </div>

    <div class="lab">
      <div class="swap">
        <label v-if="isOwn" class="swap-title">
          <span class="label">Name</span>
          <input v-model="name" class="hex name" maxlength="40">
        </label>
        <h2 v-else class="label">{{ current.id }} {{ current.name }}</h2>
        <div v-for="k in BASE_KEYS" :key="k" class="swap-row">
          <input type="color" :value="draft[k]" :aria-label="BASE_LABELS[k]" @input="setColor(k, ($event.target as HTMLInputElement).value)">
          <span class="swap-name">{{ BASE_LABELS[k] }}</span>
          <input class="hex" :value="draft[k]" spellcheck="false" maxlength="7" :aria-label="`${BASE_LABELS[k]} hex`" @change="setColor(k, ($event.target as HTMLInputElement).value)">
        </div>
        <div class="actions">
          <template v-if="dirty">
            <UiButton v-if="isOwn" :disabled="busy" @click="saveOwn">Save changes</UiButton>
            <UiButton v-else :disabled="busy" @click="add">Save as new palette</UiButton>
            <button class="link" type="button" @click="pick(picked)">Undo</button>
          </template>
          <template v-else>
            <UiButton :disabled="busy || live === picked" @click="use">{{ live === picked ? 'This is live' : `Use ${picked} on the site` }}</UiButton>
            <a class="link" :href="`/?palette=${picked}`" target="_blank" rel="noopener">Preview the real site ↗</a>
            <button v-if="isOwn" class="link danger" type="button" :disabled="busy" @click="removeOwn">Delete</button>
          </template>
          <span v-if="note" class="muted">{{ note }}</span>
        </div>
      </div>
      <!-- live mock of the site in the draft colours -->
      <div class="mock" :style="previewStyle" aria-label="Preview">
        <div class="m-nav">
          <span class="m-mark">ZURU<b>+</b></span>
          <span class="m-links"><span>Work</span><span>Experience</span><span>Writing</span><span class="m-btn">Contact</span></span>
        </div>
        <div class="m-hero">
          <p class="m-kicker"><i /> AI Ops and Data Engineer · Jakarta</p>
          <p class="m-title">Looking to <em>automate</em> messy data with simple work.</p>
          <div class="m-ctas"><span class="m-btn">See the work</span><span class="m-ghost">Get in touch</span></div>
        </div>
        <div class="m-zone">
          <div class="m-track"><span class="m-on">Highlights</span><span>Exp. <em>Next ›</em></span><span class="m-dots" /></div>
          <div class="m-cards">
            <div class="m-card">
              <p class="m-eyebrow"><em>01</em> Project</p>
              <p class="m-h">AKSARA</p>
              <p class="m-p">An interface for asking questions of analytics data in plain language.</p>
              <span class="m-tag">Vue</span> <span class="m-tag">Python</span>
            </div>
            <div class="m-cubes" aria-hidden="true">
              <span class="cube"><i class="t" /><i class="l" /><i class="r" /></span>
              <span class="cube acc"><i class="t" /><i class="l" /><i class="r" /></span>
              <span class="cube"><i class="t" /><i class="l" /><i class="r" /></span>
            </div>
          </div>
        </div>
        <div class="m-foot">© Zur · built with simple work</div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.pal { display: grid; gap: var(--s-5); }
.pal-head h1 { margin: 0; }
.swap h2 { margin: 0 0 var(--s-2); }
.muted { color: var(--c-muted); }
.error { color: #ff8a80; }

.presets { display: grid; grid-template-columns: repeat(auto-fill, minmax(13rem, 1fr)); gap: var(--s-3); }
.preset {
  display: grid; gap: var(--s-2); padding: var(--s-3); text-align: left;
  background: var(--c-card); border: 1px solid var(--c-line); color: var(--c-text); cursor: pointer; font: inherit;
}
.preset.add { place-items: center; min-height: 4.5rem; border-style: dashed; font-family: var(--f-display); font-size: var(--t-xl); color: var(--c-muted); }
.preset.add:hover { color: var(--c-accent); border-color: var(--c-accent); }
.swap-title { display: grid; gap: var(--s-1); margin-bottom: var(--s-2); }
.name { font-family: var(--f-sans); }
.link { background: none; border: 0; padding: 0; font: inherit; font-size: var(--t-sm); cursor: pointer; }
.danger { color: #ff8a80; }
.preset.picked { border-color: var(--c-accent); box-shadow: inset 0 0 0 1px var(--c-accent); }
.preset-top { display: flex; align-items: baseline; gap: var(--s-2); }
.preset-id { font-family: var(--f-mono); font-size: var(--t-xs); color: var(--c-muted); }
.preset-name { font-family: var(--f-display); font-size: var(--t-lg); }
.live { margin-left: auto; padding: 0 var(--s-1); font-family: var(--f-mono); font-size: var(--t-xs); text-transform: uppercase; background: var(--c-accent); color: var(--c-on-accent); }
.strip { display: flex; height: 18px; border: 1px solid var(--c-line); }
.strip span { flex: 1; }

.lab { display: grid; grid-template-columns: minmax(16rem, 20rem) 1fr; gap: var(--s-5); align-items: start; }
@media (max-width: 60rem) { .lab { grid-template-columns: 1fr; } }
.swap { display: grid; gap: var(--s-2); }
.swap-row { display: grid; grid-template-columns: 2rem 1fr 6rem; align-items: center; gap: var(--s-2); }
.swap-row input[type='color'] { width: 2rem; height: 2rem; padding: 0; border: 1px solid var(--c-line); background: none; cursor: pointer; }
.swap-name { font-size: var(--t-sm); }
.hex { font-family: var(--f-mono); font-size: var(--t-sm); padding: var(--s-1) var(--s-2); background: var(--c-bg-deep); border: 1px solid var(--c-line); color: var(--c-text); }
.actions { display: flex; flex-wrap: wrap; align-items: center; gap: var(--s-3); margin-top: var(--s-3); }
.link { color: var(--c-accent); }

/* the mock: every colour comes from the draft, set as variables on this box */
.mock { border: 1px solid var(--c-line); background: var(--c-bg); color: var(--c-text); font-size: var(--t-sm); overflow: hidden; }
.mock em { font-style: normal; color: var(--c-accent); }
.m-nav { display: flex; justify-content: space-between; align-items: center; padding: var(--s-2) var(--s-4); border-bottom: 1px solid var(--c-line); }
.m-mark { font-family: var(--f-display); font-size: var(--t-xl); }
.m-mark b { color: var(--c-accent); font-weight: 400; }
.m-links { display: flex; align-items: center; gap: var(--s-3); font-family: var(--f-mono); font-size: var(--t-xs); color: var(--c-muted); }
.m-btn { padding: var(--s-1) var(--s-3); background: var(--c-accent); color: var(--c-on-accent); font-family: var(--f-mono); font-size: var(--t-xs); }
.m-ghost { padding: var(--s-1) var(--s-3); border: 1px solid var(--c-line); font-family: var(--f-mono); font-size: var(--t-xs); }
.m-hero { padding: var(--s-5) var(--s-4); display: grid; gap: var(--s-3); }
.m-kicker { margin: 0; display: flex; align-items: center; gap: var(--s-2); font-family: var(--f-mono); font-size: var(--t-xs); text-transform: uppercase; color: var(--c-muted); }
.m-kicker i { width: 6px; height: 6px; background: var(--c-accent); }
.m-title { margin: 0; font-size: var(--t-xl); font-weight: 600; line-height: var(--lh-tight); max-width: 22ch; }
.m-ctas { display: flex; gap: var(--s-2); }
.m-zone { background: var(--c-zone); border-top: 1px solid var(--c-line); }
.m-track { position: relative; display: flex; gap: var(--s-5); padding: var(--s-2) var(--s-4) var(--s-3); font-family: var(--f-display); color: var(--c-muted); border-bottom: 1px solid var(--c-line); }
.m-on { color: var(--c-text); }
.m-track em { font-size: var(--t-xs); }
.m-dots { position: absolute; left: 0; right: 0; bottom: 0; height: 6px; background: linear-gradient(90deg, var(--c-line) 50%, transparent 0) 0 0 / 6px 2px repeat-x, var(--c-bg-deep); }
.m-cards { display: grid; grid-template-columns: 1fr auto; gap: var(--s-4); align-items: center; padding: var(--s-4); }
.m-card { padding: var(--s-3); background: var(--c-card); border: 1px solid var(--c-line); display: grid; gap: var(--s-1); justify-items: start; }
.m-eyebrow { margin: 0; font-family: var(--f-mono); font-size: var(--t-xs); text-transform: uppercase; color: var(--c-muted); }
.m-h { margin: 0; font-family: var(--f-display); font-size: var(--t-xl); }
.m-p { margin: 0; color: var(--c-muted); }
.m-tag { display: inline-block; padding: 0 var(--s-1); border: 1px solid var(--c-line); font-family: var(--f-mono); font-size: var(--t-xs); color: var(--c-muted); }
.m-cubes { display: flex; gap: 6px; padding-right: var(--s-3); }
.cube { position: relative; width: 36px; height: 40px; }
.cube i { position: absolute; display: block; }
.cube .t { left: 0; top: 0; width: 36px; height: 12px; background: var(--c-iso-top); clip-path: polygon(50% 0, 100% 50%, 50% 100%, 0 50%); }
.cube .l { left: 0; top: 6px; width: 18px; height: 30px; background: var(--c-iso-left); clip-path: polygon(0 0, 100% 20%, 100% 100%, 0 80%); }
.cube .r { left: 18px; top: 6px; width: 18px; height: 30px; background: var(--c-iso-right); clip-path: polygon(0 20%, 100% 0, 100% 80%, 0 100%); }
.cube.acc .t { background: var(--c-accent); }
.cube.acc .l { background: var(--c-accent-left); }
.cube.acc .r { background: var(--c-accent-right); }
.m-foot { padding: var(--s-2) var(--s-4); background: var(--c-bg-deep); border-top: 1px solid var(--c-line); font-family: var(--f-mono); font-size: var(--t-xs); color: var(--c-muted); }
</style>
