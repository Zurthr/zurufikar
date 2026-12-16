<script setup lang="ts">
/**
 * What I do, as huge type running edge to edge of the screen. The lead roles
 * are solid in the accent; the rest are outlined. Several rows alternate
 * direction.
 */
const props = withDefaults(defineProps<{
  roles: { name: string; lead?: boolean }[]
  rows?: number
  /** font size of the words */
  size?: string
  speed?: number // seconds per loop
}>(), { rows: 1, size: 'clamp(3rem, 9vw, 8rem)', speed: 40 })

/** each row starts at a different role, so stacked rows don't line up */
const rowRoles = computed(() => Array.from({ length: props.rows }, (_, r) => {
  const k = (r * 3) % props.roles.length
  return [...props.roles.slice(k), ...props.roles.slice(0, k)]
}))

/**
 * The glint: 16 rows of 4 blocks, each block 4 wide by 1 tall.
 * Left to right is shape and opacity, a trail behind the leading block:
 * faded outline, outline, faded solid, solid (leading).
 * Top to bottom is color, pale tints: blue, light gray, yellow, orange.
 * The rows come in pairs, and the pairs are grouped into stair steps of 3, 2, 2
 * and 1 pairs, top to bottom. Each step up shifts half a block right, so it
 * leans forward like a pixel stair.
 */
const GLINT_ROWS = 16
const GLINT_BW = 4 // block width, in block heights
const GLINT_STEP = 0.5 // how far each stair step shifts, in blocks
const GLINT_RUNS = [3, 2, 2, 1] // pairs of rows per stair step, top to bottom; sums to GLINT_ROWS / 2
/** stair step of each row, 0 at the top */
const glintStepOf = GLINT_RUNS.flatMap((n, g) => Array<number>(n * 2).fill(g))
const glintMaxOff = GLINT_RUNS.length - 1
const GLINT_TRAIL = [ // left to right; the last one leads
  { fill: false, opacity: 0.35 },
  { fill: false, opacity: 0.8 },
  { fill: true, opacity: 0.45 },
  { fill: true, opacity: 0.95 },
]
const GLINT_TINTS = [[0xcf, 0xe0, 0xff], [0xe8, 0xec, 0xf0], [0xff, 0xf1, 0xbf], [0xff, 0xd4, 0xbe]] // top to bottom
const GLINT_STROKE = 0.25 // of a block height
function glintTint(r: number) {
  const t = (r / (GLINT_ROWS - 1)) * (GLINT_TINTS.length - 1)
  const i = Math.min(Math.floor(t), GLINT_TINTS.length - 2)
  const f = t - i
  const [c0, c1] = [GLINT_TINTS[i]!, GLINT_TINTS[i + 1]!]
  return `rgb(${c0.map((v, k) => Math.round(v + (c1[k]! - v) * f)).join(' ')})`
}
const glintW = (GLINT_TRAIL.length + glintMaxOff * GLINT_STEP) * GLINT_BW
const glintBlocks = Array.from({ length: GLINT_ROWS }, (_, r) => {
  const off = glintMaxOff - glintStepOf[r]!
  const color = glintTint(r)
  return GLINT_TRAIL.map((b, i) => ({ ...b, color, x: (off * GLINT_STEP + i) * GLINT_BW, y: r }))
}).flat()
</script>

<template>
  <div class="roles" :style="{ '--size': size, '--speed': `${speed}s` }" role="list" aria-label="What I do">
    <!-- screen readers get the list once -->
    <span v-for="r in roles" :key="r.name" role="listitem" class="visually-hidden">{{ r.name }}</span>
    <div v-for="(list, r) in rowRoles" :key="r" class="row" :class="{ rev: r % 2 === 1 }" aria-hidden="true">
      <div class="track">
        <template v-for="half in 2" :key="half">
          <span v-for="role in list" :key="`${half}-${role.name}`" class="word" :class="{ lead: role.lead }">
            {{ role.name }}<i class="sep" />
          </span>
        </template>
      </div>
    </div>
    <svg class="glint" :viewBox="`0 0 ${glintW} ${GLINT_ROWS}`" :style="{ aspectRatio: `${glintW} / ${GLINT_ROWS}` }" shape-rendering="crispEdges" aria-hidden="true">
      <template v-for="(b, i) in glintBlocks" :key="i">
        <rect v-if="b.fill" :x="b.x" :y="b.y" :width="GLINT_BW" height="1" :fill="b.color" :opacity="b.opacity" />
        <rect
          v-else
          :x="b.x + GLINT_STROKE / 2" :y="b.y + GLINT_STROKE / 2"
          :width="GLINT_BW - GLINT_STROKE" :height="1 - GLINT_STROKE"
          fill="none" :stroke="b.color" :stroke-width="GLINT_STROKE" :opacity="b.opacity"
        />
      </template>
    </svg>
  </div>
</template>

<style scoped>
.roles { position: relative; isolation: isolate; width: 100%; overflow: hidden; container-type: inline-size; } /* placed full width, edge to edge */
.row { position: relative; z-index: 1; overflow: hidden; } /* words sit above the glint */
.track { display: flex; width: max-content; animation: roll var(--speed) linear infinite; }
.rev .track { animation-direction: reverse; }
.roles:hover .track { animation-play-state: paused; }
@keyframes roll { to { transform: translateX(-50%); } }

.word {
  display: inline-flex;
  align-items: center;
  font-family: var(--f-display);
  font-size: var(--size);
  line-height: 0.95;
  text-transform: uppercase;
  white-space: nowrap;
  color: transparent;
  -webkit-text-stroke: 1.5px var(--c-muted);
}
.word.lead { color: var(--c-accent); -webkit-text-stroke: 0; }
/* a pixel four-point star between words */
.sep {
  width: 0.32em;
  height: 0.32em;
  margin-inline: 0.35em;
  background: var(--c-accent);
  clip-path: polygon(40% 0, 60% 0, 60% 40%, 100% 40%, 100% 60%, 60% 60%, 60% 100%, 40% 100%, 40% 60%, 0 60%, 0 40%, 40% 40%);
}
/* a tilted pixel glint that hops left to right in choppy steps, then rests */
.glint {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 0; /* behind the words, above the strip's background */
  height: 100%; /* 16 blocks tall, so each block is 1/16 of the strip */
  opacity: 0.7;
  pointer-events: none;
  transform: translateX(-100%);
  animation: glint 4.5s infinite;
}
@keyframes glint {
  0% { transform: translateX(-100%); animation-timing-function: steps(28, jump-end); }
  40%, 100% { transform: translateX(100cqw); }
}
@media (prefers-reduced-motion: reduce) { .track { animation: none; } .glint { display: none; } }
</style>
