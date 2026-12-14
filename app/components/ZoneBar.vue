<script setup lang="ts">
/*
 * Sticky section bar styled as a browser tab strip. Every tab is the same
 * height; the active one pokes up with a short line under its name and
 * joins the page below. Tabs are links.
 */
import type { ZoneSection } from '~/composables/useZone'
const props = defineProps<{ sections: ZoneSection[]; active: string }>()

/*
 * Section progress, shown as a little run track over the active tab: how far the
 * active section has scrolled past the middle of the screen (0 at its top, 1 at its end).
 */
const root = ref<HTMLElement>()
const tabEls = ref<HTMLElement[]>([])
const progress = ref(0)
const slot = ref({ left: 0, width: 0 })
const nextId = computed(() => {
  const k = props.sections.findIndex((s) => s.id === props.active)
  return props.sections[k + 1]?.id
})

let raf = 0
function measure() {
  raf = 0
  const sec = document.getElementById(props.active)
  if (!sec) return
  // the same line useZone uses to pick the active section (the middle of the screen):
  // 0 when the section's top crosses it, 1 when its bottom does, so the chase ends
  // as the next tab takes over. The last section completes at the bottom of the page.
  const mid = innerHeight / 2
  const r = sec.getBoundingClientRect()
  const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 2
  progress.value = atEnd ? 1 : Math.min(1, Math.max(0, (mid - r.top) / Math.max(1, r.height)))
  const k = props.sections.findIndex((s) => s.id === props.active)
  const tab = tabEls.value[k]
  if (tab) slot.value = { left: tab.offsetLeft, width: tab.offsetWidth }
}
const onScroll = () => { if (!raf) raf = requestAnimationFrame(measure) }
watch(() => props.active, () => nextTick(measure))
onMounted(() => {
  addEventListener('scroll', onScroll, { passive: true })
  addEventListener('resize', onScroll)
  measure()
})
onBeforeUnmount(() => {
  removeEventListener('scroll', onScroll)
  removeEventListener('resize', onScroll)
  cancelAnimationFrame(raf)
})
</script>

<template>
  <div ref="root" class="zone-bar">
    <nav class="tabs" aria-label="Sections">
      <a
        v-for="s in sections"
        :key="s.id"
        ref="tabEls"
        :href="`#${s.id}`"
        class="tab"
        :class="{ 'is-active': s.id === active }"
        :aria-current="s.id === active ? 'location' : undefined"
      >
        <span class="tab-row">
          <img :src="s.icon" alt="" width="16" height="16" class="tab-icon">
          <span class="tab-name">{{ s.nav }}</span>
        </span>
        <span v-if="s.id === active" class="tab-desc">{{ s.desc }}</span>
      </a>
      <!-- over the active tab, under its orange edge: the runner chases the star through the section -->
      <RunTrack
        v-if="slot.width"
        class="tab-track"
        :style="{ left: `${slot.left}px`, width: `${slot.width}px` }"
        :progress="progress"
        :round="active"
        :next-href="nextId ? `#${nextId}` : undefined"
      />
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
  /* follows the zone's background as it fades in (--zone-t: 0..1) */
  background: color-mix(in srgb, var(--c-zone) calc(var(--zone-t, 0) * 100%), var(--c-bg));
}
/* the line the tabs sit on */
.zone-bar::after { content: ''; position: absolute; left: 0; right: 0; bottom: 0; border-bottom: var(--b-line); }

.tabs { position: relative; z-index: 1; display: flex; align-items: flex-end; width: 100%; min-width: 0; }
.tab {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: var(--s-1);
  flex: 0 1 12rem;
  min-width: 0;
  height: 2.5rem;
  padding: 0 var(--s-3);
  border: var(--b-width) solid transparent;
  border-bottom: 0;
  color: var(--c-muted);
  text-decoration: none;
  transition: color var(--d-fast) var(--ease), background var(--d-fast) var(--ease), height var(--d-base) var(--ease);
}
.tab-row { display: flex; align-items: center; gap: var(--s-2); min-width: 0; }
.tab-desc { font-size: var(--t-xs); color: var(--c-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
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
  justify-content: flex-end;
  padding-bottom: var(--s-2);
  height: calc(var(--zone-bar-h) - var(--s-2));
  background: var(--c-card);
  border-color: var(--c-line);
  border-top: 2px solid var(--c-accent);
  color: var(--c-text);
}
/* cover the baseline under the active tab so it joins the page */
.tab.is-active::after { content: ''; position: absolute; left: 0; right: 0; bottom: -1px; height: 1px; background: var(--c-card); }
.tab.is-active .tab-icon { opacity: 1; filter: none; }

/* the run track sits along the top of the active tab */
.tab-track { position: absolute; top: calc(var(--s-2) + 4px); z-index: 2; padding-inline: var(--s-3); transition: left var(--d-base) var(--ease), width var(--d-base) var(--ease); }

/* narrow screens: icons only for inactive tabs */
@media (max-width: 44rem) {
  .tab:not(.is-active) { flex: none; }
  .tab:not(.is-active) .tab-name { display: none; }
  .tab.is-active { flex: 1 1 auto; }
  .tab:not(.is-active) { justify-content: flex-end; padding-bottom: var(--s-2); }
}
</style>
