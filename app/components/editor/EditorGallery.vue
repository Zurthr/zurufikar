<script setup lang="ts">
/* Several pictures in the text: a preview in the chosen layout, edited with the same field as project galleries */
import { NodeViewWrapper, nodeViewProps } from '@tiptap/vue-3'
import type { MediaItem } from '~~/shared/types'

const props = defineProps(nodeViewProps)
const ctx = inject(PAGE_EDITOR)!
const items = computed<MediaItem[]>(() => (props.node.attrs.items as MediaItem[]) ?? [])
const editing = ref(!items.value.length)
const uid = `gal-${Math.random().toString(36).slice(2, 8)}`
</script>

<template>
  <NodeViewWrapper class="ed-figure ed-gallery" :class="{ 'is-selected': selected }" data-drag-handle>
    <div contenteditable="false">
      <div class="ed-gallery-bar">
        <span class="label">Gallery · {{ items.length }}</span>
        <select :value="node.attrs.layout" aria-label="Layout" @change="updateAttributes({ layout: ($event.target as HTMLSelectElement).value })">
          <option v-for="[v, l] in LAYOUT_CHOICES" :key="v" :value="v">{{ l }}</option>
        </select>
        <button type="button" class="ed-chip" :aria-expanded="editing" @click="editing = !editing">{{ editing ? 'Done' : 'Edit pictures' }}</button>
      </div>
      <MediaGallery v-if="items.length && !editing" :items="items" :layout="node.attrs.layout" label="Gallery" :jack="false" />
      <AdminMediaField v-if="editing" :id="uid" :model-value="items" :sb="ctx.sb" :folder="ctx.folder" @update:model-value="updateAttributes({ items: $event })" />
    </div>
  </NodeViewWrapper>
</template>
