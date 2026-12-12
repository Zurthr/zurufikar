<script setup lang="ts">
import type { ZoneSection } from '~/composables/useZone'
defineProps<{ sections: ZoneSection[]; active: string }>()
</script>

<template>
  <nav class="zone-nav" aria-label="On this page">
    <p class="brace">.zur {</p>
    <ul>
      <li v-for="s in sections" :key="s.id">
        <a :href="`#${s.id}`" :class="{ 'is-active': s.id === active }" :aria-current="s.id === active ? 'location' : undefined">
          <img :src="s.icon" alt="" width="20" height="20">
          <span>{{ s.nav }};</span>
        </a>
      </li>
    </ul>
    <p class="brace">}</p>
  </nav>
</template>

<style scoped>
.zone-nav {
  position: relative;
  z-index: 1; /* above the sidebar gears tucked behind it */
  display: flex;
  flex-direction: column;
  gap: var(--s-2);
  padding-top: var(--s-4);
}
.brace { font-family: var(--f-mono); font-size: var(--t-md); color: var(--c-muted); }
ul { display: flex; flex-direction: column; gap: var(--s-1); padding: 0 0 0 var(--s-3); margin: 0; list-style: none; border-left: var(--b-dash); }
a {
  display: flex;
  align-items: center;
  gap: var(--s-2);
  padding: var(--s-1) var(--s-2);
  border: var(--b-width) solid transparent;
  font-family: var(--f-mono);
  font-size: var(--t-sm);
  color: var(--c-muted);
  text-decoration: none;
  transition: color var(--d-fast) var(--ease), border-color var(--d-fast) var(--ease), background var(--d-fast) var(--ease);
}
a img { image-rendering: pixelated; opacity: 0.55; filter: grayscale(1); transition: opacity var(--d-fast), filter var(--d-fast); }
a:hover { color: var(--c-text); }
a.is-active { color: var(--c-text); border-color: var(--c-line); background: color-mix(in srgb, var(--c-card) 70%, transparent); }
a.is-active img { opacity: 1; filter: none; }
a.is-active span { color: var(--c-accent); }
</style>
