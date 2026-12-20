<script setup lang="ts">
/*
 * The Experiences TV. When the section reaches the top it switches on (a CRT
 * line opening up) and sticks flush under the section bar. Its header reads
 * "Now playing" and the role's name. Under the screen is a tape slot: a lip in
 * front, the opening behind the cards, so each card looks like it's being fed
 * in. Cards snap with their top just under the lip, unclipped; the card at the
 * slot is on air and its photos pop up as browser windows, then settle in a
 * touch bigger. The windows can be moved by their title bar, resized by the corner
 * grip and minimized (_) to a row of title bars at the bottom (composables/useDesk.ts).
 * A card fed in lands in the dock (1, 2, 3…). At the "more
 * experiences" teaser the TV loses signal and glitches. Narrow screens: no TV.
 */
export interface TvChannel { key: string; title: string; role: string; photos: string[] }
/*
 * Each ticket is read by the slot's scanner before it plays: the read starts as
 * it comes into view; two diagonal fronts come down from the top corners, the
 * unread part narrowing as an isosceles trapezoid until it's gone. Once read,
 * the TV switches to it.
 */
const props = defineProps<{ channels: TvChannel[]; list: HTMLElement | null; more: HTMLElement | null }>()
/* b: the read is timed, not scrolled: 12 hard steps, 0.1 s each, over the whole ticket */
const SCAN_STEPS = 12
const SCAN_MS = 100
const scanned = new Set<number>()
let scanT: ReturnType<typeof setInterval> | undefined
function startScan(k: number) {
  clearInterval(scanT)
  scanning.value = k
  scanP.value = 0
  let n = 0
  scanT = setInterval(() => {
    n++
    scanP.value = Math.min(1, n / SCAN_STEPS)
    if (n <= SCAN_STEPS) { paintScan(); return } // the last step paints the ticket fully read
    {
      clearInterval(scanT)
      scanned.add(k)
      scanning.value = -1
      // read: the ticket blinks once in orange
      const el = props.list?.children[k] as HTMLElement | undefined
      if (el) { el.setAttribute('data-read', ''); setTimeout(() => el.removeAttribute('data-read'), 420) }
      update()
    }
  }, SCAN_MS)
  paintScan()
}
const FRONT = 0.22 // the front's width, in t
const pt = ([x, y]: [number, number]) => `${x.toFixed(2)}% ${y.toFixed(2)}%`
const mirror = ([x, y]: [number, number]): [number, number] => [100 - x, y]
/*
 * The fronts, u + K(1 - v) <= t (u: 0 at the outer edge to
 * 1 in the middle, v: 0 at the bottom to 1 at the top), t running 0 → 1 + K.
 * Once t > K a front spans the full height, so the unread part is an isosceles
 * trapezoid, narrower at the top, closing to nothing.
 */
const K = 0.6
type P = [number, number]
function endsC(t: number): [P, P] {
  const a: P = t <= 1 ? [t * 50, 0] : [50, ((t - 1) / K) * 100] // on the top, or the middle
  const b: P = t <= K ? [0, (t / K) * 100] : [Math.min(t - K, 1) * 50, 100] // on the outer edge, or the bottom
  return [a, b]
}
function readPolyC(t: number) {
  if (t <= 0) return 'polygon(0 0, 0 0, 0 0)'
  if (t >= 1 + K) return 'polygon(0 0, 100% 0, 100% 100%, 0 100%)'
  const [a, b] = endsC(t)
  const left: P[] = [[0, 0], ...(t > 1 ? [[50, 0] as P] : []), a, b, ...(t > K ? [[0, 100] as P] : [])]
  return `polygon(${[...left, [0, 0] as P, [100, 0] as P, ...left.slice(1).map(mirror).reverse(), [100, 0] as P].map(pt).join(', ')})`
}
function frontPolyC(t: number) {
  if (t <= 0 || t >= 1 + K + FRONT) return 'polygon(0 0, 0 0, 0 0)'
  const o = endsC(Math.min(t, 1 + K)), i = endsC(Math.max(t - FRONT, 0))
  const l: P[] = [i[0], o[0], o[1], i[1], i[0]]
  return `polygon(${[...l, ...l.map(mirror)].map(pt).join(', ')})`
}
function paintScan() {
  const items = props.list ? ([...props.list.children] as HTMLElement[]) : []
  items.forEach((el, k) => {
    el.toggleAttribute('data-scan', k === scanning.value)
    if (k !== scanning.value) return
    el.style.setProperty('--scan', String(scanP.value))
    const t = scanP.value * (1 + K + FRONT)
    el.style.setProperty('--scan-read', readPolyC(t - FRONT))
    el.style.setProperty('--scan-front', frontPolyC(t))
  })
}
const scanning = ref(-1) // b: the ticket being read
const scanP = ref(0)

