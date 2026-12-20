<script setup lang="ts">
/*
 * A gallery of pictures and clips (MediaItem[]). Every item opens the lightbox, and sits in its frame
 * (MediaFrame). Items keep their space while loading (from their stored size) over a dotted placeholder.
 * Layouts are described in app/utils/gallery.ts; 'auto' picks full for one, rows for two, bento for more.
 */
import type { MediaItem } from '~~/shared/types'

// jack: false shows a scroll gallery as a plain swipe row (previews in the admin)
const props = withDefaults(defineProps<{ items: MediaItem[]; layout?: GalleryLayout; label?: string; jack?: boolean }>(), { layout: 'auto', jack: true })

const lay = computed(() => resolveLayout(props.layout, props.items))
const n = computed(() => props.items.length)
const indexed = computed(() => props.items.map((m, i) => ({ m, i })))
const rows = computed(() => chunkRows(indexed.value, ({ m }) => ratioOf(m)).map((items) => ({ items, max: rowMaxWidth(items.reduce((s, { m }) => s + ratioOf(m), 0)) })))
const tiles = computed(() => bento(props.items))
const open = ref<number | null>(null)

/* clips play muted in the gallery, unless the visitor prefers less motion */
const still = ref(false)
onMounted(() => { still.value = matchMedia('(prefers-reduced-motion: reduce)').matches })

const sizes = computed(() => ({
  full: '(min-width: 52rem) 48rem, 100vw',
  rows: '(min-width: 52rem) 24rem, 100vw',
  bento: '(min-width: 52rem) 32rem, 100vw',
  scroll: '(min-width: 52rem) 60rem, 85vw',
  grid: '(min-width: 52rem) 24rem, 50vw',
  masonry: '(min-width: 52rem) 24rem, 50vw',
  carousel: '(min-width: 52rem) 40rem, 85vw',
  strip: '8rem',
})[lay.value])

/* scroll: the script holds the screen and moves the row (wide screens only) */
const runway = ref<HTMLElement | null>(null)
let detach: (() => void) | null = null
watch([runway, () => props.items, () => props.jack], () => {
  detach?.()
  detach = null
  if (runway.value && props.jack) nextTick(() => { if (runway.value) detach = attachScrollGallery(runway.value) })
}, { flush: 'post' })
onBeforeUnmount(() => detach?.())

/* carousel: buttons step one item */
const track = ref<HTMLElement | null>(null)
function step(dir: 1 | -1) {
  const t = track.value
  if (!t) return
  const first = t.firstElementChild as HTMLElement | null
  t.scrollBy({ left: dir * ((first?.offsetWidth ?? t.clientWidth * 0.8) + 16), behavior: 'smooth' })
}
</script>

