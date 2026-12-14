<script setup lang="ts">
import type { Experience } from '~~/shared/types'
defineProps<{ item: Experience; current?: boolean }>()
</script>

<template>
  <li :id="`exp-${item.id}`" v-reveal class="entry">
    <div class="entry-when">
      <span class="label">{{ fmtMonth(item.start) }} → {{ fmtMonth(item.end) }}</span>
      <span class="label entry-span">{{ spanMonths(item.start, item.end) }}</span>
    </div>
    <span class="entry-dot" :class="{ 'is-current': current }" aria-hidden="true" />
    <div class="entry-body">
      <h3 class="entry-role">{{ item.role }} <span v-if="item.tag" class="tag-chip" :style="{ '--tag': item.tag.color }">{{ item.tag.name }}</span></h3>
      <p class="entry-org">
        {{ item.organisation }}<template v-if="item.location"> · {{ item.location }}</template>
        <UiTag v-if="item.mode">{{ item.mode }}</UiTag>
      </p>
      <ul v-if="item.bullets.length" class="entry-bullets">
        <li v-for="(b, i) in item.bullets" :key="i">{{ b }}</li>
      </ul>
    </div>
  </li>
</template>

<style scoped>
.entry {
  position: relative;
  display: grid;
  grid-template-columns: var(--s-3) 1fr;
  gap: var(--s-2) var(--s-3);
  padding-bottom: var(--s-5);
}
.entry-when { grid-column: 2; display: flex; gap: var(--s-3); flex-wrap: wrap; }
.entry-role { display: flex; flex-wrap: wrap; align-items: center; gap: var(--s-2); }
.entry-span { color: var(--c-line); }
.entry-dot {
  grid-column: 1;
  grid-row: 1 / span 2;
  position: relative;
  justify-self: center;
  width: var(--s-2);
  height: var(--s-2);
  margin-top: 0.4em;
  border: var(--b-width) solid var(--c-muted);
  background: var(--c-bg);
}
.entry-dot.is-current { background: var(--c-accent); border-color: var(--c-accent); }
.entry::before {
  content: '';
  position: absolute;
  left: calc(var(--s-3) / 2);
  top: 1.2em;
  bottom: 0;
  border-left: var(--b-dash);
}
.entry:last-child::before { display: none; }
.entry-body { grid-column: 2; }
.entry-body h3 { font-size: var(--t-lg); }
.entry-org { display: flex; flex-wrap: wrap; align-items: center; gap: var(--s-2); color: var(--c-muted); }
.entry-bullets { margin-top: var(--s-2); padding-left: var(--s-3); color: var(--c-text); font-size: var(--t-sm); }
.entry-bullets li + li { margin-top: var(--s-1); }
.entry-bullets li::marker { color: var(--c-accent); content: '– '; }

@media (min-width: 52rem) {
  .entry { grid-template-columns: 13rem var(--s-3) 1fr; }
  .entry-when { grid-column: 1; flex-direction: column; gap: 0; text-align: right; }
  .entry-dot { grid-column: 2; grid-row: 1; }
  .entry-body { grid-column: 3; grid-row: 1; }
  .entry::before { left: calc(13rem + var(--s-3) + var(--s-3) / 2); }
}
</style>
