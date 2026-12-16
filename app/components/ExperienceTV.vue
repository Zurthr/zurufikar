<script setup lang="ts">
/*
 * The Experiences TV. When the section reaches the top it switches on (a CRT
 * line opening up) and sticks flush under the section bar. Its header reads
 * "Now playing" and the role's name. Under the screen is a tape slot: a lip in
 * front, the opening behind the cards, so each card looks like it's being fed
 * in. Cards snap with their top just under the lip, unclipped; the card at the
 * slot is on air and its photos pop up as browser windows, then settle in a
 * touch bigger. A card fed in lands in the dock (1, 2, 3…). At the "more
 * experiences" teaser the TV loses signal and glitches. Narrow screens: no TV.
 */
export interface TvChannel { key: string; title: string; role: string; photos: string[] }
const props = defineProps<{ channels: TvChannel[]; list: HTMLElement | null; more: HTMLElement | null }>()

const tv = ref<HTMLElement>()
const on = ref(false)
const active = ref(0) // the card at the slot, on air
const glitch = ref(false)
const settled = ref(false) // scrolling has stopped: the photos settle in

const MAX_WINDOWS = 4
const channel = computed(() => props.channels[active.value])
const windows = computed(() => (glitch.value || !channel.value ? [] : channel.value.photos.slice(0, MAX_WINDOWS).map((src, i) => ({ src, i, key: `${channel.value!.key}-${i}` }))))
const name = (i: number) => `IMG_${String(i + 1).padStart(2, '0')}`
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
  if (!tv.value || !props.list) return
  on.value = tv.value.getBoundingClientRect().top <= stickTop() + 1
  const line = slot() + FED
  const items = [...props.list.children] as HTMLElement[]
  // fed in = the card has gone all the way through the slot; the next one is at the slot, on air
  const fed = items.filter((el) => el.getBoundingClientRect().bottom < line).length
  active.value = Math.min(fed, props.channels.length - 1)
  // how far the on-air ticket has gone into the slot, 0 to 1, picks the photo in front
  const card = items[active.value]
  const n = windows.value.length
  if (card && n > 1) {
    // the ticket holds at the slot for one step of scrolling per extra photo
    const step = parseFloat(getComputedStyle(card).getPropertyValue('--step')) || 150
    front.value = Math.min(Math.max(Math.floor((slot() - card.getBoundingClientRect().top) / step), 0), n - 1)
  } else front.value = 0
  glitch.value = fed >= items.length || (!!props.more && props.more.getBoundingClientRect().top < slot())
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
})
</script>

<template>
  <div ref="tv" class="tv" :class="{ on, glitch, settled }" aria-label="Experience photos">
    <header class="tv-head">
      <p class="now">
        <span class="eyebrow"><i aria-hidden="true" />{{ glitch ? 'Signal lost:' : 'Now playing:' }}</span>
        {{ glitch ? 'More experiences' : channel?.title }}<span v-if="channel && !glitch" class="now-role"> · {{ channel.role }}</span>
      </p>
      <span class="tv-ch label">{{ glitch ? 'CH ??' : `CH ${pad(active + 1)}` }}</span>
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

      <div class="stage">
        <!-- the card on air: its photos pop up as browser windows -->
        <TransitionGroup name="pop">
          <figure v-for="w in windows" :key="w.key" class="win" :class="{ front: w.i === front && windows.length > 1 }" :style="{ '--i': w.i }" @click="front = w.i">
            <figcaption class="win-bar">
              <span class="win-dots" aria-hidden="true"><i /><i /><i /></span>
              <span class="win-tab">{{ name(w.i) }}.jpg</span>
            </figcaption>
            <img :src="w.src" :alt="`${channel?.title}, photo ${w.i + 1}`" loading="lazy">
          </figure>
        </TransitionGroup>
        <p v-if="channel && !channel.photos.length && !glitch" class="nosignal">No signal</p>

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
  <div class="slot-back" aria-hidden="true" />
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

@media (max-width: 52rem) { .tv, .slot-back { display: none; } }
@media (prefers-reduced-motion: reduce) {
  .tv.on .screen { animation: none; transform: none; filter: none; }
  .static, .static-big, .dock-ic.done, .tv.on .eyebrow i { animation: none; }
  .pop-enter-active, .pop-leave-active, .win { transition: none; }
}
</style>
