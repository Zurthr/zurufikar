<script setup lang="ts">
/* A boxed note. The icon button steps through the kinds: note, tip, warning, quote */
import { NodeViewContent, NodeViewWrapper, nodeViewProps } from '@tiptap/vue-3'

const props = defineProps(nodeViewProps)
const KINDS = [
  { tone: 'note', icon: '💡' },
  { tone: 'tip', icon: '✅' },
  { tone: 'warn', icon: '⚠️' },
  { tone: 'quote', icon: '💬' },
]
function next() {
  const i = KINDS.findIndex((k) => k.tone === props.node.attrs.tone)
  props.updateAttributes(KINDS[(i + 1) % KINDS.length]!)
}
</script>

<template>
  <NodeViewWrapper as="aside" class="ed-callout pf-callout" :data-tone="node.attrs.tone">
    <button type="button" class="pf-callout-icon ed-callout-icon" contenteditable="false" :title="`${node.attrs.tone}: click for another kind`" @click="next">{{ node.attrs.icon }}</button>
    <NodeViewContent class="pf-callout-body" />
  </NodeViewWrapper>
</template>
