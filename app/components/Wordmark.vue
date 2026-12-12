<script setup lang="ts">
import { cellsPath, wordmarkCells } from '~~/shared/wordmark'
withDefaults(defineProps<{ label?: string }>(), { label: 'ZURU' })
const { word, star, width, height, top } = wordmarkCells()
const vb = `0 ${top} ${width} ${height - top}`
const wordPath = cellsPath(word)
const starPath = cellsPath(star)
</script>

<template>
  <svg class="wordmark" :viewBox="vb" role="img" :aria-label="label" shape-rendering="crispEdges">
    <path :d="wordPath" class="w" />
    <path :d="starPath" class="s" />
  </svg>
</template>

<style scoped>
.wordmark { height: 1.5em; width: auto; overflow: visible; }
.w { fill: currentColor; }
.s { fill: var(--c-accent); transform-box: fill-box; transform-origin: center; transition: transform var(--d-slow) var(--ease); }
a:hover .s, .wordmark:hover .s { transform: rotate(90deg); }
</style>
