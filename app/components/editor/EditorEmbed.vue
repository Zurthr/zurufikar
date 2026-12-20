<script setup lang="ts">
/* A YouTube or Vimeo video: a link box while empty, then the player and a caption */
import { NodeViewWrapper, nodeViewProps } from '@tiptap/vue-3'
import { embedUrl } from '~~/shared/pageDoc'

const props = defineProps(nodeViewProps)
const link = ref('')
const error = ref('')
const url = computed(() => embedUrl(String(props.node.attrs.src ?? '')))
function use() {
  if (!embedUrl(link.value)) { error.value = 'That isn\'t a YouTube or Vimeo link'; return }
  error.value = ''
  props.updateAttributes({ src: link.value.trim() })
}
</script>

<template>
  <NodeViewWrapper class="ed-figure" :class="{ 'is-selected': selected }" data-drag-handle>
    <div v-if="!url" class="ed-empty" contenteditable="false">
      <span class="label">Video</span>
      <input v-model="link" type="url" placeholder="Paste a YouTube or Vimeo link" aria-label="Video link" @keydown.enter.prevent="use">
      <button type="button" class="ed-btn" @click="use">Embed</button>
      <p v-if="error" class="ed-error" role="alert">{{ error }}</p>
    </div>
    <figure v-else contenteditable="false">
      <div class="ed-embed"><iframe :src="url" title="Video" loading="lazy" allowfullscreen /></div>
      <div class="ed-cap">
        <input :value="node.attrs.caption" placeholder="Add a caption" aria-label="Caption" @input="updateAttributes({ caption: ($event.target as HTMLInputElement).value })" @keydown.enter.prevent>
        <button type="button" class="ed-chip" @click="updateAttributes({ src: '' })">Change</button>
      </div>
    </figure>
  </NodeViewWrapper>
</template>