const tv = ref<HTMLElement>()
const on = ref(false)
const active = ref(0) // the ticket on air (-1: none yet)
const glitch = ref(false)
const settled = ref(false) // scrolling has stopped: the photos settle in

const MAX_WINDOWS = 4
const channel = computed(() => (active.value >= 0 ? props.channels[active.value] : undefined))
const windows = computed(() => (glitch.value || !channel.value ? [] : channel.value.photos.slice(0, MAX_WINDOWS).map((src, i) => ({ src, i, key: `${channel.value!.key}-${i}` }))))
const name = (i: number) => `IMG_${String(i + 1).padStart(2, '0')}`

/* the windows can be moved, resized and minimized; untouched ones keep the cascade from the CSS */
const stage = ref<HTMLElement>()
const barH = () => stage.value?.querySelector<HTMLElement>('.win-bar')?.offsetHeight ?? 21
const desk = useDesk(stage, {
  heightOf: (_key, wPx) => barH() + (wPx - 2) / 1.6 + 2, // a 16:10 photo under the bar, 1px borders
  minW: 20,
  onRaise: (key) => { const w = windows.value.find((x) => x.key === key); if (w) front.value = w.i },
})
const trayHere = computed(() => desk.tray.value.map((key) => windows.value.find((w) => w.key === key)).filter((w): w is NonNullable<typeof w> => !!w))
const pad = (n: number) => String(n).padStart(2, '0')

const stickTop = () => parseFloat(getComputedStyle(tv.value!).top) || 0
const slot = () => tv.value!.getBoundingClientRect().bottom // the lip's lower edge
const FED = 32 // how far past the lip a card's bottom must go to count as fed in

/** Where a card's top rests when snapped: right under the lip */
function setStop() {
  if (!tv.value || !props.list) return
  props.list.style.setProperty('--tv-stop', `${stickTop() + tv.value.offsetHeight}px`)
  tv.value.parentElement?.style.setProperty('--tv-h-px', `${tv.value.offsetHeight}px`) // for the slot opening
}


function update() {
  if (!tv.value || !props.list || !tv.value.offsetParent) return // hidden on phones
  on.value = tv.value.getBoundingClientRect().top <= stickTop() + 1
  const s = slot()
  const items = [...props.list.children] as HTMLElement[]
  // fed in = the card has gone all the way through the slot
  const fed = items.filter((el) => el.getBoundingClientRect().bottom < s + FED).length
  const d = (el: HTMLElement) => s - el.getBoundingClientRect().top // how far its hold has run past the slot
  const stepOf = (el?: HTMLElement) => (el && parseFloat(getComputedStyle(el).getPropertyValue('--step'))) || 150
  let progress = 0
  let read = -1
  {
    const vh = innerHeight
    const tkTop = (el: HTMLElement) => (el.firstElementChild as HTMLElement | null)?.getBoundingClientRect().top ?? Infinity
    if (items[0] && tkTop(items[0]) > vh) { scanned.clear(); clearInterval(scanT); scanning.value = -1 } // list below the screen: read again next time
    let at = -1
    items.forEach((el, k) => { if (d(el) > 2) at = k }) // the ticket that has reached the slot
    // skipped ahead past tickets still waiting: count them as read, read the one at the slot
    if (at >= 0 && !scanned.has(at) && scanning.value < 0) { // never cut a read short: wait for it to finish
      for (let k = 0; k < at; k++) scanned.add(k)
      startScan(at)
    }
    // otherwise a ticket is read as soon as it rises into view at the bottom of the screen
    if (scanning.value < 0) {
      const k = items.findIndex((el, i) => !scanned.has(i) && tkTop(el) < vh * 0.95)
      if (k >= 0) startScan(k)
    }
    let a = at
    while (a >= 0 && !scanned.has(a)) a-- // not read yet: the last one read stays on
    active.value = a
    if (a >= 0) progress = d(items[a]!)
    read = scanning.value
  }
  paintScan()
  void read
  const n = windows.value.length
  front.value = n > 1 ? Math.min(Math.max(Math.floor(progress / stepOf(items[active.value])), 0), n - 1) : 0
  glitch.value = fed >= items.length || (!!props.more && props.more.getBoundingClientRect().top < s)
}

