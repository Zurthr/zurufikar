<script setup lang="ts">
/*
 * The project page's preview player: one fixed-size screen with three modes, in this order:
 *   Interactive  the project's demo_url in a frame, started with a click (nothing loads before that)
 *   Video        preview_video (.mp4, YouTube or Vimeo), else a video cover, else the first clip in the gallery
 *   Image        the cover and every picture in the gallery, in two views, switched with the floating
 *                button at the bottom right of the screen:
 *                  Windows  the pictures as small browser windows, cascaded, so big ones fit;
 *                           a click brings one to the front, a click on the front one opens it larger.
 *                           Drag a title bar to move a window, its corner grip to resize it (or the
 *                           grip and the arrow keys); _ minimizes it to a title bar at the bottom
 *                  Focus    one picture filling the screen, with ‹ › (or the arrow keys) and thumbnails
 * It opens on the first mode the project has. The buttons on the left switch modes; modes it doesn't have
 * are greyed out and moved to the bottom.
 */
import type { MediaItem, Project } from '~~/shared/types'
import { embedUrl } from '~~/shared/pageDoc'

type Mode = 'interactive' | 'video' | 'image'
const props = defineProps<{ p: Project }>()

const web = (s: string | null | undefined) => (s && /^https?:\/\//i.test(s.trim()) ? s.trim() : null)
const demo = computed(() => web(props.p.demo_url))
const video = computed(() => {
  const own = props.p.preview_video?.trim()
  if (own) return { src: own, embed: embedUrl(own) }
  if (isVideo(props.p.cover)) return { src: props.p.cover!, embed: null }
  const clip = props.p.media.find((m) => m.kind === 'video')
  return clip ? { src: clip.src, embed: null } : null
})
/* the cover first, then the gallery's pictures */
const images = computed<MediaItem[]>(() => {
  const list = props.p.media.filter((m) => m.kind === 'image')
  const c = props.p.cover
  if (!c || isVideo(c)) return list
  const cover = list.find((m) => m.src === c) ?? { src: c, alt: `${props.p.title} screenshot`, caption: null, w: null, h: null, kind: 'image' as const }
  return [cover, ...list.filter((m) => m.src !== c)]
})
const image = computed(() => images.value[0] ?? null)

const MODES: { id: Mode; label: string; icon: string; none: string }[] = [
  { id: 'interactive', label: 'Interactive', icon: '↖', none: 'No interactive demo for this project' },
  { id: 'video', label: 'Video', icon: '▶', none: 'No video for this project' },
  { id: 'image', label: 'Image', icon: '▣', none: 'No image for this project' },
]
const has = (m: Mode) => (m === 'interactive' ? !!demo.value : m === 'video' ? !!video.value : !!image.value)
/* the modes it has first, in order; the ones it doesn't have greyed out at the bottom */
const dock = computed(() => [...MODES.filter((m) => has(m.id)), ...MODES.filter((m) => !has(m.id))])
const mode = ref<Mode | null>(MODES.find((m) => has(m.id))?.id ?? null)
const started = ref(false) // interactive: the demo loads only once asked for
watch(mode, () => { started.value = false })

const title = computed(() => (mode.value === 'interactive' ? `Try ${props.p.title} out` : `A preview of ${props.p.title}`))
const eyebrow = computed(() => ({ interactive: 'Live demo:', video: 'Now playing:', image: 'Still:' })[mode.value ?? 'image'])
const lightbox = ref<number | null>(null)

/* image mode's two views */
type View = 'windows' | 'focus'
const view = ref<View>(images.value.length > 1 ? 'windows' : 'focus')
const at = ref(0) // the picture in front (windows) or on screen (focus)
/* phones start in focus: windows are too small to read there */
onMounted(() => { if (matchMedia('(max-width: 40rem)').matches) view.value = 'focus' })
const n = computed(() => images.value.length)
const step = (d: number) => { raise((at.value + d + n.value) % n.value) }
function pickWindow(i: number) {
  if (i === at.value) lightbox.value = i
  else raise(i)
}
function onKey(e: KeyboardEvent) {
  if (mode.value !== 'image' || n.value < 2) return
  if (e.key === 'ArrowRight') { e.preventDefault(); step(1) }
  if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1) }
}
/*
 * Windows. Each has a place and a width, in % of the screen (so they keep their layout when the page
 * resizes), and can be minimized. They start cascaded from the top left to the bottom right, each under
 * ~70% of the screen either way at its picture's shape. Their height follows from the picture's shape.
 */
