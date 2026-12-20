<script setup lang="ts">
/* A picture block: an upload or link box while empty, then the picture with its caption and alt text */
import { NodeViewWrapper, nodeViewProps } from '@tiptap/vue-3'
import type { MediaItem } from '~~/shared/types'

const props = defineProps(nodeViewProps)
const showAlt = ref(false)
const set = (attrs: Record<string, unknown>) => props.updateAttributes(attrs)
/* the block as a gallery item, for its framed preview */
const framed = computed<MediaItem>(() => ({ src: props.node.attrs.src, alt: props.node.attrs.alt, caption: null, w: props.node.attrs.w, h: props.node.attrs.h, kind: 'image', frame: props.node.attrs.frame }))

</script>

<template>
  <NodeViewWrapper class="ed-figure" :class="{ 'is-selected': selected }" data-drag-handle>
    <EditorPicker v-if="!node.attrs.src" @picked="set($event)" />
    <figure v-else contenteditable="false">
      <MediaFrame class="ed-framed" :m="framed" :alt="node.attrs.alt" title="" :style="node.attrs.w ? { maxWidth: `min(100%, ${node.attrs.w}px)` } : undefined" />
      <div class="ed-cap">
        <input :value="node.attrs.caption" placeholder="Add a caption" aria-label="Caption" @input="set({ caption: ($event.target as HTMLInputElement).value })" @keydown.enter.prevent>
        <button type="button" class="ed-chip" :class="{ warn: !node.attrs.alt }" :aria-pressed="showAlt" @click="showAlt = !showAlt">Alt{{ node.attrs.alt ? '' : ' missing' }}</button>
        <select class="ed-chip" :value="node.attrs.frame ?? 'auto'" aria-label="Frame" title="Frame" @change="set({ frame: ($event.target as HTMLSelectElement).value === 'auto' ? null : ($event.target as HTMLSelectElement).value })">
          <option v-for="[v, l] in FRAMES" :key="v" :value="v">{{ l }}</option>
        </select>
        <button type="button" class="ed-chip" title="Choose another picture" @click="set({ src: '', w: null, h: null })">Replace</button>
      </div>
      <input v-if="showAlt" class="ed-alt" :value="node.attrs.alt" placeholder="Describe the picture for people who can't see it" aria-label="Alt text" @input="set({ alt: ($event.target as HTMLInputElement).value })" @keydown.enter.prevent="showAlt = false">
    </figure>
  </NodeViewWrapper>
</template>
