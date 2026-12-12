<script setup lang="ts">
// Drawing title block, as on the corner of an engineering sheet.
const { data } = useSite()
const year = new Date().getFullYear()
const route = useRoute()
const sheet = computed(() => (route.path === '/' ? 'INDEX' : route.path.split('/')[1]?.toUpperCase() ?? ''))
</script>

<template>
  <footer class="foot">
    <div class="wrap">
      <div class="block">
        <div class="cell cell-title">
          <span class="label">Project · build manual</span>
          <Wordmark class="big" />
        </div>
        <div class="cell">
          <span class="label">Drawn by</span>
          <span>{{ data?.profile.name ?? 'Zur' }}</span>
        </div>
        <div class="cell">
          <span class="label">Location</span>
          <span>{{ data?.profile.location ?? 'Jakarta, Indonesia' }}</span>
        </div>
        <div class="cell">
          <span class="label">Sheet</span>
          <span>{{ sheet }}</span>
        </div>
        <div class="cell">
          <span class="label">Rev</span>
          <span>{{ year }}.1</span>
        </div>
        <div class="cell cell-links">
          <span class="label">Elsewhere</span>
          <span class="links">
            <a v-for="l in data?.profile.links ?? []" :key="l.url" :href="l.url" target="_blank" rel="noopener">{{ l.label }}</a>
            <a href="/rss.xml">RSS</a>
          </span>
        </div>
      </div>
      <p class="label fine">© {{ year }} Zur. Built with Nuxt and Supabase.</p>
    </div>
  </footer>
</template>

<style scoped>
.foot { padding-block: var(--s-7) var(--s-5); border-top: var(--b-line); background: var(--c-bg-deep); }
.block {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  border: var(--b-line);
}
.cell {
  display: flex;
  flex-direction: column;
  gap: var(--s-1);
  padding: var(--s-3);
  border-right: var(--b-line);
  border-bottom: var(--b-line);
  font-size: var(--t-sm);
  min-width: 0;
}
.cell-title, .cell-links { grid-column: 1 / -1; }
.big { font-size: var(--t-2xl); color: var(--c-text); margin-top: var(--s-2); }
.links { display: flex; flex-wrap: wrap; gap: var(--s-3); }
.fine { margin-top: var(--s-3); }
@media (min-width: 52rem) {
  .block { grid-template-columns: 2fr repeat(4, 1fr); }
  .cell-title { grid-column: 1; grid-row: 1 / span 2; justify-content: flex-end; }
  .cell-links { grid-column: 2 / -1; }
}
</style>
