<script setup lang="ts">
/*
 * Full-screen viewer for a gallery. Open it by setting v-model:index to an item's position;
 * closing sets it back to null.
 * Keys: ← → step, Home/End jump, Z or + / - zoom, Esc closes. Touch: swipe sideways to step,
 * down to close, double-tap to zoom; drag to look around while zoomed.
 * A native <dialog> keeps focus inside and gives focus back to the opener on close.
 */
import type { MediaItem } from '~~/shared/types'

const props = defineProps<{ items: MediaItem[]; label?: string }>()
const index = defineModel<number | null>('index', { default: null })

const dlg = ref<HTMLDialogElement | null>(null)
const n = computed(() => props.items.length)
const cur = computed(() => (index.value === null ? null : props.items[index.value] ?? null))
const alt = computed(() => (cur.value && index.value !== null ? mediaAlt(cur.value, index.value, n.value, props.label) : ''))

let opener: HTMLElement | null = null
let prevOverflow = ''
watch(index, (i, was) => {
  const d = dlg.value
  if (!d) return
  if (i !== null && !d.open) {
    opener = document.activeElement as HTMLElement | null
    prevOverflow = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden' // the page behind stays put
    d.showModal()
  } else if (i === null && d.open) d.close()
  if (i !== was) resetZoom()
  if (i !== null) preload(i)
}, { flush: 'post' })

function onClose() {
  document.documentElement.style.overflow = prevOverflow
  index.value = null
  opener?.focus?.({ preventScroll: true })
}
onBeforeUnmount(() => { if (dlg.value?.open) { dlg.value.close(); document.documentElement.style.overflow = prevOverflow } })

const go = (i: number) => { if (n.value) index.value = (i + n.value) % n.value }
const next = () => index.value !== null && go(index.value + 1)
const prev = () => index.value !== null && go(index.value - 1)

/* the neighbours load in the background so stepping is instant */
function preload(i: number) {
  for (const j of [i + 1, i - 1]) {
    const m = props.items[(j + n.value) % n.value]
    if (m?.kind === 'image') new Image().src = m.src
  }
}

/* ── Zoom and pan ─────────────────────────────────────────────────────────── */
const ZOOM = 2.5
const zoomed = ref(false)
const pan = reactive({ x: 0, y: 0 })
function resetZoom() { zoomed.value = false; pan.x = 0; pan.y = 0 }
function toggleZoom(at?: { x: number; y: number }) {
  if (cur.value?.kind !== 'image') return
  if (zoomed.value) return resetZoom()
  zoomed.value = true
  // zoom towards the point that was clicked
  if (at && stage.value) {
    const r = stage.value.getBoundingClientRect()
    pan.x = (r.width / 2 - (at.x - r.left)) * (ZOOM - 1)
    pan.y = (r.height / 2 - (at.y - r.top)) * (ZOOM - 1)
    clampPan()
  }
}
function clampPan() {
  if (!stage.value) return
  const r = stage.value.getBoundingClientRect()
  const mx = (r.width * (ZOOM - 1)) / 2
  const my = (r.height * (ZOOM - 1)) / 2
  pan.x = Math.max(-mx, Math.min(mx, pan.x))
  pan.y = Math.max(-my, Math.min(my, pan.y))
}

/* ── Pointer: swipe, drag, tap ─────────────────────────────────────────────── */
const stage = ref<HTMLElement | null>(null)
let start: { x: number; y: number; px: number; py: number; onMedia: boolean } | null = null
let moved = false
let lastTap = 0
const drag = reactive({ x: 0, y: 0 }) // follow-the-finger offset while swiping

function down(e: PointerEvent) {
  if (e.button !== 0) return
  const target = e.target as HTMLElement
  if (target.tagName === 'VIDEO') return // its own controls
  start = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y, onMedia: target.classList.contains('lb-media') }
  moved = false
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
}
function move(e: PointerEvent) {
  if (!start) return
  const dx = e.clientX - start.x
  const dy = e.clientY - start.y
  if (Math.abs(dx) + Math.abs(dy) > 6) moved = true
  if (zoomed.value) { pan.x = start.px + dx; pan.y = start.py + dy; clampPan() } else { drag.x = dx; drag.y = Math.max(0, dy) }
}
function up(e: PointerEvent) {
  if (!start) return
  const dx = e.clientX - start.x
  const dy = e.clientY - start.y
  const s = start
  start = null
  drag.x = 0
  drag.y = 0
  if (zoomed.value) { if (!moved) toggleZoom(); return }
  if (moved) {
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) return dx < 0 ? next() : prev()
    if (dy > 90 && dy > Math.abs(dx)) return (index.value = null)
    return
  }
  // a tap beside the picture closes; on it, a click (or a double-tap on touch) zooms in
  if (!s.onMedia) return (index.value = null)
  const now = Date.now()
  if (e.pointerType === 'mouse' || now - lastTap < 300) { toggleZoom({ x: e.clientX, y: e.clientY }); lastTap = 0 } else lastTap = now
}