/** Dock icon: snap that card back to the slot */
function tune(i: number) {
  const el = props.list?.children[i] as HTMLElement | undefined
  if (!el || !tv.value) return
  scrollTo({ top: scrollY + el.getBoundingClientRect().top - slot(), behavior: 'smooth' })
}

/**
 * When scrolling stops near a card, snap its top to the slot so the card is
 * whole under the TV. Only while the TV is on and not glitching, and only for
 * a card within reach, so the rest of the page scrolls freely.
 */
const REACH = 140
let snapping = false
function snap() {
  if (!on.value || glitch.value || !props.list || !tv.value) return false
  const stop = slot()
  let best: number | null = null
  for (const el of props.list.children as unknown as HTMLElement[]) {
    const d = el.getBoundingClientRect().top - stop
    if (d > -24 && d < REACH && (best === null || Math.abs(d) < Math.abs(best))) best = d
  }
  if (best === null || Math.abs(best) < 2) return false
  snapping = true
  scrollBy({ top: best, behavior: 'smooth' })
  return true
}

let raf = 0
let rest = 0
const onScroll = () => {
  if (!snapping) settled.value = false
  clearTimeout(rest)
  rest = window.setTimeout(() => {
    if (!snapping && snap()) { rest = window.setTimeout(() => { snapping = false; settled.value = true }, 380); return }
    snapping = false
    settled.value = true // snapped (or nothing to snap to): the photos settle in
  }, 120)
  if (!raf) raf = requestAnimationFrame(() => { raf = 0; update() })
}
const onResize = () => { setStop(); onScroll() }
watch(() => [props.list, props.more], () => nextTick(() => { setStop(); update() }))

/*
 * The photos take turns as you scroll: feeding the on-air ticket through the
 * slot brings each of its photos to the front in order, whole, so each is seen
 * in full at least once. A new channel starts from its first photo.
 */
const front = ref(0) // set in update(), from the scroll
onMounted(() => {
  addEventListener('scroll', onScroll, { passive: true })
  addEventListener('resize', onResize)
  setStop()
  update()
  settled.value = true
})
onBeforeUnmount(() => {
  removeEventListener('scroll', onScroll)
  removeEventListener('resize', onResize)
  cancelAnimationFrame(raf)
  clearTimeout(rest)
  clearInterval(scanT)
})
</script>

