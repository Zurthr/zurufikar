<script setup lang="ts">
/*
 * "Hear that..?" — Zur reads out recommendations.
 * A new message makes him look up ("!" while someone is typing), then he reads
 * the quote as it types out, mouth following the letters. Between quotes he
 * idles, tongue out. The mail button skips ahead; hovering pauses the rotation.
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
    <div class="rec-top">
      <p class="rec-head display">Hear that..?</p>
      <ZurSprite class="zur" :mood="mood" :mouth="mouth" />
    </div>

    <div class="rec-body" :class="{ 'is-out': mood === 'alert' }">
      <blockquote class="bubble" aria-live="polite">
        <span class="visually-hidden">{{ cur.message }}</span>
        <span aria-hidden="true">“{{ typed }}<span v-if="mood === 'talk'" class="caret" />{{ shown >= cur.message.length ? '”' : '' }}</span>
      </blockquote>
      <div class="rec-who">
        <span class="avatars" aria-hidden="true">
          <img v-if="cur.person_image" :src="cur.person_image" alt="" width="32" height="32">
          <img v-if="cur.company_image" :src="cur.company_image" alt="" width="32" height="32" class="logo">
        </span>
        <span class="who-text">
          <span class="who-name">{{ cur.person_name }}</span>
          <span class="who-role">{{ cur.title }} @ {{ cur.company }}</span>
        </span>
      </div>
    </div>

    <div class="rec-foot">
      <button class="mail" type="button" aria-label="Next recommendation" @click="next">
        <img src="/Assets/Chat/Mail.svg" alt="" width="18" height="18">
      </button>
      <span class="typing" :class="{ 'is-on': mood === 'alert' }" aria-hidden="true">
        Someone is typing<i /><i /><i />
      </span>
      <span class="count label">{{ (i % items.length) + 1 }}/{{ items.length }}</span>
    </div>
  </aside>
</template>

<style scoped>
.rec {
  display: flex;
  flex-direction: column;
  gap: var(--s-2);
  width: 100%;
  padding: var(--s-3);
  border: var(--b-line);
  background: var(--c-card);
  font-size: var(--t-sm);
}
.rec { position: relative; }
/* Zur pokes up over the top edge of the box */
.rec-top { display: flex; align-items: flex-end; justify-content: space-between; gap: var(--s-2); margin-top: calc(var(--s-6) * -1); }
.rec-head { font-size: var(--t-lg); line-height: 1; padding-bottom: var(--s-1); white-space: nowrap; }
.zur { flex: none; width: 4.5rem; margin-bottom: calc(var(--s-2) * -1); }

.rec-body { display: flex; flex-direction: column; gap: var(--s-2); transition: opacity var(--d-base) var(--ease), transform var(--d-base) var(--ease); }
.rec-body.is-out { opacity: 0; transform: translateY(calc(var(--s-1) * -1)); }

.rec-who { display: flex; align-items: center; gap: var(--s-2); }
.avatars { display: flex; flex: none; }
.avatars img { width: var(--s-5); height: var(--s-5); object-fit: cover; border: var(--b-line); background: var(--c-bg); image-rendering: pixelated; }
.avatars .logo { margin-left: calc(var(--s-2) * -1); }
.who-text { display: flex; flex-direction: column; min-width: 0; line-height: var(--lh-snug); }
.who-name { font-weight: 600; }
.who-role { font-family: var(--f-mono); font-size: var(--t-xs); color: var(--c-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.bubble {
  position: relative;
  z-index: 1;
  min-height: 7.5rem;
  padding: var(--s-2) var(--s-3);
  border: var(--b-line);
  background: var(--c-bg-deep);
  color: var(--c-text);
  line-height: var(--lh-snug);
}
/* square speech tail */
.bubble::before {
  content: '';
  position: absolute;
  top: calc(var(--s-2) * -1);
  right: calc(var(--s-5) + var(--s-1));
  width: var(--s-2);
  height: var(--s-2);
  border-left: var(--b-line);
  border-top: var(--b-line);
  background: var(--c-bg-deep);
  transform: translateY(50%) rotate(45deg);
}

.rec-foot { display: flex; align-items: center; gap: var(--s-2); }
.mail { display: grid; place-items: center; width: var(--s-5); height: var(--s-5); padding: 0; border: var(--b-line); background: none; cursor: pointer; }
.mail:hover { border-color: var(--c-accent); }
.typing {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  font-family: var(--f-mono);
  font-size: var(--t-xs);
  color: var(--c-muted);
  opacity: 0;
  transform: translateX(calc(var(--s-1) * -1));
  transition: opacity var(--d-base) var(--ease), transform var(--d-base) var(--ease);
}
.typing.is-on { opacity: 1; transform: none; }
.typing i { width: 3px; height: 3px; margin-left: 2px; background: currentColor; animation: dot 1s steps(1) infinite; }
.typing i:nth-of-type(2) { animation-delay: 0.2s; }
.typing i:nth-of-type(3) { animation-delay: 0.4s; }
@keyframes dot { 50% { opacity: 0.2; } }
.count { margin-left: auto; }
.caret { display: inline-block; width: 0.5em; height: 1em; margin-left: 1px; vertical-align: -0.15em; background: var(--c-accent); animation: dot 0.8s steps(1) infinite; }
</style>