const MAX_WINDOWS = 6
const BAR = 24 // title bar, px
const BORDER = 4 // both borders, px
const windows = computed(() => images.value.slice(0, MAX_WINDOWS).map((m, i) => ({ m, i })))
const order = ref<number[]>([]) // stacking, back to front
const stage = ref<HTMLElement | null>(null)
/* moving, resizing and minimizing: composables/useDesk.ts; keys are the picture's index */
const desk = useDesk(stage, {
  heightOf: (key, wPx) => (wPx - BORDER) / ratioOf(images.value[Number(key)]!) + BAR + BORDER,
  onRaise: (key) => raise(Number(key)),
})

function layout() {
  const { W, H } = desk.size()
  const k = windows.value.length
  desk.reset()
  windows.value.forEach(({ m }, i) => {
    const r = ratioOf(m)
    const w = Math.min(0.62 * W, (0.7 * H - BAR - BORDER) * r + BORDER)
    const h = (w - BORDER) / r + BAR + BORDER
    const t = k > 1 ? i / (k - 1) : 0.5
    desk.wins.value[String(i)] = { x: ((0.04 * W + (0.92 * W - w) * t) / W) * 100, y: ((0.05 * H + (0.8 * H - h) * t) / H) * 100, w: (w / W) * 100, min: false }
  })
  order.value = windows.value.map((_, i) => i)
  raise(at.value)
}
watch([stage, view, () => images.value.length], () => {
  if (stage.value && view.value === 'windows' && Object.keys(desk.wins.value).length !== windows.value.length) nextTick(layout)
}, { flush: 'post' })

/* the front window is the last in the stacking order that isn't minimized */
function raise(i: number) {
  order.value = [...order.value.filter((k) => k !== i), i]
  at.value = i
}
const zOf = (i: number) => 10 + order.value.indexOf(i)
function minimize(i: number) {
  desk.minimize(String(i))
  const top = [...order.value].reverse().find((k) => !desk.isMin(String(k)))
  if (top !== undefined) at.value = top
}
const minimized = computed(() => desk.tray.value.map(Number))

const winStyle = (m: MediaItem, i: number) =>
  desk.wins.value[String(i)] ? { '--r': ratioOf(m), ...desk.place(String(i)), zIndex: zOf(i) } : { '--r': ratioOf(m), visibility: 'hidden' as const }
const fileName = (m: MediaItem, i: number) => (m.src.split('/').pop()?.replace(/\.\w+$/, '') || `image-${i + 1}`)
</script>

