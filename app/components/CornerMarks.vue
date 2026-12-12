<!-- Square crosshair markers at the four corners of the parent (parent needs position: relative). -->
<template>
  <span class="marks" aria-hidden="true"><i /><i /><i /><i /></span>
</template>

<style scoped>
.marks { display: contents; }
.marks i {
  position: absolute;
  width: var(--mark);
  height: var(--mark);
  border: var(--b-width) solid var(--c-muted);
  background: var(--c-bg);
  z-index: 1;
}
.marks i:nth-child(1) { top: calc(var(--mark) / -2); left: calc(var(--mark) / -2); }
.marks i:nth-child(2) { top: calc(var(--mark) / -2); right: calc(var(--mark) / -2); }
.marks i:nth-child(3) { bottom: calc(var(--mark) / -2); left: calc(var(--mark) / -2); }
.marks i:nth-child(4) { bottom: calc(var(--mark) / -2); right: calc(var(--mark) / -2); }
</style>
