<script setup lang="ts">
defineProps<{ label: string; hint?: string; id: string }>()
</script>

<template>
  <div class="field">
    <label :for="id" class="label">{{ label }}</label>
    <slot />
    <p v-if="hint" class="hint">{{ hint }}</p>
  </div>
</template>

<style scoped>
.field { display: flex; flex-direction: column; gap: var(--s-1); }
.hint { font-size: var(--t-xs); color: var(--c-muted); }
.field :deep(input:not([type='checkbox'])),
.field :deep(textarea),
.field :deep(select) {
  width: 100%;
  min-height: var(--s-6);
  padding: var(--s-2) var(--s-3);
  border: var(--b-line);
  border-radius: var(--radius);
  background: var(--c-bg-deep);
  color: var(--c-text);
}
.field :deep(textarea) { min-height: 8rem; resize: vertical; font-family: var(--f-mono); font-size: var(--t-sm); line-height: var(--lh-body); }
.field :deep(input:focus-visible),
.field :deep(textarea:focus-visible),
.field :deep(select:focus-visible) { outline: var(--focus); outline-offset: 0; border-color: var(--c-accent); }
</style>
