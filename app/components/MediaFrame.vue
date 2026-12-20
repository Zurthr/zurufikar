<script setup lang="ts">
/*
 * One picture or clip in its frame (see .fr in assets/css/page.css and frameOf in shared/media.ts).
 * cell: the shape of the slot it fills (width ÷ height), or null to keep its own shape.
 */
import type { MediaItem } from '~~/shared/types'

const props = withDefaults(defineProps<{
  m: MediaItem
  cell?: number | null
  alt?: string
  title?: string // the window bar's text
  sizes?: string
  thumb?: boolean // the small copy is enough (strips)
  autoplay?: boolean
  bare?: boolean // ignore the item's frame: a plain border
}>(), { cell: null, alt: '', title: '', sizes: undefined, thumb: false, autoplay: false, bare: false })

const item = computed(() => (props.bare ? { ...props.m, frame: null } : props.m))
const cls = computed(() => frameClass(item.value, props.cell))
const windowed = computed(() => frameOf(item.value, props.cell).frame === 'window')
</script>

<template>
  <span :class="cls">
    <span v-if="windowed" class="fr-bar" aria-hidden="true"><i /><i /><i /><span v-if="title" class="fr-title">{{ title }}</span></span>
    <span class="fr-body" :style="cell == null ? { aspectRatio: ratioOf(m) } : undefined">
      <video v-if="m.kind === 'video'" :src="m.src" muted loop playsinline :autoplay="autoplay" preload="metadata" aria-hidden="true" />
      <img v-else :src="thumb ? m.thumb || m.src : m.src" :srcset="thumb ? undefined : srcsetOf(m)" :sizes="sizes" :alt="alt" :width="m.w ?? undefined" :height="m.h ?? undefined" loading="lazy" decoding="async">
    </span>
  </span>
</template>
