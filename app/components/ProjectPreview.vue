<script setup lang="ts">
/*
 * The project page's preview player: one fixed-size screen with three modes, in this order:
 *   Interactive  the project's demo_url in a frame, started with a click (nothing loads before that)
 *   Video        preview_video (.mp4, YouTube or Vimeo), else a video cover, else the first clip in the gallery
 *   Image        the cover, else the first picture in the gallery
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
const image = computed<MediaItem | null>(() => {
  if (props.p.cover && !isVideo(props.p.cover)) {
    const known = props.p.media.find((m) => m.src === props.p.cover)
    return known ?? { src: props.p.cover, alt: `${props.p.title} screenshot`, caption: null, w: null, h: null, kind: 'image' }
  }
  return props.p.media.find((m) => m.kind === 'image') ?? null
})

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
</script>

<template>
  <section v-if="mode" class="pv" :class="`pv--${mode}`" :aria-label="title">
    <header class="pv-head">
      <p class="pv-now"><span class="pv-eyebrow"><i aria-hidden="true" />{{ eyebrow }}</span>{{ title }}</p>
      <a v-if="mode === 'interactive' && demo" :href="demo" target="_blank" rel="noopener" class="pv-ch label">Open in a new tab ↗</a>
      <span v-else class="pv-ch label">{{ mode }}</span>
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

        <button v-else-if="mode === 'image' && image" type="button" class="pv-open" :aria-label="`Open ${image.alt || p.title} larger`" @click="lightbox = 0">
          <img :src="image.src" :srcset="srcsetOf(image)" sizes="(min-width: 72rem) 70rem, 100vw" :alt="image.alt || `${p.title} screenshot`" class="pv-fill">
        </button>
      </div>
    </div>
    <MediaLightbox v-if="image" v-model:index="lightbox" :items="[image]" :label="p.title" />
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

@media (max-width: 40rem) {
  .pv-now { font-size: var(--t-lg); white-space: normal; }
  .pv-body { grid-template-columns: 1fr; }
  .pv-dock { flex-direction: row; padding: var(--s-1) var(--s-2); border-right: 0; border-bottom: 1px solid var(--c-line); }
  .pv-mode { width: 2.75rem; }
}
@media (prefers-reduced-motion: reduce) { .pv-eyebrow i { animation: none; } }
</style>
