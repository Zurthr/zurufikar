<template>
  <span class="tag"><slot /></span>
</template>

<style scoped>
.tag {
  display: inline-block;
  padding: 0 var(--s-2);
  border: var(--b-line);
  font-family: var(--f-mono);
  font-size: var(--t-xs);
  line-height: 1.6rem;
  color: var(--c-muted);
  white-space: nowrap;
}
</style>