<template>
  <section v-if="mode" class="pv" :class="`pv--${mode}`" :aria-label="title">
    <header class="pv-head">
      <p class="pv-now"><span class="pv-eyebrow"><i aria-hidden="true" />{{ eyebrow }}</span>{{ title }}</p>
      <a v-if="mode === 'interactive' && demo" :href="demo" target="_blank" rel="noopener" class="pv-ch label">Open in a new tab ↗</a>
      <span v-else class="pv-ch label">{{ mode }}<template v-if="mode === 'image' && n > 1"> · {{ pad2(at + 1) }} / {{ pad2(n) }}</template></span>
    </header>

    <div class="pv-body">
      <nav class="pv-dock" aria-label="Preview modes">
        <button
          v-for="m in dock"
          :key="m.id"
          type="button"
          class="pv-mode"
          :class="{ cur: m.id === mode, off: !has(m.id) }"
          :disabled="!has(m.id)"
          :aria-pressed="m.id === mode"
          :title="has(m.id) ? m.label : m.none"
          :aria-label="has(m.id) ? m.label : m.none"
          @click="mode = m.id"
        >
          <span aria-hidden="true">{{ m.icon }}</span>
        </button>
      </nav>

      <div class="pv-screen">
        <!-- interactive: a still with a start button until clicked, then the live page -->
        <template v-if="mode === 'interactive'">
          <iframe v-if="started" :src="demo!" :title="`${p.title}, interactive demo`" class="pv-fill" sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox" allow="fullscreen; clipboard-write" />
          <button v-else type="button" class="pv-start" @click="started = true">
            <img v-if="image" :src="image.src" alt="" class="pv-fill pv-dim">
            <span class="pv-cta"><span class="pv-cta-ic" aria-hidden="true">↖</span>Click to try it</span>
          </button>
        </template>

        <template v-else-if="mode === 'video' && video">
          <iframe v-if="video.embed" :src="video.embed" :title="`${p.title}, video`" class="pv-fill" loading="lazy" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen />
          <video v-else :key="video.src" :src="video.src" class="pv-fill" controls playsinline preload="metadata" :poster="image?.src" />
        </template>

        <div v-else-if="mode === 'image' && image" ref="stage" class="pv-images" :class="`is-${view}`" tabindex="0" role="group" :aria-label="`${p.title}: ${n} ${n === 1 ? 'picture' : 'pictures'}`" @keydown="onKey">
          <!-- windows: each picture in a small browser window; the front one is outlined -->
          <template v-if="view === 'windows'">
            <template v-for="{ m, i } in windows" :key="m.src">
            <figure v-show="!desk.isMin(String(i))" class="pv-win" data-win :class="{ front: i === at }" :style="winStyle(m, i)">
              <figcaption class="pv-win-bar" title="Drag to move" @pointerdown="desk.grab($event, String(i), 'move')" @pointermove="desk.move" @pointerup="desk.drop" @pointercancel="desk.drop">
                <span class="pv-win-dots" aria-hidden="true"><i /><i /><i /></span><span class="pv-win-tab">{{ fileName(m, i) }}</span>
                <button type="button" class="pv-win-min" :aria-label="`Minimize ${fileName(m, i)}`" title="Minimize" @click="minimize(i)">_</button>
              </figcaption>
              <button type="button" class="pv-win-body" :aria-label="i === at ? `Open ${m.alt || fileName(m, i)} larger` : `Bring ${m.alt || fileName(m, i)} to the front`" @click="pickWindow(i)">
                <img :src="m.thumb && i !== at ? m.thumb : m.src" :alt="m.alt || ''" loading="lazy" draggable="false">
              </button>
              <button
                type="button"
                class="pv-win-grip"
                :aria-label="`Resize ${fileName(m, i)}: arrow keys`"
                title="Drag to resize"
                @pointerdown="desk.grab($event, String(i), 'size')"
                @pointermove="desk.move"
                @pointerup="desk.drop"
                @pointercancel="desk.drop"
                @keydown="desk.sizeKey($event, String(i))"
              />
            </figure>
            </template>
            <!-- minimized windows: their title bars, piled up along the bottom -->
            <div v-if="minimized.length" class="pv-tray" aria-label="Minimized pictures">
              <button v-for="i in minimized" :key="i" type="button" class="pv-tray-item" :title="`Restore ${fileName(images[i]!, i)}`" @click="desk.restore(String(i))">
                <span class="pv-win-dots" aria-hidden="true"><i /><i /><i /></span><span class="pv-win-tab">{{ fileName(images[i]!, i) }}</span>
              </button>
            </div>
            <p v-if="n > MAX_WINDOWS && !minimized.length" class="pv-more label">+{{ n - MAX_WINDOWS }} more in Focus</p>
          </template>

          <!-- focus: one at a time, ‹ › and thumbnails to switch -->
          <template v-else>
            <button type="button" class="pv-open" :aria-label="`Open ${images[at]!.alt || p.title} larger`" @click="lightbox = at">
              <img :key="images[at]!.src" :src="images[at]!.src" :srcset="srcsetOf(images[at]!)" sizes="(min-width: 72rem) 70rem, 100vw" :alt="images[at]!.alt || `${p.title} screenshot`" class="pv-fill pv-focus-img">
            </button>
            <template v-if="n > 1">
              <button type="button" class="pv-arrow prev" aria-label="Previous picture" @click="step(-1)">‹</button>
              <button type="button" class="pv-arrow next" aria-label="Next picture" @click="step(1)">›</button>
              <div class="pv-thumbs" role="tablist" aria-label="Pictures">
                <button v-for="(m, i) in images" :key="m.src" type="button" role="tab" class="pv-thumb" :class="{ cur: i === at }" :aria-selected="i === at" :aria-label="m.alt || `Picture ${i + 1}`" @click="at = i">
                  <img :src="m.thumb || m.src" alt="" loading="lazy">
                </button>
              </div>
            </template>
          </template>

          <!-- the floating switch between the two views -->
          <button type="button" class="pv-view" :aria-label="view === 'windows' ? 'Focus: one picture at a time' : 'Windows: all the pictures at once'" @click="view = view === 'windows' ? 'focus' : 'windows'">
            <span aria-hidden="true">{{ view === 'windows' ? '◻' : '⧉' }}</span>{{ view === 'windows' ? 'Focus' : 'Windows' }}
          </button>
        </div>
      </div>
    </div>
    <MediaLightbox v-if="image" v-model:index="lightbox" :items="images" :label="p.title" />
  </section>