function key(e: KeyboardEvent) {
  if (e.key === 'ArrowRight') { e.preventDefault(); next() }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); prev() }
  else if (e.key === 'Home') { e.preventDefault(); go(0) }
  else if (e.key === 'End') { e.preventDefault(); go(n.value - 1) }
  else if (e.key === 'z' || e.key === 'Z') toggleZoom()
  else if (e.key === '+' || e.key === '=') { if (!zoomed.value) toggleZoom() }
  else if (e.key === '-') resetZoom()
}

const mediaStyle = computed(() =>
  zoomed.value
    ? { transform: `translate(${pan.x}px, ${pan.y}px) scale(${ZOOM})`, cursor: start ? 'grabbing' : 'grab' }
    : drag.x || drag.y
      ? { transform: `translate(${drag.x}px, ${drag.y}px)`, opacity: String(1 - Math.min(drag.y / 400, 0.5)), transition: 'none' }
      : undefined,
)

/* keep the current thumbnail in view */
const thumbs = ref<HTMLElement | null>(null)
watch(index, (i) => nextTick(() => {
  const el = i === null ? null : thumbs.value?.children[i] as HTMLElement | undefined
  el?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' })
}))
</script>

<template>
  <Teleport to="body">
    <dialog ref="dlg" class="lb" :aria-label="label ? `${label}: gallery` : 'Gallery'" @close="onClose" @keydown="key" @click.self="index = null">
      <template v-if="cur && index !== null">
        <header class="lb-bar">
          <p class="label lb-count" aria-live="polite">
            <span class="accent">{{ pad2(index + 1) }}</span> / {{ pad2(n) }}<template v-if="label"> · {{ label }}</template>
          </p>
          <div class="lb-tools">
            <button v-if="cur.kind === 'image'" type="button" class="lb-btn" :aria-pressed="zoomed" :title="zoomed ? 'Zoom out (Z)' : 'Zoom in (Z)'" @click="toggleZoom()">
              <span aria-hidden="true">{{ zoomed ? '−' : '+' }}</span><span class="sr">{{ zoomed ? 'Zoom out' : 'Zoom in' }}</span>
            </button>
            <a class="lb-btn" :href="cur.src" target="_blank" rel="noopener" title="Open the original">
              <span aria-hidden="true">↗</span><span class="sr">Open the original in a new tab</span>
            </a>
            <button type="button" class="lb-btn" title="Close (Esc)" autofocus @click="index = null">
              <span aria-hidden="true">✕</span><span class="sr">Close</span>
            </button>
          </div>
        </header>

        <div
          ref="stage"
          class="lb-stage"
          :class="{ 'is-zoomed': zoomed }"
          @pointerdown="down"
          @pointermove="move"
          @pointerup="up"
          @pointercancel="up"
        >
          <div :key="cur.src" class="lb-frame">
            <CornerMarks />
            <video v-if="cur.kind === 'video'" class="lb-media" :src="cur.src" controls autoplay playsinline :aria-label="alt" />
            <img v-else class="lb-media" :src="cur.src" :alt="alt" :width="cur.w ?? undefined" :height="cur.h ?? undefined" :style="mediaStyle" draggable="false">
          </div>
          <template v-if="n > 1">
            <button type="button" class="lb-nav lb-prev" title="Previous (←)" @pointerdown.stop @pointerup.stop @click="prev"><span aria-hidden="true">‹</span><span class="sr">Previous</span></button>
            <button type="button" class="lb-nav lb-next" title="Next (→)" @pointerdown.stop @pointerup.stop @click="next"><span aria-hidden="true">›</span><span class="sr">Next</span></button>
          </template>
        </div>

        <p v-if="cur.caption" class="lb-caption">{{ cur.caption }}</p>

        <div v-if="n > 1" ref="thumbs" class="lb-thumbs" role="group" aria-label="All items">
          <button
            v-for="(m, i) in items"
            :key="m.src + i"
            type="button"
            class="lb-thumb"
            :aria-current="i === index ? 'true' : undefined"
            :aria-label="`Show ${mediaAlt(m, i, n, label)}`"
            @click="go(i)"
          >
            <video v-if="m.kind === 'video'" :src="m.src" muted playsinline preload="metadata" aria-hidden="true" />
            <img v-else :src="m.thumb || m.src" alt="" loading="lazy" draggable="false">
          </button>
        </div>
      </template>
    </dialog>
  </Teleport>
