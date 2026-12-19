<script setup lang="ts">
/*
 * Highlights as an equipment screen (on wide screens the item bar
 * drops down from the equipped slot, over the picture, in a column).
 * Top row: the equipped piece's slot beside its rarity / kind eyebrow and
 * title, then the item bar. The bar sits minimised (small pips) and opens
 * into full slots while you scroll, hover it or move through it with the
 * keyboard. Scrolling (wide screens, pinned) equips the next piece.
 * Below: the picture, from the window's left edge to the stats panel, with
 * a 4px gap between them. The picture area never moves; only what's in it.
 */
import type { Highlight } from '~/utils/highlights'
const props = defineProps<{ items: Highlight[] }>()

const n = computed(() => props.items.length)
const phone = ref(false) // set on mount: phones swipe between items instead of stepping by scroll
const { jack, active, local, pinned, pick: step, snaps, pinTopPx } = useScrollSteps(n, () => !phone.value)
// which way the last change went, so swaps slide with the scroll
const dir = ref<'fwd' | 'back'>('fwd')
let nextDir: 'fwd' | 'back' | null = null // set by a swipe or tap, which knows the way even when it wraps
watch(active, (a, b) => { dir.value = nextDir ?? (a >= b ? 'fwd' : 'back'); nextDir = null })
const current = computed(() => props.items[active.value]!)
const RARITY = { legendary: 'Legendary', radiant: 'Radiant', mythic: 'Mythic' } as const
const rarity = (h: Highlight) => RARITY[h.rarity]
const kind = (h: Highlight) => h.kindLabel
const barEl = ref<HTMLElement>()

/* the bar opens while the page is scrolling through the held stretch, then folds away */
const scrolling = ref(false)
let idle: ReturnType<typeof setTimeout> | undefined
function onScroll() {
  const r = jack.value?.getBoundingClientRect()
  if (!pinned.value || !r || r.bottom < 0 || r.top > innerHeight) return
  scrolling.value = true
  clearTimeout(idle)
  idle = setTimeout(() => { scrolling.value = false }, 900)
  // the dots keep breathing a while longer than the bar stays open
  breathing.value = true
  clearTimeout(breathIdle)
  breathIdle = setTimeout(() => { breathing.value = false }, 2000)
}
const breathing = ref(false)
let breathIdle: ReturnType<typeof setTimeout> | undefined
onMounted(() => addEventListener('scroll', onScroll, { passive: true }))
onBeforeUnmount(() => { removeEventListener('scroll', onScroll); clearTimeout(idle); clearTimeout(breathIdle) })
/*
 * Phones: the page scrolls freely and you swipe the window sideways to change
 * item. The first time the window arrives under the section bar, the page
 * stops for a moment so the swipe gets noticed.
 */
let phoneMq: MediaQueryList | undefined
const syncPhone = () => { phone.value = !!phoneMq?.matches; nextTick(measureExtra) }

/*
 * Phones: the window fills the screen under the bars. When its stats run longer
 * than the room left, the window holds while the page scroll reads through
 * them, then lets go. The runway is exactly as long as what's hidden.
 */
const extra = ref(0)
const liveBody = () => screenEl.value?.querySelector<HTMLElement>('.stats:not(.stats-leave-active) .stats-body') ?? null
function syncInner() {
  const b = liveBody(), j = jack.value, pin = j?.firstElementChild as HTMLElement | null
  if (!phone.value || !b || !j || !pin) return
  const top = parseFloat(getComputedStyle(pin).top) || 0
  b.scrollTop = Math.min(extra.value, Math.max(0, top - j.getBoundingClientRect().top))
}
function measureExtra() {
  const b = liveBody()
  extra.value = phone.value && b ? Math.max(0, b.scrollHeight - b.clientHeight) : 0
  nextTick(syncInner)
}
watch(active, () => { nextTick(measureExtra); setTimeout(measureExtra, 320) })
const screenEl = ref<HTMLElement>()
const locked = ref(false)
const arrived = ref(false) // the arrows slide in once the window has reached the track
let lockArmed = true
let lastTop = Infinity
let lockT: ReturnType<typeof setTimeout> | undefined
const noTouch = (e: Event) => e.preventDefault()
function unlock() {
  if (!locked.value) return
  locked.value = false
  clearTimeout(lockT)
  document.documentElement.style.overflow = ''
  removeEventListener('touchmove', noTouch)
  removeEventListener('wheel', noTouch)
}
function lockCheck() {
  const sc = screenEl.value
  if (!sc || !phone.value || pinned.value) return
  const stop = parseFloat(getComputedStyle(sc).scrollMarginTop) || 0
  const t = sc.getBoundingClientRect().top
  if (t > innerHeight) { lockArmed = true; arrived.value = false } // back above it: arm again for the next pass
  else if (t <= stop + 1) arrived.value = true
  if (lockArmed && lastTop > stop && t <= stop && t > stop - innerHeight) {
    lockArmed = false
    arrived.value = true
    document.documentElement.style.scrollBehavior = 'auto'
    scrollTo(0, scrollY + t - stop)
    document.documentElement.style.scrollBehavior = ''
    locked.value = true
    document.documentElement.style.overflow = 'hidden'
    addEventListener('touchmove', noTouch, { passive: false })
    addEventListener('wheel', noTouch, { passive: false })
    lockT = setTimeout(unlock, 1100)
  }
  lastTop = sc.getBoundingClientRect().top
}
/*
 * Phones: the window is sized to the screen area the browser actually shows
 * right now (toolbars included), not 100svh, which some phones report taller
 * than what's visible, so Inspect could end up under the browser's bottom bar.
 */
