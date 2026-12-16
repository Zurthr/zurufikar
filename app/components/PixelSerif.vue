<script setup lang="ts">
/*
 * Text drawn as pixel art in a serif face: the words are rendered small on a
 * canvas with every pixel snapped fully on or off, then scaled up with hard
 * edges. The real text sits in the parent's visually-hidden copy.
 */
const props = withDefaults(defineProps<{ text: string; px?: number; scale?: number; font?: string }>(), {
  px: 21, // size of the drawn font, in art pixels
  scale: 2, // screen pixels per art pixel
  font: "bold 21px Georgia, 'Times New Roman', serif",
})
const el = ref<HTMLCanvasElement | null>(null)
const w = ref(0)
const h = ref(0)
const below = ref(0) // art pixels under the baseline

async function draw() {
  const c = el.value
  if (!c) return
  const ctx = c.getContext('2d')!
  const f = props.font.replace(/\d+px/, `${props.px}px`)
  ctx.font = f
  const m = ctx.measureText(props.text)
  const asc = Math.ceil(m.actualBoundingBoxAscent)
  const desc = Math.ceil(m.actualBoundingBoxDescent)
  c.width = Math.max(1, Math.ceil(m.width) + 2)
  c.height = Math.max(1, asc + desc + 2)
  ctx.font = f
  ctx.fillStyle = getComputedStyle(c).color // the text colour of where it sits
  ctx.textBaseline = 'alphabetic'
  ctx.fillText(props.text, 1, asc + 1)
  // snap: each pixel is either fully lit or empty
  const img = ctx.getImageData(0, 0, c.width, c.height)
  const d = img.data
  for (let i = 3; i < d.length; i += 4) d[i] = d[i]! >= 110 ? 255 : 0
  ctx.putImageData(img, 0, 0)
  w.value = c.width
  h.value = c.height
  below.value = desc + 1
}
onMounted(() => { requestAnimationFrame(() => draw()); document.fonts.ready.then(() => draw()) }) // again once the font has arrived
watch(() => [props.text, props.px], draw)
</script>

<template>
  <canvas ref="el" class="pixel-serif" aria-hidden="true" :style="{ width: `${w * scale}px`, height: `${h * scale}px`, verticalAlign: `${-below * scale}px` }" />
</template>

<style scoped>
.pixel-serif { display: inline-block; image-rendering: pixelated; } /* sits on the line's baseline */
</style>