<template>
  <div v-if="n" class="gal" :class="`gal--${lay}`">
    <!-- bento: a lead tile and smaller ones; captions show on hover; past six, the last tile says +N -->
    <template v-if="lay === 'bento'">
      <div class="bento">
        <figure v-for="(t, k) in tiles.cells" :key="items[k]!.src + k" class="bento-cell" :style="{ '--c': t.c, '--r': t.r }">
          <button type="button" class="gal-open" :aria-label="`Open ${mediaAlt(items[k]!, k, n, label)}`" @click="open = k">
            <MediaFrame :m="items[k]!" :cell="t.cell" :alt="mediaAlt(items[k]!, k, n, label)" :title="label" :sizes="k === 0 ? sizes : '(min-width: 52rem) 16rem, 50vw'" :autoplay="!still" />
            <span v-if="k === tiles.cells.length - 1 && tiles.more" class="bento-more" aria-hidden="true">+{{ tiles.more }}</span>
          </button>
          <span class="bento-no" aria-hidden="true">{{ pad2(k + 1) }}</span>
          <figcaption v-if="items[k]!.caption" class="bento-cap">{{ items[k]!.caption }}</figcaption>
        </figure>
      </div>
      <button v-if="n > 1" type="button" class="gal-all label" @click="open = 0">View all · {{ pad2(n) }} <span aria-hidden="true">⤢</span></button>
    </template>

    <!-- scroll: see utils/scrollGallery.ts; captions show in the bar under the row -->
    <div v-else-if="lay === 'scroll'" ref="runway" class="sj" :aria-label="label ? `${label}: gallery` : 'Gallery'" role="group">
      <div class="sj-pin">
        <div class="sj-track">
          <figure v-for="{ m, i } in indexed" :key="m.src + i" class="sj-item" :style="{ '--r': ratioOf(m) }" :data-r="ratioOf(m)" :data-cap="m.caption ?? ''">
            <button type="button" class="gal-open" :aria-label="`Open ${mediaAlt(m, i, n, label)}`" @click="open = i">
              <MediaFrame :m="m" :cell="ratioOf(m)" :alt="mediaAlt(m, i, n, label)" :title="label" :sizes="sizes" :autoplay="!still" />
            </button>
          </figure>
        </div>
        <div class="sj-bar">
          <span class="sj-count label">01 / {{ pad2(n) }}</span>
          <span class="sj-line" aria-hidden="true"><span class="sj-fill" /></span>
          <span class="sj-cap" aria-live="polite" />
          <button type="button" class="gal-all label sj-all" @click="open = 0">View all <span aria-hidden="true">⤢</span></button>
        </div>
      </div>
    </div>

    <!-- rows: justified, each item's flex share is its width-to-height ratio, so a row shares one height -->
    <template v-else-if="lay === 'rows'">
      <div v-for="(row, r) in rows" :key="r" class="gal-row" :style="{ maxWidth: row.max }">
        <figure v-for="{ m, i } in row.items" :key="m.src + i" class="gal-item" :style="{ flexGrow: ratioOf(m), flexBasis: 0 }">
          <button type="button" class="gal-open" :aria-label="`Open ${mediaAlt(m, i, n, label)}`" @click="open = i">
            <MediaFrame :m="m" :alt="mediaAlt(m, i, n, label)" :title="label" :sizes="sizes" :autoplay="!still" />
          </button>
          <figcaption v-if="m.caption">{{ m.caption }}</figcaption>
        </figure>
      </div>
      <button v-if="n > 2" type="button" class="gal-all label" @click="open = 0">View all · {{ pad2(n) }} <span aria-hidden="true">⤢</span></button>
    </template>

    <!-- carousel and strip: one row that scrolls sideways -->
    <div v-else-if="lay === 'carousel' || lay === 'strip'" class="gal-scroll">
      <div ref="track" class="gal-track" tabindex="0" role="group" :aria-label="label ? `${label}: gallery` : 'Gallery'">
        <figure v-for="{ m, i } in indexed" :key="m.src + i" class="gal-item">
          <button type="button" class="gal-open" :style="{ aspectRatio: ratioOf(m) }" :aria-label="`Open ${mediaAlt(m, i, n, label)}`" @click="open = i">
            <MediaFrame :m="m" :cell="ratioOf(m)" :bare="lay === 'strip'" :thumb="lay === 'strip'" :alt="mediaAlt(m, i, n, label)" :title="label" :sizes="sizes" :autoplay="!still && lay === 'carousel'" />
            <span v-if="m.kind === 'video' && lay === 'strip'" class="gal-play" aria-hidden="true">▶</span>
          </button>
          <figcaption v-if="m.caption && lay === 'carousel'">{{ m.caption }}</figcaption>
        </figure>
      </div>
      <div v-if="lay === 'carousel' && n > 1" class="gal-steps">
        <span class="label">{{ pad2(n) }} items · swipe or</span>
        <button type="button" class="gal-step" @click="step(-1)"><span aria-hidden="true">‹</span><span class="sr">Scroll back</span></button>
        <button type="button" class="gal-step" @click="step(1)"><span aria-hidden="true">›</span><span class="sr">Scroll on</span></button>
      </div>
    </div>

    <!-- full, grid, masonry -->
    <template v-else>
      <figure v-for="{ m, i } in indexed" :key="m.src + i" class="gal-item">
        <button type="button" class="gal-open" :aria-label="`Open ${mediaAlt(m, i, n, label)}`" @click="open = i">
          <MediaFrame :m="m" :cell="lay === 'grid' ? 4 / 3 : null" :alt="mediaAlt(m, i, n, label)" :title="label" :sizes="sizes" :autoplay="!still" />
        </button>
        <figcaption v-if="m.caption">{{ m.caption }}</figcaption>
      </figure>
    </template>

    <MediaLightbox v-model:index="open" :items="items" :label="label" />
  </div>
