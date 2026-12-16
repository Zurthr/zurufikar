<script setup lang="ts">
/*
 * Pixel icon for a Highlights rarity, drawn from character grids.
 *   legendary: a gold star with a white shine
 *   radiant:   a flame in fire colours
 *   mythic:    two sparkles, big and small: white cores, gold glow, blue tips
 */
import type { Rarity } from '~~/shared/types'
const props = withDefaults(defineProps<{ rarity: Rarity; size?: number }>(), { size: 18 })

const ART: Record<Rarity, { grid: string[]; fill: Record<string, string>; tile?: string }> = {
  legendary: {
    grid: [
      '....o....',
      '....o....',
      '...owo...',
      'oowwooooo',
      '.owoooood',
      '..ooooo..',
      '..oodoo..',
      '.ood.doo.',
      '.od...do.',
    ],
    fill: { o: '#e3be5f', w: '#ffffff', d: '#a8862f' },
  },
  radiant: {
    grid: [
      '....r....',
      '...rr....',
      '...rro...',
      '..rroor..',
      '.rrooorr.',
      '.rooyyor.',
      'rrooyyoor',
      'rooyywyor',
      '.rooyyor.',
      '..rrrrr..',
    ],
    fill: { r: '#e2402a', o: '#ff8a1f', y: '#ffd23f', w: '#fff6c8' },
  },
  mythic: {
    // hand-shaded: white cores, a gold glow round them, arms cooling to blue at the tips
    grid: [
      '.........b..',
      '.........g..',
      '.......bgwgb',
      '....d....g..',
      '....b....b..',
      '....g.......',
      '...gwg......',
      'dbgwwwgbd...',
      '...gwg......',
      '....g.......',
      '....b.......',
      '....d.......',
    ],
    fill: { w: '#ffffff', g: '#ffe08a', b: '#9fd8ff', d: '#4f9ef0' },
  },
}

const art = computed(() => ART[props.rarity])
const w = computed(() => Math.max(...art.value.grid.map((r) => r.length)))
const h = computed(() => art.value.grid.length)
const pad = computed(() => (art.value.tile ? 1 : 0))
const cells = computed(() =>
  art.value.grid.flatMap((row, y) =>
    [...row].flatMap((c, x) => (art.value.fill[c] ? [{ x: x + pad.value, y: y + pad.value, f: art.value.fill[c]! }] : [])),
  ),
)
</script>

<template>
  <svg
    class="rarity-icon"
    :width="size"
    :height="size"
    :viewBox="`0 0 ${w + pad * 2} ${h + pad * 2}`"
    shape-rendering="crispEdges"
    aria-hidden="true"
  >
    <rect v-if="art.tile" :width="w + pad * 2" :height="h + pad * 2" :fill="art.tile" />
    <rect v-for="(c, i) in cells" :key="i" :x="c.x" :y="c.y" width="1" height="1" :fill="c.f" />
  </svg>
</template>

<style scoped>
.rarity-icon { display: block; flex: none; image-rendering: pixelated; }
</style>
