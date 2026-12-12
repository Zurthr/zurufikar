<script setup lang="ts">
import type { ZoneSection } from '~/composables/useZone'
defineProps<{ section: ZoneSection }>()
</script>

<template>
  <div class="zone-bar" aria-hidden="true">
    <Transition name="bar" mode="out-in">
      <div :key="section.id" class="bar-inner">
        <div class="bar-left">
          <p class="bar-title">{{ section.title }}</p>
          <p class="bar-sub pixel">{{ section.subtitle }}<span class="accent">.</span></p>
        </div>
        <div class="bar-right">
          <p class="bar-desc">{{ section.description }}</p>
          <p class="bar-small">{{ section.sub }}</p>
        </div>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.zone-bar {
  position: sticky;
  top: var(--nav-h);
  z-index: 20;
  height: var(--zone-bar-h);
  margin-bottom: var(--s-4);
  border-bottom: var(--b-line);
  background: linear-gradient(to bottom, var(--c-bg) 55%, color-mix(in srgb, var(--c-bg) 70%, transparent));
  backdrop-filter: blur(8px);
  overflow: hidden;
}
.bar-inner { display: flex; align-items: flex-end; justify-content: space-between; gap: var(--s-4); height: 100%; padding: var(--s-3) var(--s-2); }
.bar-title { font-size: var(--t-sm); color: var(--c-muted); }
.bar-sub { font-size: var(--t-2xl); line-height: 1; letter-spacing: 0.02em; }
.bar-right { display: none; text-align: right; }
.bar-desc { font-weight: 500; }
.bar-small { font-size: var(--t-sm); color: var(--c-muted); }
@media (min-width: 44rem) { .bar-right { display: block; } }

.bar-enter-active, .bar-leave-active { transition: opacity var(--d-base) var(--ease), transform var(--d-base) var(--ease); }
.bar-enter-from { opacity: 0; transform: translateY(40%); }
.bar-leave-to { opacity: 0; transform: translateY(-40%); }
</style>