<template>
  <div ref="tv" class="tv" :class="{ on, glitch, settled }" aria-label="Experience photos">
    <header class="tv-head">
      <p class="now">
        <template v-if="scanning >= 0 && !glitch && !channel">
          <span class="eyebrow"><i aria-hidden="true" />Reading tape:</span>
          TKT-{{ pad(scanning + 1) }} <span class="read-bar" aria-hidden="true"><i v-for="k in 5" :key="k" :class="{ on: scanP * 5 >= k }" /></span>
        </template>
        <template v-else>
          <span class="eyebrow"><i aria-hidden="true" />{{ glitch ? 'Signal lost:' : channel ? 'Now playing:' : 'Standby:' }}</span>
          {{ glitch ? 'More experiences' : channel ? channel.title : 'Insert a tape' }}<span v-if="channel && !glitch" class="now-role"> · {{ channel.role }}</span>
        </template>
      </p>
      <span v-if="scanning >= 0 && channel && !glitch" class="tv-ch label">READ TKT-{{ pad(scanning + 1) }}<span class="read-bar" aria-hidden="true"><i v-for="k in 5" :key="k" :class="{ on: scanP * 5 >= k }" /></span></span>
      <span v-else class="tv-ch label">{{ glitch ? 'CH ??' : channel ? `CH ${pad(active + 1)}` : 'CH --' }}</span>
    </header>

    <div class="screen">
      <!-- dock: cards already fed in, as numbered icons -->
      <nav class="dock" aria-label="Roles">
        <button
          v-for="(c, i) in channels"
          :key="c.key"
          type="button"
          class="dock-ic"
          :class="{ done: i < active || glitch, cur: i === active && !glitch }"
          :aria-label="`${c.title}: show its photos`"
          @click="tune(i)"
        >
          {{ i + 1 }}
        </button>
      </nav>

      <div ref="stage" class="stage">
        <!-- the card on air: its photos pop up as browser windows -->
        <TransitionGroup name="pop">
          <figure
            v-for="w in windows"
            v-show="!desk.isMin(w.key)"
            :key="w.key"
            class="win"
            data-win
            :class="{ front: w.i === front && windows.length > 1, placed: !!desk.wins.value[w.key] }"
            :style="{ '--i': w.i, ...desk.place(w.key) }"
            @click="front = w.i"
          >
            <figcaption class="win-bar" title="Drag to move" @pointerdown="desk.grab($event, w.key, 'move')" @pointermove="desk.move" @pointerup="desk.drop" @pointercancel="desk.drop">
              <span class="win-dots" aria-hidden="true"><i /><i /><i /></span>
              <span class="win-tab">{{ name(w.i) }}.jpg</span>
              <button type="button" class="win-min" :aria-label="`Minimize ${name(w.i)}`" title="Minimize" @click.stop="desk.minimize(w.key, ($event.currentTarget as HTMLElement).closest('[data-win]'))">_</button>
            </figcaption>
            <img :src="w.src" :alt="`${channel?.title}, photo ${w.i + 1}`" loading="lazy" draggable="false">
            <button
              type="button"
              class="win-grip"
              :aria-label="`Resize ${name(w.i)}: arrow keys`"
              title="Drag to resize"
              @click.stop
              @pointerdown="desk.grab($event, w.key, 'size')"
              @pointermove="desk.move"
              @pointerup="desk.drop"
              @pointercancel="desk.drop"
              @keydown="desk.sizeKey($event, w.key)"
            />
          </figure>
        </TransitionGroup>
        <!-- minimized photos: their title bars, piled up along the bottom -->
        <div v-if="trayHere.length && !glitch" class="tray" aria-label="Minimized photos">
          <button v-for="w in trayHere" :key="w.key" type="button" class="tray-item" :title="`Restore ${name(w.i)}`" @click="desk.restore(w.key)">
            <span class="win-dots" aria-hidden="true"><i /><i /><i /></span>{{ name(w.i) }}.jpg
          </button>
        </div>
        <p v-if="channel && !channel.photos.length && !glitch" class="nosignal">No signal</p>
        <p v-else-if="!channel && !glitch" class="nosignal">{{ scanning >= 0 ? 'Reading…' : 'Insert tape ▼' }}</p>


        <!-- past the list: lost signal, pointing to the rest -->
        <div v-if="glitch" class="static">
          <p class="static-big">MORE EXPERIENCES</p>
          <NuxtLink to="/experience" class="static-link">Tune in: the full changelog ›</NuxtLink>
        </div>
      </div>
    </div>

    <!-- the slot's lip: the front edge the cards slide in under -->
    <div class="lip" aria-hidden="true" />
  </div>
  <!-- the slot's opening, behind the cards -->
  <div class="slot-back" :class="{ scanning: scanning >= 0 && !glitch }" aria-hidden="true">
    <!-- the reader's two lights, either side of the opening: they light up while a ticket is read -->
    <i class="led led-l" /><i class="led led-r" />
  </div>
</template>

