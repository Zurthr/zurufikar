<script setup lang="ts">
/*
 * "Hear that..?" — Zur reads out recommendations.
 * A new message makes him look up ("!" while he reaches for the next chat), then he reads
 * the quote as it types out, mouth following the letters. Between quotes he
 * idles, tongue out. The orange chat button skips ahead; hovering pauses the rotation.
 * Reduced motion: quotes swap whole and he stays still.
 */
import type { Recommendation } from '~~/shared/types'
const props = defineProps<{ items: Recommendation[] }>()

type Mood = 'idle' | 'alert' | 'talk'
type Mouth = 'closed' | 'mid' | 'open'

const box = ref<HTMLElement>()
const i = ref(0)
const mood = ref<Mood>('idle')
const mouth = ref<Mouth>('closed')
const shown = ref(Number.POSITIVE_INFINITY) // whole quote until he starts reading (and without JS)
const paused = ref(false)
const cur = computed(() => props.items[i.value % Math.max(1, props.items.length)])
const typed = computed(() => cur.value?.message.slice(0, shown.value) ?? '')
const pos = computed(() => i.value % Math.max(1, props.items.length))
/* the longest quote, laid out invisibly in the bubble so it's always exactly tall enough */
const longest = computed(() => props.items.reduce((a, r) => (r.message.length > a.length ? r.message : a), ''))
const read = computed(() => Math.min(1, shown.value / Math.max(1, cur.value?.message.length ?? 1)))

const SHOW = 6000 // idle time between quotes
const ALERT = 1300 // "someone is typing"
const CHAR = 32 // ms per character
let timer: ReturnType<typeof setTimeout> | undefined
let ticker: ReturnType<typeof setInterval> | undefined
let reduced = false
let io: IntersectionObserver | undefined

const shapeFor = (ch = ''): Mouth => (/[aeiou]/i.test(ch) ? 'open' : /[a-z]/i.test(ch) ? 'mid' : 'closed')

function stop() { clearTimeout(timer); clearInterval(ticker) }
function schedule(ms = SHOW) { clearTimeout(timer); timer = setTimeout(rotate, ms) }

function rotate() {
  if (paused.value || document.hidden) return schedule(1000)
  incoming()
}
function incoming(alertMs = ALERT) {
  stop()
  if (reduced) { i.value++; return schedule() }
  mood.value = 'alert'
  timer = setTimeout(() => { i.value++; speak() }, alertMs)
}
function speak() {
  const text = cur.value?.message ?? ''
  let n = 0
  shown.value = 0
  mood.value = 'talk'
  clearInterval(ticker)
  ticker = setInterval(() => {
    n++
    shown.value = n
    if (n % 3 === 0) mouth.value = shapeFor(text[n - 1])
    if (n >= text.length) {
      clearInterval(ticker)
      mouth.value = 'closed'
      timer = setTimeout(() => { mood.value = 'idle'; schedule() }, 400)
    }
  }, CHAR)
}
const next = () => incoming(450)

onMounted(() => {
  reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reduced) { if (props.items.length > 1) schedule(); return }
  // start reading the first quote once the box is on screen
  io = new IntersectionObserver(([e]) => {
    if (!e?.isIntersecting) return
    io?.disconnect()
    timer = setTimeout(speak, 500)
  }, { threshold: 0.4 })
  if (box.value) io.observe(box.value)
})
onBeforeUnmount(() => { stop(); io?.disconnect() })
</script>

<template>
  <aside v-if="cur" ref="box" class="rec" aria-label="Recommendations" @mouseenter="paused = true" @mouseleave="paused = false">
    <!-- Zur beside the bubble he reads out; each new quote pops in -->
    <div class="stage">
      <ZurSprite class="zur" :mood="mood" :mouth="mouth" />
      <blockquote :key="i" class="bubble" aria-live="polite">
        <span class="ghost" aria-hidden="true">“{{ longest }}”</span>
        <span v-if="mood === 'alert'" class="wait">Reading the next chat<i /><i /><i /></span>
        <template v-else>
          <span class="visually-hidden">{{ cur.message }}</span>
          <span class="said" aria-hidden="true">“{{ typed }}<span v-if="mood === 'talk'" class="caret" />{{ shown >= cur.message.length ? '”' : '' }}</span>
        </template>
      </blockquote>
    </div>

    <!-- title, with progress at the row's edge: a small square card per recommendation, the current one fills as he reads -->
    <div class="rec-bar">
      <p class="rec-head display">
        <!-- orange pixel chat bubble: swaps to the next recommendation -->
        <button class="chat" type="button" aria-label="Next recommendation" @click="next">
          <svg viewBox="0 0 10 8" width="20" height="16" shape-rendering="crispEdges" aria-hidden="true">
            <path class="chat-body" d="M1 0h8v1h1v4h-1v1H4v1H3v1H2V6H1V5H0V1h1z" />
            <path class="chat-dots" d="M2 3h1v1H2zM4.5 3h1v1h-1zM7 3h1v1H7z" />
          </svg>
        </button>
        Hear that..?
      </p>
      <div class="progress" aria-hidden="true">
        <span v-for="(_, k) in items" :key="k" class="seg" :class="{ 'is-now': k === pos }">
          <span class="fill" :style="{ transform: `scaleY(${k < pos ? 1 : k === pos ? read : 0})` }" />
        </span>
      </div>
      <span class="visually-hidden">Recommendation {{ pos + 1 }} of {{ items.length }}</span>
    </div>

    <div class="rec-who" :class="{ 'is-out': mood === 'alert' }">
      <span class="avatars" aria-hidden="true">
        <img v-if="cur.person_image" :src="cur.person_image" alt="" width="32" height="32">
        <img v-if="cur.company_image" :src="cur.company_image" alt="" width="32" height="32" class="logo">
      </span>
      <span class="who-text">
        <span class="who-name">{{ cur.person_name }}</span>
        <span class="who-role">{{ cur.title }} @ {{ cur.company }}</span>
      </span>
    </div>
  </aside>