</template>

<style scoped>
.pv { border: 2px solid var(--c-line); background: var(--c-bg-deep); }

.pv-head { display: flex; align-items: center; justify-content: space-between; gap: var(--s-3); padding: var(--s-2) var(--s-3); border-bottom: 1px solid var(--c-line); }
.pv-now { min-width: 0; margin: 0; overflow: hidden; font-family: var(--f-display); font-size: var(--t-xl); line-height: 1.1; white-space: nowrap; text-overflow: ellipsis; color: var(--c-text); }
.pv-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: var(--s-2);
  margin-right: var(--s-2);
  vertical-align: 0.2em;
  font-family: var(--f-mono);
  font-size: var(--t-xs);
  letter-spacing: var(--tracking-label);
  text-transform: uppercase;
  color: var(--c-accent);
}
.pv-eyebrow i { width: 8px; height: 8px; background: var(--c-accent); box-shadow: 0 0 6px var(--c-accent); animation: pv-rec 1.2s steps(1) infinite; }
@keyframes pv-rec { 50% { opacity: 0.3; } }
.pv-ch { flex: none; color: var(--c-muted); text-transform: uppercase; text-decoration: none; }
a.pv-ch:hover { color: var(--c-accent); }

.pv-body { display: grid; grid-template-columns: 3.5rem minmax(0, 1fr); }
.pv-dock { display: flex; flex-direction: column; gap: var(--s-1); padding: var(--s-2) var(--s-1); border-right: 1px solid var(--c-line); }
.pv-mode {
  display: grid;
  place-items: center;
  width: 100%;
  aspect-ratio: 1;
  padding: 0;
  border: 1px solid var(--c-line);
  background: transparent;
  color: var(--c-text);
  font-family: var(--f-display);
  font-size: var(--t-lg);
  cursor: pointer;
}
.pv-mode:hover:not(:disabled) { border-color: var(--c-accent); color: var(--c-accent); }
.pv-mode.cur {
  border-color: var(--c-accent);
  background: repeating-linear-gradient(var(--c-accent) 0 2px, color-mix(in srgb, var(--c-accent) 82%, #000) 2px 3px);
  color: var(--c-bg-deep);
}
.pv-mode.off { border-style: dashed; color: var(--c-line); cursor: not-allowed; }
.pv-mode:focus-visible { outline: var(--focus); outline-offset: 2px; }

/* the screen: always the same size, whatever is on it */
.pv-screen { position: relative; aspect-ratio: 16 / 9; overflow: hidden; background: #0b0d10; }
.pv--image .pv-screen::after, .pv--video .pv-screen::after {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: repeating-linear-gradient(transparent 0 2px, rgb(0 0 0 / 0.14) 2px 3px); /* scanlines */
}
.pv-fill { position: absolute; inset: 0; display: block; width: 100%; height: 100%; border: 0; object-fit: contain; }
iframe.pv-fill { background: #fff; }
.pv-open, .pv-start { position: absolute; inset: 0; padding: 0; border: 0; background: none; cursor: zoom-in; }
.pv-start { display: grid; place-items: center; cursor: pointer; }
.pv-dim { opacity: 0.35; filter: grayscale(0.4); transition: opacity var(--d-fast) var(--ease); }
.pv-start:hover .pv-dim { opacity: 0.5; }
.pv-cta {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: var(--s-2);
  padding: var(--s-3) var(--s-5);
  border: 2px solid var(--c-accent);
  background: var(--c-bg-deep);
  color: var(--c-accent);
  font-family: var(--f-display);
  font-size: var(--t-lg);
  box-shadow: 4px 4px 0 rgb(0 0 0 / 0.5);
}
.pv-start:hover .pv-cta { background: var(--c-accent); color: var(--c-bg-deep); }
.pv-start:focus-visible .pv-cta, .pv-open:focus-visible { outline: var(--focus); outline-offset: 2px; }

/* image mode */
.pv-images { position: absolute; inset: 0; container-type: size; outline: none; }
.pv-images:focus-visible { box-shadow: inset 0 0 0 2px var(--c-accent); }
.pv-images.is-windows {
  background-color: #0b0d10;
  background-image: radial-gradient(rgb(255 255 255 / 0.06) 1px, transparent 1px);
  background-size: 16px 16px;
}
.pv-win {
  position: absolute;
  display: flex;
  flex-direction: column;
  margin: 0;
  border: 2px solid var(--c-line);
  background: var(--c-card);
  box-shadow: 4px 4px 0 var(--c-bg);
  transition: transform 0.25s var(--ease), box-shadow 0.25s var(--ease), border-color 0.25s var(--ease);
}
.pv-win:not(.front) { filter: brightness(0.7); }
.pv-win:not(.front):hover { filter: none; }
.pv-win.front { border-color: var(--c-accent); box-shadow: 6px 6px 0 var(--c-bg); animation: pv-front 0.3s steps(3); }
@keyframes pv-front { 0% { transform: translateY(8px) scale(0.97); } }
.pv-win-bar { display: flex; align-items: center; gap: var(--s-2); height: 1.5rem; padding: 0 var(--s-2); border-bottom: 1px solid var(--c-line); font-family: var(--f-mono); font-size: var(--t-xs); color: var(--c-muted); }
.pv-win-dots { display: flex; gap: 4px; }
.pv-win-dots i { width: 6px; height: 6px; background: var(--c-line); }
.pv-win-dots i:first-child { background: var(--c-accent); }
.pv-win-bar { cursor: grab; touch-action: none; user-select: none; }
.pv-win-bar:active { cursor: grabbing; }
.pv-win-tab { flex: 1; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.pv-win-min { flex: none; width: 1.25rem; height: 1.125rem; padding: 0; border: 1px solid transparent; background: none; color: var(--c-muted); font-family: var(--f-mono); font-size: var(--t-xs); line-height: 1; cursor: pointer; }
.pv-win-min:hover { border-color: var(--c-line); color: var(--c-accent); }
/* the resize grip: a stepped pixel corner */
.pv-win-grip {
  position: absolute;
  right: -2px;
  bottom: -2px;
  width: 14px;
  height: 14px;
  padding: 0;
  border: 0;
  background:
    linear-gradient(var(--c-line), var(--c-line)) 100% 100% / 4px 12px no-repeat,
    linear-gradient(var(--c-line), var(--c-line)) 100% 100% / 12px 4px no-repeat,
    linear-gradient(var(--c-line), var(--c-line)) 4px 4px / 4px 4px no-repeat;
  cursor: nwse-resize;
  touch-action: none;
}
.pv-win.front .pv-win-grip { background-image: linear-gradient(var(--c-accent), var(--c-accent)), linear-gradient(var(--c-accent), var(--c-accent)), linear-gradient(var(--c-accent), var(--c-accent)); }
/* minimized: title bars piled up along the bottom, left of the view switch */
.pv-tray { position: absolute; left: var(--s-3); bottom: var(--s-3); z-index: 55; display: flex; flex-wrap: wrap-reverse; gap: var(--s-1); max-width: calc(100% - 10rem); }
.pv-tray-item {
  display: flex;
  align-items: center;
  gap: var(--s-2);
  max-width: 11rem;
  height: 1.75rem;
  padding: 0 var(--s-2);
  border: 2px solid var(--c-line);
  background: var(--c-card);
  color: var(--c-muted);
  font-family: var(--f-mono);
  font-size: var(--t-xs);
  box-shadow: 3px 3px 0 var(--c-bg);
  cursor: pointer;
  animation: pv-tray-in 0.2s steps(3);
}
.pv-tray-item:hover { border-color: var(--c-accent); color: var(--c-text); }
@keyframes pv-tray-in { 0% { transform: translateY(100%); } }
.pv-win-body { display: block; padding: 0; border: 0; background: #fff; aspect-ratio: var(--r); cursor: pointer; }
.pv-win.front .pv-win-body { cursor: zoom-in; }
.pv-win-body img { display: block; width: 100%; height: 100%; object-fit: cover; }
.pv-more { position: absolute; left: var(--s-3); bottom: var(--s-3); margin: 0; color: var(--c-muted); }

.pv-focus-img { padding: 3% 4% 4.5rem; }
.pv-arrow {
  position: absolute;
  top: 50%;
  z-index: 5;
  display: grid;
  place-items: center;
  width: 2.5rem;
  height: 2.5rem;
  margin-top: -1.25rem;
  padding: 0;
  border: 2px solid var(--c-line);
  background: rgb(11 13 16 / 0.85);
  color: var(--c-text);
  font-size: var(--t-xl);
  line-height: 1;
  cursor: pointer;
}
.pv-arrow.prev { left: var(--s-3); }
.pv-arrow.next { right: var(--s-3); }
.pv-arrow:hover { border-color: var(--c-accent); color: var(--c-accent); }
.pv-thumbs { position: absolute; left: var(--s-3); bottom: var(--s-3); z-index: 5; display: flex; gap: var(--s-1); max-width: calc(100% - 10rem); overflow-x: auto; }
.pv-thumb { flex: none; width: 3.5rem; height: 2.5rem; padding: 0; border: 2px solid var(--c-line); background: #000; opacity: 0.6; cursor: pointer; }
.pv-thumb img { display: block; width: 100%; height: 100%; object-fit: cover; }
.pv-thumb:hover { opacity: 1; }
.pv-thumb.cur { border-color: var(--c-accent); opacity: 1; }

/* the view switch floats at the bottom right of the screen */
.pv-view {
  position: absolute;
  right: var(--s-3);
  bottom: var(--s-3);
  z-index: 60;
  display: inline-flex;
  align-items: center;
  gap: var(--s-2);
  padding: var(--s-2) var(--s-3);
  border: 2px solid var(--c-accent);
  background: var(--c-bg-deep);
  color: var(--c-accent);
  font-family: var(--f-mono);
  font-size: var(--t-xs);
  letter-spacing: var(--tracking-label);
  text-transform: uppercase;
  box-shadow: 4px 4px 0 rgb(0 0 0 / 0.5);
  cursor: pointer;
}
.pv-view:hover { background: var(--c-accent); color: var(--c-bg-deep); }
.pv-view:active { transform: translate(2px, 2px); box-shadow: 2px 2px 0 rgb(0 0 0 / 0.5); }
.pv-win-grip:focus-visible, .pv-win-min:focus-visible, .pv-tray-item:focus-visible, .pv-view:focus-visible, .pv-arrow:focus-visible, .pv-thumb:focus-visible, .pv-win-body:focus-visible { outline: var(--focus); outline-offset: 2px; }

@media (max-width: 40rem) {
  .pv-thumbs { display: none; }
  .pv-win-grip { display: none; } /* too small to resize by touch */
  .pv-focus-img { padding: 3% 4% 3.5rem; }
  .pv-now { font-size: var(--t-lg); white-space: normal; }
  .pv-body { grid-template-columns: 1fr; }
  .pv-dock { flex-direction: row; padding: var(--s-1) var(--s-2); border-right: 0; border-bottom: 1px solid var(--c-line); }
  .pv-mode { width: 2.75rem; }
}
@media (prefers-reduced-motion: reduce) { .pv-eyebrow i, .pv-win.front { animation: none; } .pv-win { transition: none; } .pv-tray-item { animation: none; } }
</style>