</template>

<style scoped>
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

.gal { --gap: var(--s-3); display: grid; gap: var(--gap); }
.gal-item { position: relative; display: grid; gap: var(--s-2); min-width: 0; margin: 0; }
.gal-open { position: relative; display: block; width: 100%; height: 100%; padding: 0; border: 0; background: none; color: inherit; cursor: zoom-in; }
.gal-open:focus-visible { outline: var(--focus); outline-offset: var(--focus-offset); }
.gal-open:hover :deep(.fr), .gal-open:focus-visible :deep(.fr) { border-color: var(--c-accent); }
.gal-open:hover :deep(.fr-body :is(img, video)) { transform: scale(1.02); }
.gal-open:hover :deep(.fr--contain .fr-body :is(img, video)) { transform: scale(1.01); }
figcaption { color: var(--c-muted); font-size: var(--t-sm); line-height: var(--lh-snug); }
figcaption:not(.bento-cap)::before { content: '↳ '; color: var(--c-accent); font-family: var(--f-mono); }

/* full: its own shape, never taller than most of the screen */
.gal--full :deep(.fr-body) { max-height: 80vh; }
.gal--full :deep(.fr-body :is(img, video)) { object-fit: contain; }

/* bento: the grid itself is styled in page.css, shared with galleries in the text */
.gal--bento { --gap: var(--s-2); }

/* rows */
.gal-row { display: flex; gap: var(--gap); align-items: flex-start; }
@media (max-width: 40rem) {
  .gal-row { flex-direction: column; }
  .gal-row .gal-item { flex-basis: auto !important; width: 100%; }
}

/* grid: even 4:3 tiles */
.gal--grid { grid-template-columns: repeat(auto-fill, minmax(min(100%, 14rem), 1fr)); }
.gal--grid .gal-open { aspect-ratio: 4 / 3; }

/* masonry: columns; items don't split across them */
.gal--masonry { display: block; columns: 2 16rem; column-gap: var(--gap); }
.gal--masonry .gal-item { break-inside: avoid; margin-bottom: var(--gap); }

/* carousel and strip */
.gal-scroll { display: grid; gap: var(--s-2); min-width: 0; }
.gal-track {
  display: flex;
  gap: var(--gap);
  overflow-x: auto;
  overscroll-behavior-x: contain;
  scroll-snap-type: x mandatory;
  scroll-padding-inline: 0;
}
.gal-track:focus-visible { outline: var(--focus); outline-offset: var(--focus-offset); }
.gal-track .gal-item { flex: none; scroll-snap-align: start; }
.gal--carousel .gal-track .gal-open { height: min(60vh, 28rem); width: auto; }
.gal--carousel .gal-track .gal-item { max-width: 85%; }
.gal--carousel .gal-track .gal-open { max-width: 100%; } /* a very wide item is cropped to its slot */
.gal--carousel figcaption { max-width: 32rem; }
.gal--strip { --gap: var(--s-2); }
.gal--strip .gal-track .gal-open { height: 5rem; width: auto; max-width: 9rem; }
.gal-play {
  position: absolute;
  right: var(--s-1);
  bottom: var(--s-1);
  padding: 0 var(--s-1);
  border: var(--b-line);
  background: var(--c-bg);
  color: var(--c-accent);
  font-size: var(--t-xs);
}
.gal-steps { display: flex; align-items: center; justify-content: flex-end; gap: var(--s-2); color: var(--c-muted); }
.gal-step {
  width: var(--s-5);
  height: var(--s-5);
  padding: 0;
  border: var(--b-line);
  background: var(--c-bg);
  color: var(--c-text);
  font-size: var(--t-lg);
  line-height: 1;
  cursor: pointer;
}
.gal-step:hover { border-color: var(--c-accent); color: var(--c-accent); }
</style>
