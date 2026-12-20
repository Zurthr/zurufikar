<script setup lang="ts">
/* A code block with its language (used for highlighting on the page) */
import { NodeViewContent, NodeViewWrapper, nodeViewProps } from '@tiptap/vue-3'
import { CODE_LANGS } from '~~/shared/pageDoc'

defineProps(nodeViewProps)
</script>

<template>
  <NodeViewWrapper class="ed-code pf-code">
    <select contenteditable="false" class="ed-code-lang" :value="node.attrs.language ?? ''" aria-label="Language" @change="updateAttributes({ language: ($event.target as HTMLSelectElement).value || null })">
      <option v-for="l in CODE_LANGS" :key="l.id" :value="l.id">{{ l.label }}</option>
    </select>
    <pre><NodeViewContent as="code" /></pre>
  </NodeViewWrapper>
</template>
