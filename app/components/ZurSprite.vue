<script setup lang="ts">
/*
 * Zur as a pixel sprite: his head and a floating paw. The parent sets the mood and, while talking, the
 * mouth shape; the sprite adds its own blinks, ear twitches and a head bob.
 *   idle  — eyes shut, tongue out (content)
 *   alert — eyes wide, "!" ticks (a new message is coming)
 *   talk  — eyes open, mouth follows `mouth`
 */
import { zurSprite as Z } from '~/utils/zurSprite'

const props = withDefaults(defineProps<{
  mood?: 'idle' | 'alert' | 'talk'
  mouth?: 'closed' | 'mid' | 'open'
}>(), { mood: 'idle', mouth: 'closed' })

const blink = ref(false)
const twitch = ref(false)
let tBlink: ReturnType<typeof setTimeout> | undefined
let tTwitch: ReturnType<typeof setTimeout> | undefined

function loopBlink() {
  tBlink = setTimeout(() => {
    blink.value = true
    setTimeout(() => { blink.value = false; loopBlink() }, 130)
  }, 2200 + Math.random() * 2600)
}
function loopTwitch() {
  tTwitch = setTimeout(() => {
    twitch.value = true
    setTimeout(() => { twitch.value = false; loopTwitch() }, 160)
  }, 3500 + Math.random() * 5000)
}
onMounted(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  loopBlink()
  loopTwitch()
})
onBeforeUnmount(() => { clearTimeout(tBlink); clearTimeout(tTwitch) })

const eyes = computed(() => {
  if (props.mood === 'idle') return Z.eyes.closed
  if (blink.value) return Z.eyes.closed
  return props.mood === 'alert' ? Z.eyes.wide : Z.eyes.open
})
const mouth = computed(() => {
  if (props.mood === 'idle') return Z.mouth.tongue
  if (props.mood === 'alert') return Z.mouth.closed
  return Z.mouth[props.mouth]
})
// head rises a pixel whenever the mouth opens; alert pops it up too
const armLift = computed(() => (props.mood === 'alert' ? -2 : props.mood === 'talk' && props.mouth !== 'closed' ? -1 : 0))
const lift = computed(() => (props.mood === 'alert' || (props.mood === 'talk' && props.mouth === 'open') ? -1 : 0))
</script>

<template>
  <svg class="zur-sprite" :viewBox="`0 0 ${Z.w} ${Z.h}`" shape-rendering="crispEdges" aria-hidden="true">
    <g :transform="`translate(0 ${lift})`">
      <g :transform="`translate(0 ${twitch ? -1 : 0})`"><path v-for="([c, d], k) in Z.ears" :key="'e' + k" :fill="c" :d="d" /></g>
      <path v-for="([c, d], k) in Z.head" :key="'h' + k" :fill="c" :d="d" />
      <path v-for="([c, d], k) in eyes" :key="'y' + k" :fill="c" :d="d" />
      <path v-for="([c, d], k) in mouth" :key="'m' + k" :fill="c" :d="d" />
    </g>
    <!-- floating paw points at the bubble: hovers, bobs with his words, shoots up on alert -->
    <g :transform="`translate(0 ${armLift})`"><g class="hand"><path v-for="([c, d], k) in Z.hand" :key="'p' + k" :fill="c" :d="d" /></g></g>
    <g v-if="mood === 'alert'" class="ticks"><path v-for="([c, d], k) in Z.alert" :key="'a' + k" :fill="c" :d="d" /></g>
  </svg>
</template>

<style scoped>
.zur-sprite { display: block; width: 100%; height: auto; image-rendering: pixelated; }
.ticks { animation: tick 0.5s steps(2) infinite; }
.hand { animation: hover 1.4s steps(1) infinite; }
@keyframes hover { 50% { transform: translateY(1px); } }
@keyframes tick { 50% { opacity: 0.35; } }
@media (prefers-reduced-motion: reduce) { .ticks, .hand { animation: none; } }
</style>