<style scoped>
.tv {
  --screen-h: clamp(19.875rem, calc(100vh - var(--nav-h) - var(--zone-bar-h) - 18.125rem), 32.875rem); /* +48px, +36px for the smaller ticket text, then +42px */
  position: sticky;
  top: calc(var(--nav-h) + var(--zone-bar-h)); /* flush under the section bar */
  z-index: 5;
  border: 2px solid var(--c-line);
  border-top: 0;
  border-bottom: 0;
  background: var(--c-bg-deep);
}

.tv-head { display: flex; align-items: center; justify-content: space-between; gap: var(--s-3); padding: var(--s-2) var(--s-3); border-bottom: 1px solid var(--c-line); }
.eyebrow {
  display: inline-flex;
  align-items: center;
  gap: var(--s-2);
  margin-right: var(--s-2);
  vertical-align: 0.2em;
  font-family: var(--f-mono);
  font-size: var(--t-xs);
  letter-spacing: var(--tracking-label);
  text-transform: uppercase;
  color: var(--c-muted);
}
.eyebrow i { width: 8px; height: 8px; background: var(--c-line); }
.tv.on .eyebrow { color: var(--c-accent); }
.tv.on .eyebrow i { background: var(--c-accent); box-shadow: 0 0 6px var(--c-accent); animation: rec 1.2s steps(1) infinite; }
@keyframes rec { 50% { opacity: 0.3; } }
.now { min-width: 0; margin: 0; overflow: hidden; font-family: var(--f-display); font-size: var(--t-xl); line-height: 1.1; white-space: nowrap; text-overflow: ellipsis; color: var(--c-text); }
.now-role { font-family: var(--f-sans); font-size: var(--t-sm); color: var(--c-muted); }
.tv-ch { flex: none; }

/* the screen: a CRT line until the TV switches on */
.screen {
  position: relative;
  display: grid;
  grid-template-columns: 3rem 1fr;
  height: var(--screen-h);
  overflow: hidden;
  transform: scale(0.7, 0.008);
  filter: brightness(3);
}
.tv.on .screen { animation: tv-on 0.6s var(--ease) forwards; }
@keyframes tv-on {
  0% { transform: scale(0.7, 0.008); filter: brightness(3); }
  40% { transform: scale(1, 0.008); filter: brightness(3); }
  100% { transform: none; filter: none; }
}
.screen::after {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: repeating-linear-gradient(transparent 0 2px, rgb(0 0 0 / 0.18) 2px 3px); /* scanlines */
}

.dock { display: flex; flex-direction: column; gap: var(--s-1); padding: var(--s-2) var(--s-1); border-right: 1px solid var(--c-line); }
.dock-ic { width: 100%; aspect-ratio: 1; font-family: var(--f-display); font-size: var(--t-lg); color: var(--c-line); background: transparent; border: 1px dashed var(--c-line); cursor: pointer; }
.dock-ic.cur { color: var(--c-text); border: 1px solid var(--c-text); }
.dock-ic.done { color: var(--c-on-accent); background: var(--c-accent); border: 1px solid var(--c-accent); animation: dock-in 0.35s steps(3); }
@keyframes dock-in { 0% { transform: scale(0.4); } 60% { transform: scale(1.15); } }

.stage { position: relative; min-width: 0; }