</template>

<style scoped>
.rec { --zur-w: 4.25rem; display: flex; flex-direction: column; gap: var(--s-2); width: 100%; font-size: var(--t-sm); }

.rec-head { display: flex; align-items: center; gap: var(--s-2); font-size: var(--t-xl); line-height: 1; white-space: nowrap; }
.chat { display: grid; place-items: center; padding: 0; border: 0; background: none; cursor: pointer; transition: transform var(--d-fast) var(--ease); }
.chat:hover { transform: translateY(-2px); }
.chat:active { transform: translateY(1px); }
.chat-body { fill: var(--c-accent); }
.chat-dots { fill: var(--c-bg); }

.rec-who { display: flex; align-items: center; gap: var(--s-2); transition: opacity var(--d-base) var(--ease); }
.rec-who.is-out { opacity: 0; }
.avatars { display: flex; flex: none; }
.avatars img { width: var(--s-5); height: var(--s-5); object-fit: cover; border: var(--b-line); background: var(--c-bg); image-rendering: pixelated; }
.avatars .logo { margin-left: calc(var(--s-2) * -1); }
.who-text { display: flex; flex-direction: column; min-width: 0; line-height: var(--lh-snug); }
.who-name { font-weight: 600; }
.who-role { font-family: var(--f-mono); font-size: var(--t-xs); color: var(--c-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.stage { display: flex; align-items: flex-end; gap: var(--s-3); } /* Zur sits low, just above the title row */
.zur { flex: none; width: var(--zur-w); }

.rec-bar { display: flex; align-items: center; justify-content: space-between; gap: var(--s-2); padding-bottom: var(--s-2); border-bottom: var(--b-line); }
/* a tight two-row cube of squares; the first entry is top-right and each new one stacks leftward */
.progress { display: grid; grid-auto-flow: column; grid-template-rows: repeat(2, 8px); grid-auto-columns: 8px; gap: 2px; direction: rtl; }
/* square cards like the rest of the page: 1px border, fills bottom-up as he reads */
.seg { position: relative; width: 8px; height: 8px; border: var(--b-line); background: var(--c-bg); overflow: hidden; }
.seg.is-now { border-color: var(--c-accent); }
.fill { position: absolute; inset: 1px; background: var(--c-accent); transform-origin: bottom; transition: transform 0.12s linear; }

.bubble {
  position: relative;
  flex: 1;
  min-width: 0;
  display: grid; /* the longest quote sits invisibly in the same cell, so the bubble fits it exactly at any width */
  padding: var(--s-2);
  background: var(--c-text);
  color: var(--c-bg);
  font-size: var(--t-xs);
  font-weight: 500;
  line-height: var(--lh-snug);
  overflow-wrap: anywhere;
  transform-origin: 0 100%;
  animation: pop 0.34s cubic-bezier(0.3, 1.6, 0.5, 1) both;
}
@keyframes pop { from { transform: scale(0.4); opacity: 0; } }
/* triangle tail out of the bubble's left side, pointing at Zur's mouth */
.bubble::after {
  content: '';
  position: absolute;
  right: 100%;
  bottom: calc(var(--zur-w) * 32 / 48 * 0.4 - 7px); /* his mouth, measured up from the bottom where he sits */
  border: 7px solid transparent;
  border-right: 11px solid var(--c-text);
  border-left: 0;
}
.bubble > * { grid-area: 1 / 1; }
.bubble > .ghost { visibility: hidden; }
.wait { align-self: start; display: inline-flex; flex-wrap: wrap; align-items: center; gap: 2px; font-family: var(--f-mono); font-size: var(--t-xs); color: color-mix(in srgb, var(--c-bg) 70%, transparent); }
.wait i { width: 3px; height: 3px; margin-left: 2px; background: currentColor; animation: dot 1s steps(1) infinite; }
.wait i:nth-of-type(2) { animation-delay: 0.2s; }
.wait i:nth-of-type(3) { animation-delay: 0.4s; }
@keyframes dot { 50% { opacity: 0.2; } }
.caret { display: inline-block; width: 0.5em; height: 1em; margin-left: 1px; vertical-align: -0.15em; background: var(--c-accent); animation: dot 0.8s steps(1) infinite; }
@media (prefers-reduced-motion: reduce) { .bubble { animation: none; } }
</style>
