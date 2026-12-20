<script setup lang="ts">
/* Image and text side by side. ⇄ swaps the sides; the text side takes any blocks, plain or on a card. Stacks on phones. */
import { NodeViewContent, NodeViewWrapper, nodeViewProps } from '@tiptap/vue-3'
import type { MediaItem } from '~~/shared/types'

const props = defineProps(nodeViewProps)
const showAlt = ref(false)
const set = (attrs: Record<string, unknown>) => props.updateAttributes(attrs)
const framed = computed<MediaItem>(() => ({ src: props.node.attrs.src, alt: props.node.attrs.alt, caption: null, w: props.node.attrs.w, h: props.node.attrs.h, kind: 'image', frame: props.node.attrs.frame }))
</script>

<template>
  <NodeViewWrapper class="pf-split ed-split" :class="{ 'is-selected': selected }" :data-side="node.attrs.side" :data-text="node.attrs.text === 'card' ? 'card' : undefined" :data-tall="node.attrs.src && ratioOf(framed) < 0.9 ? '' : undefined" :style="{ '--r': ratioOf(framed) }">
    <div class="pf-split-media" contenteditable="false">
      <EditorPicker v-if="!node.attrs.src" label="Image" @picked="set($event)" />
      <figure v-else>
        <MediaFrame :m="framed" :alt="node.attrs.alt" />
        <input class="ed-split-cap" :value="node.attrs.caption" placeholder="Caption (optional)" aria-label="Caption" @input="set({ caption: ($event.target as HTMLInputElement).value })" @keydown.enter.prevent>
      </figure>
      <div class="ed-split-tools">
        <button type="button" class="ed-chip" :title="`Put the picture on the ${node.attrs.side === 'left' ? 'right' : 'left'}`" @click="set({ side: node.attrs.side === 'left' ? 'right' : 'left' })">⇄ Swap</button>
        <button type="button" class="ed-chip" :aria-pressed="node.attrs.text === 'card'" title="Show the text plain or on a card" @click="set({ text: node.attrs.text === 'card' ? 'plain' : 'card' })">Text: {{ node.attrs.text === 'card' ? 'Card' : 'Plain' }}</button>
        <template v-if="node.attrs.src">
          <select class="ed-chip" :value="node.attrs.frame ?? 'auto'" aria-label="Frame" title="Frame" @change="set({ frame: ($event.target as HTMLSelectElement).value === 'auto' ? null : ($event.target as HTMLSelectElement).value })">
            <option v-for="[v, l] in FRAMES" :key="v" :value="v">{{ l }}</option>
          </select>
          <button type="button" class="ed-chip" :class="{ warn: !node.attrs.alt }" :aria-pressed="showAlt" @click="showAlt = !showAlt">Alt{{ node.attrs.alt ? '' : ' missing' }}</button>
          <button type="button" class="ed-chip" title="Choose another picture" @click="set({ src: '', w: null, h: null })">Replace</button>
        </template>
      </div>
      <input v-if="showAlt" class="ed-alt" :value="node.attrs.alt" placeholder="Describe the picture for people who can't see it" aria-label="Alt text" @input="set({ alt: ($event.target as HTMLInputElement).value })" @keydown.enter.prevent="showAlt = false">
    </div>
    <NodeViewContent class="pf-split-text" />
  </NodeViewWrapper>
</template>