/* b: a five-block read meter beside the ticket number */
.read-bar { display: inline-flex; gap: 2px; margin-left: var(--s-2); vertical-align: 0.15em; }
.read-bar i { width: 8px; height: 10px; background: var(--c-line); }
.read-bar i.on { background: #ffd23f; }


/* browser windows, cascading across the screen */
.win {
  position: absolute;
  left: calc(4% + var(--i) * 15%);
  top: calc(8% + var(--i) * 6%);
  z-index: calc(1 + var(--i));
  width: 44%;
  margin: 0;
  background: var(--c-card);
  border: 1px solid var(--c-line);
  box-shadow: 4px 4px 0 var(--c-bg);
  transition: transform 0.28s var(--ease);
}
/* settled after a snap: the cascade opens up a little so each photo shows more */
.tv.settled .win { transform: translate(calc(var(--i) * 6%), calc(var(--i) * -3%)) scale(1.06); }
/* the photo whose turn it is: on top of the pile, lifted, whole */
.win { cursor: pointer; transition: transform 0.28s var(--ease), box-shadow 0.28s var(--ease); }
.win.front { z-index: 10; border-color: var(--c-accent); box-shadow: 6px 6px 0 var(--c-bg); animation: front-pop 0.3s steps(3); }
.tv.settled .win.front { transform: translate(calc(var(--i) * 6%), calc(var(--i) * -3% - 6px)) scale(1.1); }
.win.front .win-tab { color: var(--c-accent); }
@keyframes front-pop { 0% { transform: translateY(10px) scale(0.96); } }
.win-bar { display: flex; align-items: center; gap: var(--s-2); padding: 3px var(--s-2); background: var(--c-bg); border-bottom: 1px solid var(--c-line); font-family: var(--f-mono); font-size: 0.6875rem; }
.win-dots { display: flex; gap: 3px; }
.win-dots i { width: 6px; height: 6px; background: var(--c-line); }
.win-dots i:first-child { background: var(--c-accent); }
.win-tab { padding: 0 var(--s-2); color: var(--c-text); background: var(--c-card); border: 1px solid var(--c-line); border-bottom: 0; }
/* moving, resizing, minimizing (composables/useDesk.ts) */
.win-bar { cursor: grab; touch-action: none; user-select: none; }
.win-bar:active { cursor: grabbing; }
.win-min { margin-left: auto; width: 1.125rem; height: 1rem; padding: 0; border: 1px solid transparent; background: none; color: var(--c-muted); font-family: var(--f-mono); font-size: 0.6875rem; line-height: 1; cursor: pointer; }
.win-min:hover { border-color: var(--c-line); color: var(--c-accent); }
.win-grip {
  position: absolute;
  right: -1px;
  bottom: -1px;
  width: 12px;
  height: 12px;
  padding: 0;
  border: 0;
  background:
    linear-gradient(var(--c-line), var(--c-line)) 100% 100% / 3px 10px no-repeat,
    linear-gradient(var(--c-line), var(--c-line)) 100% 100% / 10px 3px no-repeat,
    linear-gradient(var(--c-line), var(--c-line)) 3px 3px / 3px 3px no-repeat;
  cursor: nwse-resize;
  touch-action: none;
}
.win.front .win-grip { background-image: linear-gradient(var(--c-accent), var(--c-accent)), linear-gradient(var(--c-accent), var(--c-accent)), linear-gradient(var(--c-accent), var(--c-accent)); }
.win-min:focus-visible, .win-grip:focus-visible, .tray-item:focus-visible { outline: var(--focus); outline-offset: 2px; }
/* a window that was moved or resized keeps the place it was given: no cascade, no settle */
.tv.settled .win.placed, .win.placed, .tv.settled .win.placed.front { transform: none; }
.tray { position: absolute; left: var(--s-2); bottom: var(--s-2); z-index: 30; display: flex; flex-wrap: wrap-reverse; gap: var(--s-1); max-width: calc(100% - var(--s-4)); }
.tray-item {
  display: flex;
  align-items: center;
  gap: var(--s-2);
  padding: 3px var(--s-2);
  border: 1px solid var(--c-line);
  background: var(--c-bg);
  color: var(--c-muted);
  font-family: var(--f-mono);
  font-size: 0.6875rem;
  box-shadow: 3px 3px 0 var(--c-bg-deep);
  cursor: pointer;
  animation: tray-in 0.2s steps(3);
}
.tray-item:hover { border-color: var(--c-accent); color: var(--c-text); }
@keyframes tray-in { 0% { transform: translateY(100%); } }
.win img { display: block; width: 100%; aspect-ratio: 16 / 10; object-fit: cover; }

/* pop up one after another; leave by flying left into the dock */
.pop-enter-active { transition: transform 0.3s var(--ease), opacity 0.3s var(--ease); transition-delay: calc(0.1s + var(--i) * 0.08s); }
.pop-enter-from { transform: translateY(24px) scale(0.6); opacity: 0; }
.pop-leave-active { transition: transform 0.35s var(--ease), opacity 0.35s var(--ease); }
.pop-leave-to { transform: translate(-90%, -10%) scale(0.12); opacity: 0; }

.nosignal { position: absolute; inset: 0; display: grid; place-items: center; margin: 0; font-family: var(--f-display); font-size: var(--t-2xl); color: var(--c-line); }

/* lost signal: static, flicker and a split-colour title */
.static {
  position: absolute;
  inset: 0;
  z-index: 20;
  display: grid;
  place-content: center;
  justify-items: center;
  gap: var(--s-3);
  background:
    repeating-linear-gradient(0deg, rgb(255 255 255 / 0.06) 0 1px, transparent 1px 3px),
    repeating-linear-gradient(90deg, rgb(255 255 255 / 0.04) 0 2px, transparent 2px 5px),
    var(--c-bg-deep);
  animation: static 0.18s steps(2) infinite;
}
@keyframes static { 50% { background-position: 0 2px, 3px 0, 0 0; } }
.static-big { margin: 0; font-family: var(--f-display); font-size: var(--t-2xl); color: var(--c-text); text-shadow: -2px 0 #ff2a6d, 2px 0 #29e7ff; animation: jitter 1.2s steps(1) infinite; }
@keyframes jitter {
  0%, 100% { transform: none; }
  20% { transform: translate(-3px, 1px) skewX(-8deg); }
  22% { transform: none; }
  60% { transform: translate(2px, -1px); clip-path: inset(30% 0 40% 0); }
  62% { transform: none; clip-path: none; }
}
.static-link { font-family: var(--f-mono); font-size: var(--t-sm); color: var(--c-accent); }

/*
 * The tape slot, 42px in all: the lip (the top ~10%) is part of the TV, in front
 * of the cards; the opening (the rest) sits behind them.
 */
.lip {
  height: 6px;
  margin-inline: -2px;
  background: linear-gradient(var(--c-line), var(--c-bg-deep));
  border-bottom: 1px solid #000;
  box-shadow: 0 3px 4px rgb(0 0 0 / 0.5);
}
.slot-back {
  /* part of the TV: its body continues down, with a dark opening the tickets go into */
  position: sticky;
  top: calc(var(--nav-h) + var(--zone-bar-h) + var(--tv-h-px, 0px));
  z-index: 0;
  height: 36px;
  margin-bottom: -36px;
  background:
    linear-gradient(#000, color-mix(in srgb, #000 30%, var(--c-bg-deep))) 50% 0 / calc(var(--ticket-w, 88%) + 20px) 100% no-repeat,
    var(--c-bg-deep);
  border: 2px solid var(--c-line);
  border-top: 0;
  box-shadow: 0 6px 10px rgb(0 0 0 / 0.35);
  pointer-events: none;
}

/* reader lights: dim pixels beside the opening, lit and blinking while reading */
.led {
  position: absolute;
  top: 50%;
  width: 8px;
  height: 8px;
  margin-top: -4px;
  background: #2a3137;
  box-shadow: inset -2px -2px 0 rgb(0 0 0 / 0.5);
}
.led-l { left: calc((100% - var(--ticket-w, 88%)) / 2 - 22px); }
.led-r { right: calc((100% - var(--ticket-w, 88%)) / 2 - 22px); }
.slot-back.scanning .led {
  background: var(--c-accent);
  box-shadow: inset -2px -2px 0 #b8501c, 0 0 0 2px rgb(255 122 48 / 0.25), 0 6px 0 -2px rgb(255 210 63 / 0.5);
  animation: led 0.3s steps(1) infinite;
}
.slot-back.scanning .led-r { animation-delay: 0.15s; }
@keyframes led { 50% { background: #ffd23f; } }

@media (max-width: 52rem) { .tv, .slot-back { display: none; } }
@media (prefers-reduced-motion: reduce) {
  .tv.on .screen { animation: none; transform: none; filter: none; }
  .static, .static-big, .dock-ic.done, .tv.on .eyebrow i { animation: none; }
  .pop-enter-active, .pop-leave-active, .win { transition: none; }
  .tray-item { animation: none; }
}
</style>
