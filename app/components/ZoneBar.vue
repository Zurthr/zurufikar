<script setup lang="ts">
/*
 * Sticky section bar styled as a browser tab strip. Every tab is the same
 * height; the active one is joined to the page below. Tabs are links.
 */
import type { ZoneSection } from '~/composables/useZone'
defineProps<{ sections: ZoneSection[]; active: string }>()
</script>

<template>
  <div class="zone-bar">
    <nav class="tabs" aria-label="Sections">
      <a
        v-for="s in sections"
        :key="s.id"
        :href="`#${s.id}`"
        class="tab"
        :class="{ 'is-active': s.id === active }"
        :aria-current="s.id === active ? 'location' : undefined"
      >
        <img :src="s.icon" alt="" width="16" height="16" class="tab-icon">
        <span class="tab-name">{{ s.nav }}</span>
      </a>
    </nav>
  </div>
</template>

<style scoped>
.zone-bar {
  position: sticky;
  top: var(--nav-h);
  z-index: 20;
  display: flex;
  align-items: flex-end;
  height: var(--zone-bar-h);
  margin-bottom: var(--s-4);
  background: var(--c-bg);
}
/* the line the tabs sit on */
.zone-bar::after { content: ''; position: absolute; left: 0; right: 0; bottom: 0; border-bottom: var(--b-line); }

.tabs { position: relative; z-index: 1; display: flex; align-items: flex-end; width: 100%; min-width: 0; }
.tab {
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--s-2);
  flex: 0 1 12rem;
  min-width: 0;
  height: 2.5rem;
  padding: 0 var(--s-3);
  border: var(--b-width) solid transparent;
  border-bottom: 0;
  color: var(--c-muted);
  text-decoration: none;
  transition: color var(--d-fast) var(--ease), background var(--d-fast) var(--ease);
}
/* divider between inactive tabs, like a browser */
.tab:not(.is-active) + .tab:not(.is-active)::before {
  content: '';
  position: absolute;
  left: 0;
  top: 25%;
  height: 50%;
  border-left: var(--b-line);
}
.tab:hover { color: var(--c-text); background: color-mix(in srgb, var(--c-card) 50%, transparent); }
.tab-icon { flex: none; image-rendering: pixelated; opacity: 0.5; filter: grayscale(1); }
.tab-name { overflow: hidden; font-family: var(--f-display); font-size: var(--t-lg); line-height: 1; white-space: nowrap; text-overflow: ellipsis; }

.tab.is-active {
  background: var(--c-card);
  border-color: var(--c-line);
  border-top: 2px solid var(--c-accent);
  color: var(--c-text);
}
/* cover the baseline under the active tab so it joins the page */
.tab.is-active::after { content: ''; position: absolute; left: 0; right: 0; bottom: -1px; height: 1px; background: var(--c-card); }
.tab.is-active .tab-icon { opacity: 1; filter: none; }

/* narrow screens: icons only for inactive tabs */
@media (max-width: 44rem) {
  .tab:not(.is-active) { flex: none; }
  .tab:not(.is-active) .tab-name { display: none; }
  .tab.is-active { flex: 1 1 auto; }
}
</style>
