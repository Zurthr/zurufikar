<script setup lang="ts">
/* A line that opens: the summary is typed in the box, the rest is ordinary blocks */
import { NodeViewContent, NodeViewWrapper, nodeViewProps } from '@tiptap/vue-3'

defineProps(nodeViewProps)
const open = ref(true)
</script>

<template>
  <NodeViewWrapper class="ed-toggle pf-toggle" :class="{ 'is-open': open }">
    <div class="ed-toggle-head" contenteditable="false">
      <button type="button" class="ed-toggle-btn" :aria-expanded="open" :aria-label="open ? 'Close' : 'Open'" @click="open = !open">▸</button>
      <input :value="node.attrs.summary" placeholder="Toggle title" aria-label="Toggle title" @input="updateAttributes({ summary: ($event.target as HTMLInputElement).value })" @keydown.enter.prevent>
    </div>
    <NodeViewContent v-show="open" class="pf-toggle-body" />
  </NodeViewWrapper>
</template>
