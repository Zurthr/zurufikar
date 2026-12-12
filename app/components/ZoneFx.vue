<script setup lang="ts">
/*
 * Background machinery for the content zone: a pinned pair of pixel gears
 * peeking in from the right edge, turning in steps as you scroll.
 * Decoration only: hidden from assistive tech, frozen under reduced motion.
 */
defineProps<{ opacity: number }>()
const big = pixelGear(16, 26)
const mid = pixelGear(10, 17)
const { deg } = useGearTurn(big.teeth)
// mid meshes with big: opposite direction, ratio by teeth, half-tooth phase
const midDeg = computed(() => -deg.value * (big.teeth / mid.teeth) + 180 / mid.teeth)
</script>

<template>
  <div class="fx" :style="{ opacity }" aria-hidden="true">
    <div class="fx-pin">
      <svg class="g g-big" :viewBox="`0 0 ${big.size} ${big.size}`" shape-rendering="crispEdges" :style="{ transform: `rotate(${deg}deg)` }">
        <path :d="big.path" /><rect :x="big.size / 2 - 1" :y="big.size / 2 - 1" width="2" height="2" class="hub" />
      </svg>
      <svg class="g g-mid" :viewBox="`0 0 ${mid.size} ${mid.size}`" shape-rendering="crispEdges" :style="{ transform: `rotate(${midDeg}deg)` }">
        <path :d="mid.path" /><rect :x="mid.size / 2 - 1" :y="mid.size / 2 - 1" width="2" height="2" class="hub" />
      </svg>
    </div>
  </div>
</template>

<style scoped>
/* clip, not hidden: hidden would make this the scroll container and break sticky */
.fx { position: absolute; inset: 0; z-index: -1; pointer-events: none; overflow: clip; transition: opacity var(--d-fast) linear; }
.fx-pin { position: sticky; top: 0; height: 100vh; opacity: 0.6; }
.g { position: absolute; transform-origin: center; }
.g path { fill: var(--c-line); }
.hub { fill: var(--c-accent); }
/* 8px cells. big's centre sits on the viewport's right edge; mid's centre is (24, 32) cells away = 40, the sum of their pitch radii, so the teeth mesh */
.g-big { --c: 8px; width: calc(52 * var(--c)); right: calc(-26 * var(--c)); bottom: calc(-6 * var(--c)); }
.g-mid { --c: 8px; width: calc(34 * var(--c)); right: calc(-26 * var(--c) + 26 * var(--c) + 24 * var(--c) - 17 * var(--c)); bottom: calc(-6 * var(--c) + 26 * var(--c) + 32 * var(--c) - 17 * var(--c)); opacity: 0.85; }
@media (max-width: 60rem) { .fx { display: none; } }
</style>
