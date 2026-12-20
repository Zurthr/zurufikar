<script setup lang="ts">
/*
 * Rendered page text (trusted HTML written in the admin). Its pictures open in the lightbox,
 * as one gallery in reading order. A picture inside a link stays a link.
 */
import type { MediaItem } from '~~/shared/types'

const props = defineProps<{ html: string; label?: string }>()
const root = ref<HTMLElement | null>(null)
const items = ref<MediaItem[]>([])
const open = ref<number | null>(null)

function collect() {
  const imgs = [...(root.value?.querySelectorAll<HTMLImageElement>('img') ?? [])].filter((img) => !img.closest('a'))
  items.value = imgs.map((img, i) => {
    img.dataset.lb = String(i)
    img.tabIndex = 0
    img.setAttribute('role', 'button')
    const caption = img.closest('figure')?.querySelector('figcaption')?.textContent?.trim() || img.title || null
    img.setAttribute('aria-label', `Open ${img.alt || caption || `image ${i + 1}`}`)
    return { src: img.currentSrc || img.src, alt: img.alt, caption, w: img.naturalWidth || null, h: img.naturalHeight || null, kind: 'image' }
  })
}
/* scroll galleries in the text: utils/scrollGallery.ts holds the screen and moves them sideways */
let detach: (() => void)[] = []
function jack() {
  detach.forEach((d) => d())
  detach = [...(root.value?.querySelectorAll<HTMLElement>('.pf-gallery--scroll') ?? [])].map(attachScrollGallery)
}
onMounted(() => { collect(); jack() })
watch(() => props.html, () => nextTick(() => { collect(); jack() }))
onBeforeUnmount(() => detach.forEach((d) => d()))

function pick(e: Event) {
  // a gallery's "View all": open its first picture
  const all = (e.target as HTMLElement).closest('[data-gal-all]')
  if (all) {
    const first = all.closest('.pf-gallery')?.querySelector<HTMLImageElement>('img[data-lb]')
    if (first) open.value = Number(first.dataset.lb)
    return
  }
  const img = (e.target as HTMLElement).closest<HTMLImageElement>('img[data-lb]')
  if (!img) return
  e.preventDefault()
  const i = Number(img.dataset.lb)
  // the size may only be known now that it has loaded
  const m = items.value[i]
  if (m && !m.w && img.naturalWidth) items.value[i] = { ...m, w: img.naturalWidth, h: img.naturalHeight }
  open.value = i
}
const keypick = (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') pick(e) }
</script>

<template>
  <div>
    <!-- eslint-disable-next-line vue/no-v-html -- admin-authored -->
    <div ref="root" class="prose" @click="pick" @keydown="keypick" v-html="html" />
    <MediaLightbox v-if="items.length" v-model:index="open" :items="items" :label="label" />
  </div>
</template>

<style scoped>
.prose :deep(img[data-lb]) { cursor: zoom-in; }
.prose :deep(.fr:has(img[data-lb]:hover)) { border-color: var(--c-accent); }
.prose :deep(.fr-body img[data-lb]:hover) { transform: scale(1.02); }
.prose :deep(.fr--contain .fr-body img[data-lb]:hover) { transform: scale(1.01); }
.prose :deep(img[data-lb]:focus-visible) { outline: var(--focus); outline-offset: var(--focus-offset); }
</style>
