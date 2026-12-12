<script setup lang="ts">
/*
 * Sticky title bar styled as a row of file tabs. The active section's tab is
 * raised and joined to the content below; its note sits on the right.
 */
import type { ZoneSection } from '~/composables/useZone'
const props = defineProps<{ sections: ZoneSection[]; active: string }>()
const current = computed(() => props.sections.find((s) => s.id === props.active)!)
</script>

<template>
  <div class="zone-bar">
    <nav class="tabs" aria-label="Sections">
      <a
        v-for="(s, i) in sections"
        :key="s.id"
        :href="`#${s.id}`"
        class="tab"
        :class="{ 'is-active': s.id === active }"
        :aria-current="s.id === active ? 'location' : undefined"
      >
        <span class="tab-no label">{{ pad2(i + 1) }}</span>
        <span v-if="s.id === active" class="tab-open">
          <span class="tab-title">{{ s.title }}</span>
          <span class="tab-sub display">{{ s.subtitle }}<span class="accent">.</span></span>
        </span>
        <span v-else class="tab-name">{{ s.nav }}</span>
      </a>
    </nav>
    <Transition name="note" mode="out-in">
      <div :key="current.id" class="note" aria-hidden="true">
        <p class="note-desc">{{ current.description }}</p>
        <p class="note-small">{{ current.sub }}</p>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.zone-bar {
  position: sticky;
  top: var(--nav-h);
  z-index: 20;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--s-4);
  height: var(--zone-bar-h);
  margin-bottom: var(--s-4);
  background: color-mix(in srgb, var(--c-bg) 94%, transparent);
  backdrop-filter: blur(10px);
}
/* the baseline the tabs sit on */
.zone-bar::after { content: ''; position: absolute; left: 0; right: 0; bottom: 0; border-bottom: var(--b-line); z-index: 0; }

.tabs { position: relative; z-index: 1; display: flex; align-items: flex-end; gap: var(--s-1); min-width: 0; }
.tab {
  display: flex;
  align-items: flex-end;
  gap: var(--s-2);
  height: 2.5rem;
  padding: 0 var(--s-3) var(--s-2);
  border: var(--b-line);
  border-bottom: 0;
  background: color-mix(in srgb, var(--c-bg-deep) 80%, transparent);
  color: var(--c-muted);
  text-decoration: none;
  white-space: nowrap;
  transition: color var(--d-fast) var(--ease), background var(--d-fast) var(--ease), height var(--d-base) var(--ease);
}
.tab:hover { color: var(--c-text); background: var(--c-card); }
.tab-name { font-family: var(--f-mono); font-size: var(--t-xs); }
.tab.is-active {
  position: relative;
  height: calc(var(--zone-bar-h) - var(--s-3));
  padding-top: var(--s-2);
  background: var(--c-card);
  color: var(--c-text);
  border-top: 2px solid var(--c-accent);
}
/* cover the baseline under the active tab so it reads as joined to the page */
.tab.is-active::after { content: ''; position: absolute; left: 0; right: 0; bottom: -1px; height: 1px; background: var(--c-card); }
.tab.is-active .tab-no { color: var(--c-accent); align-self: flex-start; }
.tab-open { display: flex; flex-direction: column; }
.tab-title { font-size: var(--t-xs); color: var(--c-muted); }
.tab-sub { font-size: var(--t-2xl); line-height: 0.9; }

/* narrow: only the active tab */
.tab:not(.is-active) { display: none; }
@media (min-width: 72rem) { .tab:not(.is-active) { display: flex; } }

.note { position: relative; z-index: 1; display: none; padding-bottom: var(--s-2); text-align: right; }
@media (min-width: 44rem) { .note { display: block; } }
.note-desc { font-weight: 500; font-size: var(--t-sm); }
.note-small { font-size: var(--t-xs); color: var(--c-muted); }

.note-enter-active, .note-leave-active { transition: opacity var(--d-base) var(--ease), transform var(--d-base) var(--ease); }
.note-enter-from { opacity: 0; transform: translateY(30%); }
.note-leave-to { opacity: 0; transform: translateY(-30%); }
</style>