const appH = ref(0)
function syncAppH() { appH.value = Math.round(window.visualViewport?.height ?? window.innerHeight) }
onMounted(() => {
  syncAppH()
  addEventListener('resize', syncAppH)
  window.visualViewport?.addEventListener('resize', syncAppH)
})
onBeforeUnmount(() => {
  removeEventListener('resize', syncAppH)
  window.visualViewport?.removeEventListener('resize', syncAppH)
})
onMounted(() => {
  phoneMq = matchMedia('(max-width: 59.99rem)')
  syncPhone()
  phoneMq.addEventListener('change', syncPhone)
  addEventListener('scroll', lockCheck, { passive: true })
  addEventListener('scroll', syncInner, { passive: true })
  addEventListener('resize', measureExtra)
  document.fonts?.ready.then(measureExtra)
})
onBeforeUnmount(() => {
  phoneMq?.removeEventListener('change', syncPhone)
  removeEventListener('scroll', lockCheck)
  removeEventListener('scroll', syncInner)
  removeEventListener('resize', measureExtra)
  unlock()
})
// the item strip stays open where nothing holds the scroll, and on phones
const open = computed(() => scrolling.value || !pinned.value || phone.value)
// phones: the equipped piece sits in the middle of five places; its direct
// neighbours are big (2 rows), the ones beyond them small (1 row)
// neighbours, big (2 rows), the ones beyond them small (1 row). It wraps round
// like a carousel; with few items, no piece shows twice.
const wrap = (i: number) => ((i % n.value) + n.value) % n.value
const ring = computed(() => {
  const shown = new Set([active.value])
  const at = (d: number) => {
    const i = wrap(active.value + d)
    if (shown.has(i)) return null
    shown.add(i)
    return { d, i, h: props.items[i]! }
  }
  const near = [at(-1), at(1)]
  const far = [at(-2), at(2)]
  return { before: [far[0], near[0]].filter((x) => !!x), after: [near[1], far[1]].filter((x) => !!x) }
})
const before = computed(() => ring.value.before)
const after = computed(() => ring.value.after)
/** move d places round the carousel */
function turn(d: number) {
  if (!n.value || !d) return
  nextDir = d > 0 ? 'fwd' : 'back'
  pick(wrap(active.value + d))
}

/* swipe version: a sideways swipe on the window changes the item */
let touch: { x: number; y: number } | null = null
function onTouchStart(e: TouchEvent) {
  if (pinned.value) return
  const t = e.touches[0]!
  touch = { x: t.clientX, y: t.clientY }
}
function onTouchEnd(e: TouchEvent) {
  if (!touch) return
  const t = e.changedTouches[0]!
  const dx = t.clientX - touch.x, dy = t.clientY - touch.y
  touch = null
  if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.3) return
  turn(dx < 0 ? 1 : -1)
  unlock() // a swipe answers the pause
}

/*
 * Stray pixels: now and then one square lights up on the edge of a dot
 * piece, drifts off it a few pixels and fades. More of them while scrolling.
 * Positions follow the dot pieces' shapes (see .dots-l / .dots-r).
 */
const artEl = ref<HTMLElement>()
interface Stray { id: number; x: number; y: number; dx: number; dy: number }
const strays = ref<Stray[]>([])
let strayId = 0
let strayT: ReturnType<typeof setTimeout> | undefined
const rnd = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1))
function topDepth(x: number, w: number) {
  if (x < w * 0.18) return 90
  if (x < w * 0.4) return 80
  if (x >= w - 200 && x < w - 80) return 60
  return 70
}
function spawnStray() {
  const el = artEl.value
  if (!el) return
  const r = el.getBoundingClientRect()
  if (r.bottom < 0 || r.top > innerHeight || strays.value.length > 6) return
  const w = el.clientWidth, h = el.clientHeight
  const cols = Math.floor(w / 10)
  let x: number, y: number, dy: number
  const zone = Math.random()
  if (zone < 0.6 && matchMedia('(max-width: 59.99rem)').matches) {
    // phones: off the bottom of the two small top pieces, drifting down
    if (Math.random() < 0.45) {
      const c = [...Array(11).keys(), 15, 16, 17, 18][rnd(0, 14)]!
      x = c * 10 + 3
      y = (c < 1 ? 30 : c < 3 ? 20 : 10) - 7
    } else {
      const c = rnd(0, 16)
      x = w - 4 - c * 10 - 3
      y = (c >= 2 && c < 6 ? 20 : 10) - 7
    }
    dy = rnd(1, 2) * 4
  } else if (zone < 0.6) {
    // off the bottom edge of the top band, drifting down
    const c = rnd(0, cols - 1)
    x = c * 10 + 3
    y = topDepth(c * 10, w) - 7
    dy = rnd(1, 2) * 4
  } else if (zone < 0.8) {
    // off the top of the bottom-left piece, drifting up
    const c = rnd(0, 15)
    x = c * 10 + 3
    y = h - (c < 1 ? 40 : c < 2 ? 30 : c < 8 ? 20 : 10) + 3
    dy = -rnd(1, 2) * 4
  } else {
    // off the top of the bottom-right piece (right edge's grid), drifting up
    const c = rnd(0, 23)
    x = w - 4 - c * 10 - 3
    y = h - (c < 1 ? 30 : c < 10 ? 20 : 10) + 3
    dy = -rnd(1, 2) * 4
  }
  const s = { id: ++strayId, x, y, dx: rnd(-1, 1) * 3, dy }
  strays.value.push(s)
  setTimeout(() => { strays.value = strays.value.filter((t) => t.id !== s.id) }, 1700)
}
function strayLoop() {
  spawnStray()
  strayT = setTimeout(strayLoop, scrolling.value ? rnd(180, 420) : rnd(900, 2200))
}
onMounted(() => { if (!matchMedia('(prefers-reduced-motion: reduce)').matches) strayLoop() })
onBeforeUnmount(() => clearTimeout(strayT))

function pick(i: number, focus = false) {
  if (i < 0 || i >= n.value) return
  step(i)
  if (focus) barEl.value?.querySelectorAll<HTMLButtonElement>('.slot')[i]?.focus()
}
function onKey(e: KeyboardEvent) {
  if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); pick(active.value - 1, true) }
  else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); pick(active.value + 1, true) }
  else if (e.key === 'Enter') navigateTo(current.value.href)
}
</script>

