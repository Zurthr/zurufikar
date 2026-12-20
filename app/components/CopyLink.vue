<script setup lang="ts">
/* Copies the page's address (without any #section) */
const copied = ref(false)
async function copy() {
  try {
    await navigator.clipboard.writeText(location.href.split('#')[0]!)
    copied.value = true
    setTimeout(() => { copied.value = false }, 2000)
  } catch { /* the browser refused: nothing to do */ }
}
</script>

<template>
  <button type="button" class="copy label" @click="copy">
    <span aria-live="polite">{{ copied ? 'Link copied' : 'Copy link' }}</span>
  </button>
</template>

<style scoped>
.copy { padding: var(--s-1) var(--s-2); border: var(--b-line); background: none; color: var(--c-muted); cursor: pointer; }
.copy:hover { border-color: var(--c-accent); color: var(--c-text); }
</style>