</template>

<style scoped>
.lb {
  width: 100vw;
  height: 100dvh;
  max-width: none;
  max-height: none;
  margin: 0;
  padding: 0;
  border: 0;
  background: var(--c-bg-deep);
  color: var(--c-text);
  overscroll-behavior: contain;
}
.lb[open] {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto auto;
  animation: lb-in var(--d-base) steps(4) both; /* blocky fade, like the rest of the site */
}
.lb::backdrop { background: rgb(0 0 0 / 0.55); }
@keyframes lb-in { from { opacity: 0; } }

.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.accent { color: var(--c-accent); }

.lb-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--s-3);
  padding: var(--s-2) var(--gutter);
  border-bottom: var(--b-line);
}
.lb-count { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.lb-tools { display: flex; gap: var(--s-2); }
.lb-btn,
.lb-nav {
  display: inline-grid;
  place-items: center;
  width: var(--s-5);
  height: var(--s-5);
  padding: 0;
  border: var(--b-line);
  background: var(--c-bg);
  color: var(--c-text);
  font-family: var(--f-mono);
  font-size: var(--t-md);
  line-height: 1;
  text-decoration: none;
  cursor: pointer;
  transition: border-color var(--d-fast) var(--ease), color var(--d-fast) var(--ease);
}
.lb-btn:hover, .lb-nav:hover, .lb-btn[aria-pressed='true'] { border-color: var(--c-accent); color: var(--c-accent); }

.lb-stage {
  position: relative;
  display: grid;
  place-items: center;
  min-height: 0;
  padding: var(--s-4) var(--s-7);
  overflow: hidden;
  touch-action: none; /* swipes and pans are ours */
  user-select: none;
}
@media (max-width: 40rem) { .lb-stage { padding: var(--s-3) var(--s-2); } }
.lb-frame {
  position: relative;
  display: grid;
  max-width: 100%;
  max-height: 100%;
  min-height: 0;
  border: var(--b-line);
  background: var(--c-bg);
}
.lb-media {
  display: block;
  max-width: 100%;
  max-height: calc(100dvh - 15rem);
  width: auto;
  height: auto;
  object-fit: contain;
  cursor: zoom-in;
  transition: transform var(--d-base) var(--ease), opacity var(--d-base) var(--ease);
}
video.lb-media { cursor: auto; }
.is-zoomed .lb-frame { overflow: visible; z-index: 1; }
.is-zoomed .lb-media { transition: transform var(--d-fast) linear; }
.lb-nav { position: absolute; top: 50%; translate: 0 -50%; width: var(--s-6); height: var(--s-6); font-size: var(--t-xl); z-index: 2; }
.lb-prev { left: var(--s-3); }
.lb-next { right: var(--s-3); }
@media (max-width: 40rem) {
  .lb-nav { top: auto; bottom: var(--s-2); translate: none; width: var(--s-5); height: var(--s-5); font-size: var(--t-lg); }
}

.lb-caption {
  max-width: var(--w-prose);
  margin: 0 auto;
  padding: var(--s-2) var(--gutter) 0;
  color: var(--c-muted);
  font-size: var(--t-sm);
  text-align: center;
}

.lb-thumbs {
  display: flex;
  gap: var(--s-2);
  justify-content: safe center;
  padding: var(--s-3) var(--gutter);
  overflow-x: auto;
}
.lb-thumb {
  flex: none;
  width: var(--s-7);
  height: var(--s-6);
  padding: 0;
  border: var(--b-line);
  background: var(--c-bg);
  opacity: 0.55;
  cursor: pointer;
  transition: opacity var(--d-fast) var(--ease), border-color var(--d-fast) var(--ease);
}
.lb-thumb:hover { opacity: 0.85; }
.lb-thumb[aria-current='true'] { opacity: 1; border-color: var(--c-accent); outline: var(--b-width) solid var(--c-accent); }
.lb-thumb img, .lb-thumb video { width: 100%; height: 100%; object-fit: cover; pointer-events: none; }
</style>