<template>
  <div class="frame">
    <CornerMarks />

    <div ref="jack" class="jack hl-snap" :style="{ '--steps': n, '--extra': `${extra}px`, '--app-h': appH ? `${appH}px` : undefined }">
    <div class="pin">
    <div ref="screenEl" class="screen" :class="[current.rarity, dir, { locked, arrived }]" @touchstart.passive="onTouchStart" @touchend="onTouchEnd">
      <!-- top row: the equipped piece and its name, then the item bar -->
      <header class="head">
        <div class="equipped" aria-hidden="true">
          <Transition name="equip">
            <span :key="current.key" class="equipped-in">
              <img v-if="current.cover && !isVideo(current.cover)" :src="current.cover" alt="">
              <span v-else class="letter display">{{ current.title.slice(0, 1) }}</span>
            </span>
          </Transition>
          <span class="equipped-no">{{ active + 1 }}</span>
        </div>
        <!-- phones: the other pieces either side of the equipped one, rarity and kind below them -->
        <div class="m-side m-prev" aria-hidden="true">
          <button v-for="b in before" :key="b.d" type="button" tabindex="-1" class="slot" :class="[b.h.rarity, Math.abs(b.d) === 1 ? 'near' : 'far']" :title="b.h.title" @click="turn(b.d)">
            <img v-if="b.h.cover && !isVideo(b.h.cover)" :src="b.h.cover" alt="" loading="lazy">
            <span v-else class="letter display">{{ b.h.title.slice(0, 1) }}</span>
          </button>
        </div>
        <div class="m-side m-next" aria-hidden="true">
          <button v-for="a in after" :key="a.d" type="button" tabindex="-1" class="slot" :class="[a.h.rarity, Math.abs(a.d) === 1 ? 'near' : 'far']" :title="a.h.title" @click="turn(a.d)">
            <img v-if="a.h.cover && !isVideo(a.h.cover)" :src="a.h.cover" alt="" loading="lazy">
            <span v-else class="letter display">{{ a.h.title.slice(0, 1) }}</span>
          </button>
        </div>
        <p class="m-tag m-rar label">{{ rarity(current) }}</p>
        <p class="m-tag m-kind label">{{ kind(current) }}</p>
        <Transition name="title">
          <div :key="current.key" class="title">
            <p class="rarity label">
              <span class="gem" aria-hidden="true" />{{ rarity(current) }} · {{ kind(current) }}
              <span v-if="current.tag" class="tag-chip" :style="{ '--tag': current.tag.color }">{{ current.tag.name }}</span>
            </p>
            <h3 class="name display">{{ current.title }}</h3>
          </div>
        </Transition>

        <div
          ref="barEl"
          class="bar"
          :class="{ open }"
          role="listbox"
          aria-label="Equipment"
          aria-orientation="horizontal"
          @keydown="onKey"
        >
          <button
            v-for="(h, i) in items"
            :key="h.key"
            type="button"
            role="option"
            class="slot"
            :class="[h.rarity, { sel: i === active }]"
            :aria-selected="i === active"
            :tabindex="i === active ? 0 : -1"
            :aria-label="`${h.title}, ${kind(h)}`"
            :title="h.title"
            @click="pick(i)"
          >
            <img v-if="h.cover && !isVideo(h.cover)" :src="h.cover" alt="" loading="lazy">
            <span v-else class="letter display">{{ h.title.slice(0, 1) }}</span>
            <span class="slot-no">{{ i + 1 }}</span>
          </button>
          <i class="bar-load" :style="{ transform: `scaleX(${local})` }" aria-hidden="true" />
        </div>
      </header>

      <!-- the picture: fixed in place, only its contents swap -->
      <div ref="artEl" class="art" :class="{ breathe: breathing }">
        <!-- the dot pieces: six layers per grid, one per column in six -->
        <span v-for="i in 6" :key="`l${i}`" class="dots dots-l" :style="{ '--i': i - 1 }" aria-hidden="true" />
        <span v-for="i in 6" :key="`r${i}`" class="dots dots-r" :style="{ '--i': i - 1 }" aria-hidden="true" />
        <!-- stray pixels, under the picture -->
        <span
          v-for="s in strays"
          :key="s.id"
          class="stray"
          :style="{ left: `${s.x}px`, top: `${s.y}px`, '--dx': `${s.dx}px`, '--dy': `${s.dy}px` }"
          aria-hidden="true"
        />
        <Transition name="equip">
          <div :key="current.key" class="art-in">
            <!-- a gallery: the first image large, the rest stacked beside it -->
            <div v-if="current.images.length > 1" class="gallery">
              <img class="g-main" :src="current.images[0]" :alt="current.title">
              <div class="g-side">
                <img v-for="(src, k) in current.images.slice(1, 4)" :key="src" :src="src" :alt="`${current.title}, image ${k + 2}`" loading="lazy">
              </div>
            </div>
            <img v-else-if="current.images.length === 1 && !current.cover?.endsWith('.mp4')" class="art-img" :src="current.images[0]" :alt="current.title">
            <video v-else-if="isVideo(current.cover)" class="art-img" :src="current.cover!" muted loop playsinline autoplay preload="metadata" />
            <template v-else-if="current.cover">
              <img class="art-img" :src="current.cover" :alt="current.title">
            </template>
            <span v-else class="art-none display" aria-hidden="true">{{ current.title.slice(0, 1) }}</span>
          </div>
        </Transition>
        <!-- phones: arrows slide in from the screen's edges once the window arrives -->
        <button type="button" class="m-arrow m-arrow-l" aria-label="Previous highlight" @click="turn(-1)">
          <svg viewBox="0 0 5 9" width="15" height="27" shape-rendering="crispEdges" aria-hidden="true"><path d="M4 0h1v1H4zM3 1h1v1H3zM2 2h1v1H2zM1 3h1v1H1zM0 4h1v1H0zM1 5h1v1H1zM2 6h1v1H2zM3 7h1v1H3zM4 8h1v1H4zM4 1h1v1H4zM3 2h1v1H3zM2 3h1v1H2zM1 4h1v1H1zM2 5h1v1H2zM3 6h1v1H3zM4 7h1v1H4z" /></svg>
        </button>
        <button type="button" class="m-arrow m-arrow-r" aria-label="Next highlight" @click="turn(1)">
          <svg viewBox="0 0 5 9" width="15" height="27" shape-rendering="crispEdges" aria-hidden="true"><path d="M0 0h1v1H0zM1 1h1v1H1zM2 2h1v1H2zM3 3h1v1H3zM4 4h1v1H4zM3 5h1v1H3zM2 6h1v1H2zM1 7h1v1H1zM0 8h1v1H0zM0 1h1v1H0zM1 2h1v1H1zM2 3h1v1H2zM3 4h1v1H3zM2 5h1v1H2zM1 6h1v1H1zM0 7h1v1H0z" /></svg>
        </button>
        <!-- skills float over the picture's bottom-left corner -->
        <Transition name="stats">
          <div v-if="current.stack.length" :key="current.key" class="skills">
            <p class="skills-head label">Skills</p>
            <ul aria-label="Stack"><li v-for="s in current.stack" :key="s"><UiTag>{{ s }}</UiTag></li></ul>
          </div>
        </Transition>
      </div>

      <!-- stats -->
      <Transition name="stats">
        <section :key="current.key" class="stats" aria-live="polite">
          <div class="stats-body">
            <p class="flavour">“{{ current.summary }}”</p>
            <p v-if="current.set" class="set" :title="current.set.when">
              <RarityIcon :rarity="current.rarity" :size="22" class="set-icon" />
              <span class="set-lead">Part of the</span>
              <span class="set-line"><b class="set-name">{{ current.set.name }}</b> set.</span>
            </p>
            <dl class="attrs">
              <div v-for="f in current.facts" :key="f.label"><dt class="label">{{ f.label }}</dt><dd>{{ f.value }}</dd></div>
            </dl>
          </div>
          <NuxtLink :to="current.href" class="use label">Inspect ▶</NuxtLink>
        </section>
      </Transition>
    </div>
    </div>
    <!-- resting points, one per item: the page eases onto these when you stop scrolling -->
    <i
      v-for="(y, i) in pinned ? snaps : []"
      :key="i"
      class="snap"
      :style="{ top: `${y}px`, scrollMarginTop: `${pinTopPx}px` }"
      aria-hidden="true"
    />
    </div>
  </div>
</template>

<style scoped>
.frame { position: relative; width: 100%; max-width: var(--w-frame); margin-inline: auto; border-left: var(--b-line); border-right: var(--b-line); background: color-mix(in srgb, var(--c-bg) 70%, transparent); }

/* ---------- the window ---------- */
.screen {
  /* rarity colours: desaturated gold, tangerine orange, light blue */
  --legendary: #d6b25e;
  --radiant: #ff8c42;
  --mythic: #8fd0ff;
  --rare: var(--legendary);
  --slot: 44px;
  display: grid;
  grid-template-areas: 'head' 'art' 'stats';
  gap: 4px;
  margin: var(--s-3) var(--s-2);
  background: var(--c-bg-deep);
  border: 2px solid var(--c-line);
  box-shadow: 6px 6px 0 #000;
}
.screen.radiant { --rare: var(--radiant); }
.screen.mythic { --rare: var(--mythic); }

/* ---------- top row ---------- */
.head {
  grid-area: head;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  grid-template-areas: 'eq title' 'bar bar';
  align-items: center;
  gap: var(--s-3);
  padding: var(--s-3) var(--s-4);
  background: #000;
  border-bottom: 2px solid var(--c-line);
}
.equipped {
  grid-area: eq;
  position: relative;
  width: 56px;
  height: 56px;
  padding: 4px;
  background: color-mix(in srgb, var(--c-card) 65%, #000);
  border: 2px solid #fff;
  box-shadow: 0 0 0 2px #000, 0 0 0 4px var(--rare);
  transition: box-shadow 0.2s steps(3);
}
.equipped-in { position: absolute; inset: 0; display: block; }
.equipped img { display: block; width: 100%; height: 100%; object-fit: cover; }
.equipped-no { position: absolute; left: 4px; top: 1px; font-family: var(--f-display); font-size: var(--t-xs); color: #fff; text-shadow: 1px 1px 0 #000; }
.letter { display: grid; place-items: center; height: 100%; font-size: var(--t-xl); line-height: 1; color: var(--rare); }
.title { grid-area: title; display: grid; gap: 4px; min-width: 0; }
.rarity { display: flex; flex-wrap: wrap; align-items: center; gap: var(--s-2); margin: 0; color: var(--rare); }
.gem { width: 9px; height: 9px; background: var(--rare); transform: rotate(45deg); box-shadow: 0 0 6px var(--rare); }
.name { margin: 0; font-size: clamp(var(--t-lg), 2vw, var(--t-2xl)); line-height: 1.05; overflow-wrap: anywhere; color: var(--c-text); text-shadow: 2px 2px 0 #000; }

/* the item bar: minimised pips, opening into slots */
.bar { grid-area: bar; position: relative; display: flex; align-items: center; gap: 6px; padding-bottom: 6px; }
.slot {
  position: relative;
  flex: none;
  width: 14px;
  height: 14px;
  padding: 0;
  overflow: hidden;
  cursor: pointer;
  background: color-mix(in srgb, var(--c-card) 65%, #000);
  border: 2px solid color-mix(in srgb, var(--c-line) 80%, #000);
  transition: width 0.22s steps(5), height 0.22s steps(5), padding 0.22s steps(5);
}
.slot img { display: block; width: 100%; height: 100%; object-fit: cover; opacity: 0; transition: opacity 0.15s steps(3); }
.slot .letter { font-size: var(--t-md); opacity: 0; transition: opacity 0.15s steps(3); }
.slot-no { position: absolute; left: 3px; top: 0; font-family: var(--f-display); font-size: var(--t-xs); color: #fff; text-shadow: 1px 1px 0 #000; opacity: 0; }
.slot.legendary { --tone: var(--legendary); }
.slot.radiant { --tone: var(--radiant); }
.slot.mythic { --tone: var(--mythic); }
.slot { border-color: color-mix(in srgb, var(--tone) 55%, #000); }
.slot .letter { color: var(--tone); }
.slot.sel { background: var(--rare); border-color: #fff; }
.slot:focus-visible { outline: 2px dashed var(--c-text); outline-offset: 3px; }
.bar-load { position: absolute; left: 0; bottom: 0; width: 100%; height: 2px; background: var(--rare); transform-origin: left; opacity: 0.8; }
/* open: full slots with their pictures */
.bar.open .slot, .bar:hover .slot, .bar:focus-within .slot { width: var(--slot); height: var(--slot); padding: 3px; }
.bar.open .slot img, .bar:hover .slot img, .bar:focus-within .slot img,
.bar.open .slot .letter, .bar:hover .slot .letter, .bar:focus-within .slot .letter,
.bar.open .slot-no, .bar:hover .slot-no, .bar:focus-within .slot-no { opacity: 1; }
.bar.open .slot.sel, .bar:hover .slot.sel, .bar:focus-within .slot.sel { background: color-mix(in srgb, var(--c-card) 65%, #000); box-shadow: 0 0 0 2px #000, 0 0 0 4px var(--rare); }
.slot:hover { filter: brightness(1.15); }

/* ---------- the picture ---------- */
.art {
  grid-area: art;
  position: relative;
  aspect-ratio: 16 / 10;
  overflow: hidden;
  /* the backdrop: a soft wash of the rarity colour at the top and the bottom */
  background:
    linear-gradient(180deg, color-mix(in srgb, var(--rare) 12%, transparent), color-mix(in srgb, var(--rare) 5%, transparent) 70px, transparent 170px),
    linear-gradient(0deg, color-mix(in srgb, var(--rare) 7%, transparent), color-mix(in srgb, var(--rare) 2%, transparent) 50px, transparent 120px),
    var(--c-bg-deep);
  transition: background-color 0.2s steps(3);
}
/*
 * Dots in the rarity colour, on a 10px block grid. Each piece is drawn as six
 * layers, each holding every sixth column, so the columns can breathe one
 * after another in a wave. The .dots-l layers hold the top band and the
 * bottom-left piece on the left edge's grid; the .dots-r layers hold only the
 * bottom-right piece, on the right edge's grid.
 *  - top band, whole width: 7 blocks deep, 8 from 40% in, 9 at the far left;
 *    one block shallower for 12 blocks, starting 8 blocks in from the right
 *  - bottom left: 2 blocks tall and 8 long, rising steeply to 4 at the wall,
 *    then a 1-block tail for 8 more
 *  - bottom right: 2 blocks tall and 10 long, 3 at the very right,
 *    then a 1-block tail for 14 more
 */
.dots {
  --d: linear-gradient(#000 0 0);
  --hb: 80px;
  position: absolute;
  inset: 0;
  /* square pixel dots: a 3px square, in every sixth 10px column (this layer's) */
  background: conic-gradient(from 270deg at 3px 3px, color-mix(in srgb, var(--rare) 70%, transparent) 90deg, transparent 0) calc(3px + var(--i) * 10px) 3px / 60px 10px;
  pointer-events: none;
}
.dots-l {
  -webkit-mask:
    var(--d) left 0 top 0 / calc(100% - 200px) calc(var(--hb) - 10px) no-repeat,
    var(--d) right 80px top 0 / 120px calc(var(--hb) - 20px) no-repeat,
    var(--d) right 0 top 0 / 80px calc(var(--hb) - 10px) no-repeat,
    var(--d) left 0 top 0 / 40% var(--hb) no-repeat,
    var(--d) left 0 top 0 / 18% calc(var(--hb) + 10px) no-repeat,
    var(--d) left 0 bottom 0 / 80px 20px no-repeat,
    var(--d) left 0 bottom 0 / 20px 30px no-repeat,
    var(--d) left 0 bottom 0 / 10px 40px no-repeat,
    var(--d) left 0 bottom 0 / 160px 10px no-repeat;
  mask:
    var(--d) left 0 top 0 / calc(100% - 200px) calc(var(--hb) - 10px) no-repeat,
    var(--d) right 80px top 0 / 120px calc(var(--hb) - 20px) no-repeat,
    var(--d) right 0 top 0 / 80px calc(var(--hb) - 10px) no-repeat,
    var(--d) left 0 top 0 / 40% var(--hb) no-repeat,
    var(--d) left 0 top 0 / 18% calc(var(--hb) + 10px) no-repeat,
    var(--d) left 0 bottom 0 / 80px 20px no-repeat,
    var(--d) left 0 bottom 0 / 20px 30px no-repeat,
    var(--d) left 0 bottom 0 / 10px 40px no-repeat,
    var(--d) left 0 bottom 0 / 160px 10px no-repeat;
}
.dots-r {
  background-position: right calc(var(--i) * 10px - 46px) top 3px;
  -webkit-mask:
    var(--d) right 0 bottom 0 / 100px 20px no-repeat,
    var(--d) right 0 bottom 0 / 10px 30px no-repeat,
    var(--d) right 0 bottom 0 / 240px 10px no-repeat;
  mask:
    var(--d) right 0 bottom 0 / 100px 20px no-repeat,
    var(--d) right 0 bottom 0 / 10px 30px no-repeat,
    var(--d) right 0 bottom 0 / 240px 10px no-repeat;
}
.art-in { position: absolute; z-index: 1; inset: var(--s-3); } /* above the dot layers */
.art-fill { position: absolute; inset: -10%; width: 120%; height: 120%; object-fit: cover; filter: blur(18px) brightness(0.4) saturate(1.2); }
.gallery { position: relative; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 30%); gap: var(--s-2); width: 100%; height: 100%; }
.gallery img { display: block; width: 100%; height: 100%; min-height: 0; object-fit: contain; filter: drop-shadow(4px 4px 0 #000); }
.g-side { display: grid; grid-auto-rows: minmax(0, 1fr); gap: var(--s-2); min-height: 0; align-content: center; }
.g-side img { max-height: 100%; }
.art-img { position: relative; display: block; width: 100%; height: 100%; object-fit: contain; filter: drop-shadow(4px 4px 0 #000); }
.art-none { display: grid; place-items: center; height: 100%; font-size: 7rem; color: var(--rare); text-shadow: 4px 4px 0 #000; }
.equip-enter-active { transition: opacity 0.24s steps(4), transform 0.24s steps(4); }
.equip-leave-active { transition: opacity 0.2s steps(4), transform 0.2s steps(4); }
.equip-enter-from, .equip-leave-to { opacity: 0; }
/* swaps slide with the scroll: the new piece comes up from below going forward, down from above going back */
.fwd .equip-enter-from, .back .equip-leave-to { transform: translateY(8px); }
.fwd .equip-leave-to, .back .equip-enter-from { transform: translateY(-8px); }
.title-enter-active, .title-leave-active { transition: opacity 0.2s steps(4), transform 0.2s steps(4); }
.title-enter-from, .title-leave-to { opacity: 0; }
.fwd .title-enter-from, .back .title-leave-to { transform: translateY(6px); }
.fwd .title-leave-to, .back .title-enter-from { transform: translateY(-6px); }

/* ---------- stats ---------- */
.stats { grid-area: stats; display: flex; flex-direction: column; min-width: 0; min-height: 0; background: rgb(0 0 0 / 0.35); }
.stats-body { display: grid; flex: 1; align-content: start; gap: var(--s-3); min-height: 0; padding: var(--s-4); }
.flavour { margin: 0; font-style: italic; color: var(--c-muted); }
.attrs { display: grid; gap: 4px; margin: 0; padding: var(--s-2) var(--s-3); background: var(--c-bg); border: 1px solid var(--c-line); }
.attrs { gap: var(--s-2); }
.attrs div { display: grid; gap: 2px; } /* label above its value */
/* set item: a project made during a role, in the piece's rarity colour */
.set {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  gap: 2px var(--s-2);
  margin: 0;
  padding: var(--s-2) var(--s-3);
  font-size: var(--t-sm);
  color: var(--c-muted);
  background: color-mix(in srgb, var(--rare) 10%, transparent);
  border: 1px dashed color-mix(in srgb, var(--rare) 60%, transparent);
}
.set-icon { grid-row: span 2; filter: drop-shadow(1px 1px 0 #000); }
.set-line { color: var(--c-text); }
.set-name { padding: 0 6px; font-weight: 400; color: #000; background: var(--rare); }
.attrs dt { color: var(--rare); }
.attrs dd { margin: 0; font-size: var(--t-sm); }
.skills {
  position: absolute;
  left: var(--s-3);
  bottom: var(--s-3);
  z-index: 1;
  max-width: calc(100% - var(--s-3) * 2);
}
/* no box: just the eyebrow and the skill tags, floating on the picture */
.skills-head { margin: 0 0 var(--s-1); color: var(--rare); text-shadow: 1px 1px 0 #000, 0 0 6px #000; }
.skills :deep(.tag) { box-shadow: 2px 2px 0 #000; }
.skills ul { display: flex; flex-wrap: wrap; gap: var(--s-1); padding: 0; margin: 0; list-style: none; }
.use { flex: none; padding: var(--s-2) var(--s-4); color: #000; background: var(--rare); text-decoration: none; }
.use:hover { filter: brightness(1.1); }
.stats-enter-active, .stats-leave-active { transition: opacity 0.22s steps(4); }
.stats-leave-active { pointer-events: none; } /* the outgoing panel sits under the new one for a moment */
.stats-enter-from, .stats-leave-to { opacity: 0; }

/* ---------- wide screens: pinned; bar beside the title; picture | stats ---------- */
@media (min-width: 60rem) {
  .jack { position: relative; height: calc(var(--steps) * 70vh + 30vh); }
  .pin {
    position: sticky;
    top: calc(var(--nav-h) + var(--zone-bar-h));
    display: flex;
    flex-direction: column;
    height: calc(100vh - var(--nav-h) - var(--zone-bar-h) - 4px);
    min-height: 28rem;
    padding: var(--s-2) 0;
  }
  .screen {
    flex: 1;
    min-height: 0;
    margin-block: 0;
    grid-template-areas: 'art stats';
    grid-template-columns: minmax(0, 1fr) minmax(15rem, 30%);
    grid-template-rows: minmax(0, 1fr);
  }
  /* the header: a floating block over the top of the picture's backdrop */
  .head {
    grid-area: art;
    align-self: start;
    justify-self: start;
    position: relative;
    z-index: 2;
    max-width: calc(100% - 16px);
    margin: 4px 8px;
    grid-template-columns: auto minmax(0, 1fr);
    grid-template-areas: 'eq title';
    padding: var(--s-2) var(--s-4) var(--s-2) var(--s-2);
    border: 2px solid var(--c-line);
    box-shadow: 4px 4px 0 #000;
  }
  /* the picture sits below the header, the same box for every piece */
  .art-in { inset: 96px var(--s-3) var(--s-3); }
  .rarity { flex-wrap: nowrap; white-space: nowrap; }
  .name { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  /* the bar hangs from under the equipped slot, down into the screen */
  .bar {
    position: absolute;
    top: calc(100% + 2px + var(--s-2));
    left: var(--s-2);
    flex-direction: column;
    align-items: flex-start; /* flush with the equipped slot's left edge */
    gap: 6px;
    padding: 0;
  }
  /* folded: 30% size, still a column */
  .slot { width: calc(var(--slot) * 0.3); height: calc(var(--slot) * 0.3); border-width: 1px; box-shadow: 1px 1px 0 #000; }
  .bar.open .slot, .bar:hover .slot, .bar:focus-within .slot { border-width: 2px; box-shadow: 2px 2px 0 #000; }
  .bar.open .slot.sel, .bar:hover .slot.sel, .bar:focus-within .slot.sel { box-shadow: 0 0 0 2px #000, 0 0 0 4px var(--rare); }
  .bar.open, .bar:hover, .bar:focus-within { gap: 8px; }
  .bar-load { display: none; }
  /* the picture fills its cell; the cell is the same for every piece */
  .art { aspect-ratio: auto; min-height: 0; }
  .stats-body { overflow-y: auto; }
}
/* while scrolling, each dot column breathes up and down in 1px steps, the next column a beat behind */
.art.breathe .dots { animation: breathe 0.9s steps(3, jump-none) infinite alternate; animation-delay: calc(var(--i) * -0.15s); }
@keyframes breathe {
  from { transform: translateY(0); opacity: 0.7; }
  to { transform: translateY(-2px); opacity: 1; }
}
/* a stray pixel: blinks on, drifts off its piece in steps, blinks out */
.stray {
  position: absolute;
  width: 3px;
  height: 3px;
  background: var(--rare);
  box-shadow: 0 0 4px color-mix(in srgb, var(--rare) 60%, transparent);
  opacity: 0;
  pointer-events: none;
  animation: stray 1.6s step-end forwards; /* each frame holds: whole-pixel jumps */
}
@keyframes stray {
  0% { opacity: 0; transform: translate(0, 0); }
  12% { opacity: 1; transform: translate(0, 0); }
  32% { opacity: 1; transform: translate(0, calc(var(--dy) * 0.25)); }
  52% { opacity: 1; transform: translate(calc(var(--dx) / 3), calc(var(--dy) * 0.5)); }
  70% { opacity: 0.6; transform: translate(calc(var(--dx) * 2 / 3), calc(var(--dy) * 0.75)); }
  86% { opacity: 0.3; transform: translate(var(--dx), var(--dy)); }
  100% { opacity: 0; transform: translate(var(--dx), var(--dy)); }
}

/* phone-only header pieces */
.m-side, .m-tag { display: none; }

/*
 * ---------- phones: the header on a 5-row grid ----------
 * The black header is five 12px rows (60px). The equipped piece (60px) starts
 * at row 2, so the header ends at 80% of it and the last fifth hangs below.
 * Around it, five places with it in the middle: the direct neighbours take two
 * rows, the ones beyond them one, in the top rows; rarity and kind sit in the
 * bottom rows. The title floats under the piece, over the top of the picture,
 * which starts right where the header ends.
 */
@media (max-width: 59.99rem) {
  /* the window fills what's left under the site header and the section track, to 2px off the bottom */
  /*
   * The runway: one window tall plus a stretch (35% of the screen) where the window
   * stays pinned, so scrolling that carries on after the stop (a phone's momentum)
   * doesn't slide the header up under the section bar.
   */
  .jack { position: relative; height: calc(var(--app-h, 100svh) * 1.35 - var(--nav-h) - var(--zone-bar-h) - env(safe-area-inset-bottom, 0px) + var(--extra, 0px)); }
  .pin {
    position: sticky;
    top: calc(var(--nav-h) + var(--zone-bar-h));
    display: flex;
    flex-direction: column;
    height: calc(var(--app-h, 100svh) - var(--nav-h) - var(--zone-bar-h) - env(safe-area-inset-bottom, 0px)); /* Inspect lands 2px off the bottom, past the window's border */
  }
  .screen { flex: 1; min-height: 0; margin: 0 var(--s-2); row-gap: 0; grid-template-rows: auto auto minmax(0, 1fr); }
  .stats { margin-top: 4px; min-height: 0; }
  .stats-body { overflow: hidden; } /* moved by the page scroll, not by hand */
  .skills { display: none; }
  .head {
    --row: 12px;
    position: relative;
    grid-template-columns: minmax(0, 1fr) calc(var(--row) * 5) minmax(0, 1fr);
    grid-template-rows: repeat(5, var(--row));
    grid-template-areas: none;
    gap: 0 calc(var(--s-2) + 4px); /* 4px clear of the piece's outer ring */
    padding: 0 var(--s-3);
    background: #000;
    border-bottom: 2px solid var(--c-line);
  }
  .equipped {
    grid-row: 2;
    grid-column: 2;
    align-self: start;
    margin-top: 2px; /* with the 2px bottom border, the header ends exactly 80% down the piece */
    z-index: 3;
    width: calc(var(--row) * 5);
    height: calc(var(--row) * 5);
  }
  .bar, .title .rarity, .tag-chip { display: none; }

  .m-side { display: flex; grid-row: 1 / 3; align-items: center; gap: 4px; min-width: 0; }
  .m-prev { grid-column: 1; justify-content: flex-end; }
  .m-next { grid-column: 3; justify-content: flex-start; }
  /* places are fixed; on a change only the colours shift into the new piece's */
  .m-side .slot { padding: 1px; border-width: 2px; transition: background-color 0.3s steps(4), border-color 0.3s steps(4); }
  .m-side .slot.near { width: calc(var(--row) * 2); height: calc(var(--row) * 2); }
  .m-side .slot.far { width: var(--row); height: var(--row); padding: 0; border-width: 1px; background: color-mix(in srgb, var(--tone) 45%, #000); }
  .m-side .slot img, .m-side .slot .letter { opacity: 1; }
  .m-side .slot .letter { font-size: var(--t-xs); }
  .m-side .slot.far img, .m-side .slot.far .letter { display: none; }

  .m-tag { display: flex; grid-row: 3 / 6; align-items: center; gap: var(--s-2); min-width: 0; margin: 0; color: var(--rare); white-space: nowrap; }
  .m-rar { grid-column: 1; justify-content: flex-end; }
  .m-kind { grid-column: 3; justify-content: flex-start; overflow: hidden; text-overflow: ellipsis; }

  /* the title floats under the piece, over the picture */
  .title {
    position: absolute;
    top: calc(var(--row) * 6 + 4px);
    left: var(--s-3);
    right: var(--s-3);
    z-index: 3;
    margin: 0;
    text-align: center;
    pointer-events: none;
  }
  /* a low shade on the letters: bright on top, sinking toward the rarity colour at the foot */
  .name {
    font-size: var(--t-xl);
    color: transparent;
    background: linear-gradient(180deg, #fff 45%, color-mix(in srgb, var(--rare) 45%, #8a8a8a));
    -webkit-background-clip: text;
    background-clip: text;
    text-shadow: none;
    filter: drop-shadow(0 2px 0 rgb(0 0 0 / 0.55));
  }
  /* the picture: 12px taller than 16:10, with room at its top for the floating title */
  .art { box-sizing: content-box; padding-bottom: 12px; }
  .art-in { inset: 52px var(--s-3) var(--s-3); }
  /* the top dots echo the bottom pieces without copying them, 1 block at their thinnest:
     top left 1 deep for 11, 2 for the first 3, 3 at the wall, plus a loose 4-block bit further on;
     top right 1 deep for 17, with a 2-deep step of 4 set 2 blocks in from the wall */
  .dots-l {
    -webkit-mask:
    var(--d) left 0 top 0 / 110px 10px no-repeat,
    var(--d) left 150px top 0 / 40px 10px no-repeat,
    var(--d) left 0 top 0 / 30px 20px no-repeat,
    var(--d) left 0 top 0 / 10px 30px no-repeat,
    var(--d) left 0 bottom 0 / 80px 20px no-repeat,
    var(--d) left 0 bottom 0 / 20px 30px no-repeat,
    var(--d) left 0 bottom 0 / 10px 40px no-repeat,
    var(--d) left 0 bottom 0 / 160px 10px no-repeat;
    mask:
    var(--d) left 0 top 0 / 110px 10px no-repeat,
    var(--d) left 150px top 0 / 40px 10px no-repeat,
    var(--d) left 0 top 0 / 30px 20px no-repeat,
    var(--d) left 0 top 0 / 10px 30px no-repeat,
    var(--d) left 0 bottom 0 / 80px 20px no-repeat,
    var(--d) left 0 bottom 0 / 20px 30px no-repeat,
    var(--d) left 0 bottom 0 / 10px 40px no-repeat,
    var(--d) left 0 bottom 0 / 160px 10px no-repeat;
  }
  .dots-r {
    -webkit-mask:
    var(--d) right 0 top 0 / 170px 10px no-repeat,
    var(--d) right 20px top 0 / 40px 20px no-repeat,
    var(--d) right 0 bottom 0 / 100px 20px no-repeat,
    var(--d) right 0 bottom 0 / 10px 30px no-repeat,
    var(--d) right 0 bottom 0 / 240px 10px no-repeat;
    mask:
    var(--d) right 0 top 0 / 170px 10px no-repeat,
    var(--d) right 20px top 0 / 40px 20px no-repeat,
    var(--d) right 0 bottom 0 / 100px 20px no-repeat,
    var(--d) right 0 bottom 0 / 10px 30px no-repeat,
    var(--d) right 0 bottom 0 / 240px 10px no-repeat;
  }
}

/* ---------- phones: swipe sideways; swaps slide left and right ---------- */
.m-arrow { display: none; }
@media (max-width: 59.99rem) {
  .screen { touch-action: pan-y; }
  .m-arrow {
    display: grid;
    place-items: center;
    position: absolute;
    top: 50%;
    z-index: 3;
    width: 36px;
    height: 56px;
    margin-top: -28px;
    padding: 0;
    color: var(--rare);
    background: rgb(0 0 0 / 0.55);
    border: 0;
    cursor: pointer;
    filter: drop-shadow(2px 2px 0 #000);
    transition: transform 0.36s steps(6);
  }
  .m-arrow svg { fill: currentColor; }
  /* parked just off the edges until the window arrives, then they slide in and nudge now and then */
  .m-arrow-l { left: 0; transform: translateX(-110%); }
  .m-arrow-r { right: 0; transform: translateX(110%); }
  .arrived .m-arrow { transform: none; }
  .arrived .m-arrow-l svg { animation: nudge-l 2.4s steps(1) 0.6s infinite; }
  .arrived .m-arrow-r svg { animation: nudge-r 2.4s steps(1) 0.6s infinite; }
  .locked .m-arrow { color: #fff; }
  .fwd .equip-enter-from, .back .equip-leave-to,
  .fwd .title-enter-from, .back .title-leave-to { transform: translateX(16px); }
  .fwd .equip-leave-to, .back .equip-enter-from,
  .fwd .title-leave-to, .back .title-enter-from { transform: translateX(-16px); }
}
@keyframes nudge-l { 0%, 100% { transform: none; } 80% { transform: translateX(-3px); } 90% { transform: translateX(-1px); } }
@keyframes nudge-r { 0%, 100% { transform: none; } 80% { transform: translateX(3px); } 90% { transform: translateX(1px); } }
@media (max-width: 59.99rem) {
  .screen { scroll-margin-top: calc(var(--nav-h) + var(--zone-bar-h)); } /* the stop: right on the track's bottom edge */
  .locked { box-shadow: 6px 6px 0 #000, 0 0 0 2px var(--rare); }
}

@media (prefers-reduced-motion: reduce) {
  .art.breathe .dots, .stray { animation: none; }
  .m-arrow, .m-arrow svg { transition: none; animation: none; }
  .slot, .slot img, .slot .letter { transition: none; }
  .equip-enter-active, .equip-leave-active, .stats-enter-active, .stats-leave-active, .title-enter-active, .title-leave-active { transition: none; }
}

.snap { position: absolute; left: 0; width: 1px; height: 1px; pointer-events: none; scroll-snap-align: start; }
</style>

<style>
/* only these resting points snap; the rest of the page scrolls freely */
@media (min-width: 60rem) and (prefers-reduced-motion: no-preference) {
  html:has(.hl-snap) { scroll-snap-type: y proximity; }
}

</style>
