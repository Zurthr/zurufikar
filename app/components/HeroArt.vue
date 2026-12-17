<script setup lang="ts">
import type { Highlight } from '~/utils/highlights'

/**
 * The hero art: an open window holding a photo of me, with a detection box on
 * my head, and three cards tilted around it: projects as
 * cartridges, experiences as tickets (the first three highlights).
 */
const props = withDefaults(defineProps<{
  items: Highlight[]
  /** the photo in layers: a background plate, and a cut-out of me on top */
  background?: string
  cutout?: string
  name?: string
}>(), {
  background: '/Assets/Images/Me-bg.jpg',
  cutout: '/Assets/Images/Me-1.webp',
  name: 'Me',
})

/** a highlight with a project page is a cartridge; a role is a ticket */
const cards = computed(() => props.items.slice(0, 3).map((c) => ({ ...c, cart: c.href.startsWith('/work/') })))
const noPhoto = ref(false)
const meEl = ref<HTMLImageElement | null>(null) // the background plate

/*
 * Stray pixels: now and then a single dot breaks off a grey band (or appears near my
 * head), drifts a few pixels in hard steps and fades. Mostly grey; the ones near my
 * head are sometimes orange. At most three at once, only while the photo is on screen.
 */
type Stray = { id: number; x: number; y: number; dx: number; dy: number; orange: boolean }
const strays = ref<Stray[]>([])
let strayId = 0
let strayTimer: ReturnType<typeof setTimeout> | undefined
let seen = false
let io: IntersectionObserver | undefined
function spawn() {
  if (seen && strays.value.length < 3) {
    const r = Math.random()
    let st: Stray
    if (r < 0.35) st = { id: ++strayId, x: 17 + Math.random() * 15, y: 2 + Math.random() * 4, dx: 0, dy: 1, orange: false } // off the top-left band, falling
    else if (r < 0.7) st = { id: ++strayId, x: 62 + Math.random() * 36, y: 2 + Math.random() * 8, dx: Math.random() < 0.5 ? -1 : 0, dy: 1, orange: false } // off the top-right band
    else st = { id: ++strayId, x: 28 + Math.random() * 44, y: 12 + Math.random() * 22, dx: Math.random() < 0.5 ? -1 : 1, dy: -1, orange: Math.random() < 0.4 } // near my head, rising
    strays.value.push(st)
  }
  strayTimer = setTimeout(spawn, 1100 + Math.random() * 1100)
}
const dropStray = (id: number) => { strays.value = strays.value.filter((t) => t.id !== id) }
onMounted(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !shotEl.value) return
  io = new IntersectionObserver(([e]) => { seen = !!e?.isIntersecting })
  io.observe(shotEl.value)
  spawn()
})
onBeforeUnmount(() => { clearTimeout(strayTimer); io?.disconnect() })

/*
 * Dotted bits along the photo's edges, one column per 10px, breathing in a wave:
 * grey ones on the background (behind me): along the bottom, 3 high at the edges and
 * 1 in the middle, and hanging from the top edge; orange ones on me (2 high at my
 * edges, none in my middle), cut to my outline.
 * ME_SPAN: where I touch the photo's bottom edge, as fractions of the photo's width.
 */
const ME_SPAN: [number, number] = [0.205, 0.802]
/* grey dots hanging from the top edge: a short run at the left, a longer one at the
   right that deepens and runs down the right edge */
function topRows(x: number, last: boolean) {
  if (x > 0.17 && x < 0.32) return x > 0.2 && x < 0.27 ? 2 : 1
  if (x > 0.62) return last ? 5 : x > 0.9 ? 3 : x > 0.78 ? 2 : 1
  return 0
}
const shotEl = ref<HTMLElement | null>(null)
const nCols = ref(0)
let ro: ResizeObserver | undefined
onMounted(() => {
  const el = shotEl.value
  if (!el) return
  const fit = () => { nCols.value = Math.floor(el.clientWidth / 10) }
  ro = new ResizeObserver(fit); ro.observe(el); fit()
})
onBeforeUnmount(() => ro?.disconnect())
const bits = computed(() => {
  const n = nCols.value
  if (!n) return []
  // the square photo covers a 1 : 1.08 frame, so its sides are cropped evenly
  const shown = 1 / 1.08, crop = (1 - shown) / 2
  const a = (ME_SPAN[0] - crop) / shown, b = (ME_SPAN[1] - crop) / shown
  return Array.from({ length: n }, (_, c) => {
    const x = (c + 0.5) / n
    const e = Math.abs(x * 2 - 1)
    const grey = Math.round(1 + 2 * Math.max(0, (e - 0.35) / 0.65) ** 1.6)
    const t = x > a && x < b ? Math.abs(((x - a) / (b - a)) * 2 - 1) : -1
    const orange = t < 0 ? 0 : Math.round(2 * t * t)
    return { grey, orange, top: topRows(x, c >= n - 2) }
  })
})
</script>

<template>
  <div class="art">
    <!-- the cards sit behind and around the window -->
    <NuxtLink
      v-for="(c, i) in cards"
      :key="c.key"
      :to="c.href"
      class="card"
      :class="[`c${i + 1}`, c.cart ? 'cart' : 'ticket']"
      :aria-label="`${c.kindLabel}: ${c.title}`"
    >
      <template v-if="!c.cart">
        <span class="t-stub"><b>TKT-{{ String(i + 1).padStart(2, '0') }}</b><i class="t-code" /></span>
        <span class="t-body">{{ c.title }}<small>See more ›</small></span>
      </template>
      <template v-else>
        <span class="c-top"><b>CART-{{ String(i + 1).padStart(2, '0') }}</b><i /></span>
        <span class="c-label" :style="c.cover ? { backgroundImage: `url(${c.cover})` } : undefined">
          <span v-if="!c.cover" class="c-letter">{{ c.title.charAt(0) }}</span>
        </span>
        <span class="c-name">{{ c.title }}</span>
        <span class="c-pins" />
      </template>
    </NuxtLink>

    <figure class="win">
      <figcaption class="bar">
        <span class="tab"><i class="fav" />zuru.jpg<span class="x" aria-hidden="true">×</span></span>
        <span class="lights" aria-hidden="true"><i /><i /><i /></span>
      </figcaption>
      <div ref="shotEl" class="shot">
        <template v-if="!noPhoto">
          <!-- back to front: the background, grey bits and stray pixels behind me, me, then the orange bits on me -->
          <img ref="meEl" class="me" :src="background" alt="" @error="noPhoto = true">
          <span class="bits bits-g" aria-hidden="true">
            <span v-for="(c, k) in bits" :key="k" class="col" :style="{ '--d': `${(k % 6) * 0.15}s` }"><i v-for="r in c.grey" :key="r" /></span>
          </span>
          <span class="bits bits-top" aria-hidden="true">
            <span v-for="(c, k) in bits" :key="k" class="col" :style="{ '--d': `${(k % 6) * 0.15}s` }"><i v-for="r in c.top" :key="r" /></span>
          </span>
          <span class="strays" aria-hidden="true">
            <i
              v-for="t in strays"
              :key="t.id"
              :class="{ orange: t.orange }"
              :style="{ left: `${t.x}%`, top: `${t.y}%`, '--dx': t.dx, '--dy': t.dy }"
              @animationend="dropStray(t.id)"
            />
          </span>
          <img class="me cutout" :src="cutout" :alt="`Photo of ${name}`">
          <span class="bits bits-o" aria-hidden="true" :style="{ '--mask': `url(${cutout})` }">
            <span v-for="(c, k) in bits" :key="k" class="col" :style="{ '--d': `${(k % 6) * 0.15}s` }"><i v-for="r in c.orange" :key="r" /></span>
          </span>
          <!-- a detection box on my head: two corner brackets, closing into a labelled box on hover -->
          <span class="sel" aria-hidden="true">
            <span class="sel-box"><span class="sel-line" /><i /><i /><i /><i /></span>
            <span class="sel-tag"><b>zur</b> 99.3%</span>
          </span>
        </template>
        <span v-else class="placeholder">
          <b>Photo goes here</b>
          <small>public/Assets/Images/Me-bg.jpg + Me-1.webp</small>
        </span>
        <span class="scan" aria-hidden="true" />
      </div>
    </figure>
  </div>
</template>

<style scoped>
.art { position: relative; width: 100%; max-width: 27rem; margin-inline: auto; padding: 2.5rem 3rem 2.75rem; }

/* the window */
.win { position: relative; z-index: 2; margin: 0; background: var(--c-bg-deep); border: 2px solid var(--c-line); box-shadow: 8px 8px 0 #000; }
.bar { display: flex; align-items: flex-end; justify-content: space-between; height: 34px; padding: 0 var(--s-2); background: var(--c-card); border-bottom: 2px solid var(--c-line); }
.tab {
  display: inline-flex; align-items: center; gap: var(--s-2);
  height: 28px; padding: 0 var(--s-3);
  font-family: var(--f-mono); font-size: var(--t-xs); color: var(--c-text);
  background: var(--c-bg-deep); border: 2px solid var(--c-line); border-bottom: 0;
  margin-bottom: -2px;
}
.fav { width: 8px; height: 8px; background: var(--c-accent); }
.x { color: var(--c-muted); }
.lights { display: flex; gap: 5px; align-self: center; }
.lights i { width: 9px; height: 9px; background: var(--c-line); }
.lights i:first-child { background: var(--c-accent); }

.shot { position: relative; aspect-ratio: 1 / 1.08; overflow: hidden; }
.me { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.me { filter: contrast(1.04); } /* the layers come graded: muted background, warm at my feet */
.cutout { z-index: 2; }

/* the dot strips: full-size layers so the cut-out lines up with the photo */
.bits {
  position: absolute; inset: 0; z-index: 1; pointer-events: none;
  display: flex; align-items: flex-end; justify-content: center; padding-bottom: 3px;
}
/* orange only on me: cut to my outline */
.bits-o { z-index: 3; -webkit-mask: var(--mask) center / cover no-repeat; mask: var(--mask) center / cover no-repeat; }
/* grey hanging from the top edge (behind me, like the bottom ones) */
.bits-top { align-items: flex-start; padding: 3px 0 0; }
.bits-top .col { flex-direction: column; }
.bits-top i { background: rgb(214 219 224 / 0.75); }
.bits-top i:nth-child(n + 3) { opacity: 0.65; }
.bits .col { display: flex; flex-direction: column-reverse; gap: 5px; width: 10px; align-items: center; animation: bits-breathe 2.4s steps(1) var(--d) infinite; }
.bits i { display: block; width: 5px; height: 5px; }
.bits-g i { background: rgb(190 196 202 / 0.55); }
.bits-g i:nth-child(2) { opacity: 0.8; }
.bits-g i:nth-child(3) { opacity: 0.6; }
.bits-o i { background: rgb(255 140 66 / 0.6); }
.bits-o i:nth-child(2) { opacity: 0.7; }
/* a slow wave across the columns, one pixel at a time, a little brighter at the top */
@keyframes bits-breathe {
  0%, 100% { transform: translateY(0); filter: none; }
  25% { transform: translateY(-1px); }
  50% { transform: translateY(-2px); filter: brightness(1.25); }
  75% { transform: translateY(-1px); }
}

/* stray pixels, behind me: a dot drifts 2px a step for four steps, then fades */
.strays { position: absolute; inset: 0; z-index: 1; pointer-events: none; }
.strays i { position: absolute; width: 5px; height: 5px; background: rgb(214 219 224 / 0.8); animation: stray 1.6s steps(1) forwards; }
.strays i.orange { background: rgb(255 154 77 / 0.9); }
@keyframes stray {
  0% { transform: none; opacity: 1; }
  20% { transform: translate(calc(var(--dx) * 2px), calc(var(--dy) * 2px)); }
  40% { transform: translate(calc(var(--dx) * 4px), calc(var(--dy) * 4px)); opacity: 0.85; }
  60% { transform: translate(calc(var(--dx) * 6px), calc(var(--dy) * 6px)); opacity: 0.6; }
  80% { transform: translate(calc(var(--dx) * 8px), calc(var(--dy) * 8px)); opacity: 0.3; }
  100% { transform: translate(calc(var(--dx) * 8px), calc(var(--dy) * 8px)); opacity: 0; }
}

/*
 * Detection box around my head. Idle: just the top-left and bottom-right corners.
 * Hovering the window closes it into a thin box with square handles and pops up
 * a "zur 99.3%" tag, in hard steps.
 */
.sel { position: absolute; left: 36%; top: calc(14% + 15px); width: calc(25% + 10px); height: calc(29% - 5px); z-index: 4; pointer-events: none; }
.sel::before, .sel::after { content: ''; position: absolute; width: 14px; height: 14px; border: 0 solid rgb(255 255 255 / 0.85); }
.sel::before { left: 0; top: 0; border-width: 2px 0 0 2px; }
.sel::after { right: 0; bottom: 0; border-width: 0 2px 2px 0; }
/* small bright yellow ticks just outside the brackets */
.sel-box::before, .sel-box::after { content: ''; position: absolute; width: 6px; height: 6px; border: 0 solid #ffd23f; }
.sel-box::before { left: -5px; top: -5px; border-width: 2px 0 0 2px; }
.sel-box::after { right: -5px; bottom: -5px; border-width: 0 2px 2px 0; }
/* the corners breathe: out a pixel at a time and back, the yellow ones a beat behind */
.sel::before, .sel-box::before { animation: sel-out-tl 2.4s steps(1) infinite; }
.sel::after, .sel-box::after { animation: sel-out-br 2.4s steps(1) infinite; }
.sel-box::before, .sel-box::after { animation-delay: -0.3s; }
@keyframes sel-out-tl {
  0%, 100% { transform: none; }
  25%, 75% { transform: translate(-1px, -1px); }
  50% { transform: translate(-2px, -2px); }
}
@keyframes sel-out-br {
  0%, 100% { transform: none; }
  25%, 75% { transform: translate(1px, 1px); }
  50% { transform: translate(2px, 2px); }
}
/* hovered: the box is locked on, so the corners hold still */
.win:hover .sel::before, .win:hover .sel::after, .win:hover .sel-box::before, .win:hover .sel-box::after { animation-play-state: paused; }
.sel-box { position: absolute; inset: 0; }
/* the full outline, hidden until hover */
.sel-line { position: absolute; inset: 0; border: 1px solid rgb(255 255 255 / 0.55); clip-path: inset(0 100% 100% 0); transition: clip-path 0.3s steps(4); }
.sel-box i { position: absolute; width: 5px; height: 5px; background: #fff; opacity: 0; transition: opacity 0.2s steps(2); }
.sel-box i:nth-child(1) { left: -3px; top: -3px; }
.sel-box i:nth-child(2) { right: -3px; top: -3px; }
.sel-box i:nth-child(3) { left: -3px; bottom: -3px; }
.sel-box i:nth-child(4) { right: -3px; bottom: -3px; background: var(--c-accent); }
.sel-tag {
  position: absolute; left: -1px; bottom: calc(100% + 4px);
  padding: 2px 6px; white-space: nowrap;
  font-family: var(--f-mono); font-size: 10px; line-height: 1.4; color: var(--c-on-accent);
  background: var(--c-accent); box-shadow: 2px 2px 0 #000;
  opacity: 0; transform: translateY(4px); transition: opacity 0.2s steps(2), transform 0.2s steps(2);
}
.sel-tag b { font-weight: 700; margin-right: 4px; }
.win:hover .sel-line, .win:focus-within .sel-line { clip-path: inset(-4px); }
.win:hover .sel-box i, .win:focus-within .sel-box i { opacity: 1; transition-delay: 0.2s; }
.win:hover .sel-tag, .win:focus-within .sel-tag { opacity: 1; transform: none; transition-delay: 0.15s; }

.scan { position: absolute; inset: 0; z-index: 5; pointer-events: none; background: repeating-linear-gradient(0deg, rgb(0 0 0 / 0.22) 0 1px, transparent 1px 3px); }
.placeholder {
  position: absolute; inset: 0; display: grid; place-content: center; gap: var(--s-1); text-align: center;
  font-family: var(--f-mono); font-size: var(--t-xs); color: var(--c-muted);
  background: conic-gradient(from 270deg at 2px 2px, var(--c-line) 90deg, transparent 0) 0 0 / 12px 12px;
}
.placeholder b { color: var(--c-text); font-weight: 400; }

/* the cards around the window */
.card { position: absolute; z-index: 1; display: block; color: var(--c-text); text-decoration: none; box-shadow: 5px 5px 0 #000; transition: transform var(--d-base) var(--ease); }
.card:hover { z-index: 4; }
.c1 { top: 0.5rem; left: -2.5rem; z-index: 3; transform: rotate(-11deg); }
.c2 { top: 42%; right: -3.25rem; z-index: 3; transform: rotate(9deg); }
.c3 { bottom: 0; left: -1.75rem; z-index: 3; transform: rotate(-5deg); }
.c1:hover { transform: rotate(-11deg) translateY(-6px); }
.c2:hover { transform: rotate(9deg) translateY(-6px); }
.c3:hover { transform: rotate(-5deg) translateY(-6px); }

/* cartridge */
.cart { width: 8.5rem; padding: 6px 6px 0; background: var(--c-card); border: 2px solid var(--c-line); clip-path: polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 0 100%); }
.c-top { display: flex; align-items: center; gap: 6px; font-family: var(--f-mono); font-size: 10px; color: var(--c-accent); }
.c-top i { flex: 1; height: 6px; background: repeating-linear-gradient(90deg, var(--c-line) 0 2px, transparent 2px 4px); }
.c-label { display: grid; place-items: center; margin-top: 5px; aspect-ratio: 16 / 10; background: var(--c-bg-deep) center / cover; border: 1px solid var(--c-line); }
.c-letter { font-family: var(--f-display); font-size: 2rem; color: var(--c-accent); }
.c-name { display: block; padding: 5px 0; overflow: hidden; font-family: var(--f-display); font-size: 1.05rem; line-height: 1; white-space: nowrap; text-overflow: ellipsis; }
.c-pins { display: block; height: 8px; margin: 0 14%; background: repeating-linear-gradient(90deg, #c9a24a 0 3px, transparent 3px 6px) var(--c-bg-deep); }

/* ticket: like the Experiences tickets (grid paper, stub with number and barcode,
   dashed tear line with square notches) */
.ticket {
  display: grid; /* .card already places it (absolute) */
  grid-template-columns: 4.25rem 1fr;
  width: 12rem;
  background:
    linear-gradient(color-mix(in srgb, var(--c-line) 35%, transparent) 1px, transparent 1px) 0 0 / 10px 10px,
    linear-gradient(90deg, color-mix(in srgb, var(--c-line) 35%, transparent) 1px, transparent 1px) 0 0 / 10px 10px,
    var(--c-card);
  border: 2px solid var(--c-line);
}
.ticket::before { content: ''; position: absolute; top: 6px; bottom: 6px; left: 4.25rem; border-left: 2px dashed var(--c-line); }
.ticket::after {
  content: '';
  position: absolute;
  top: -2px;
  bottom: -2px;
  left: calc(4.25rem - 5px);
  width: 12px;
  background: linear-gradient(var(--c-bg) 0 6px, transparent 6px calc(100% - 6px), var(--c-bg) calc(100% - 6px));
}
.t-stub { display: flex; flex-direction: column; gap: 6px; padding: var(--s-2); }
.t-stub b { font-family: var(--f-display); font-size: 1.05rem; font-weight: 400; line-height: 1; letter-spacing: 0.04em; color: var(--c-accent); }
.t-code {
  height: 14px;
  margin-top: auto;
  background: repeating-linear-gradient(90deg, var(--c-muted) 0 2px, transparent 2px 3px, var(--c-muted) 3px 4px, transparent 4px 7px, var(--c-muted) 7px 10px, transparent 10px 12px);
  opacity: 0.55;
}
.t-body { display: grid; align-content: center; gap: 3px; min-width: 0; padding: var(--s-2) var(--s-3); font-family: var(--f-display); font-size: 1.3rem; line-height: 1; }
.t-body small { font-family: var(--f-mono); font-size: 10px; letter-spacing: 0.06em; color: var(--c-accent); text-transform: uppercase; }
.ticket:hover .t-body small { text-decoration: underline; }

@media (max-width: 40rem) {
  .art { padding-inline: 1.5rem; padding-top: 1.5rem; }
  .cart { width: 6.5rem; }
  .ticket { width: 10rem; grid-template-columns: 3.75rem 1fr; }
  .ticket::before { left: 3.75rem; }
  .ticket::after { left: calc(3.75rem - 5px); }
  .c1 { left: 0; } /* tilted, they still land inside the screen's edges */
  .c2 { right: 0; }
  .c3 { left: -0.5rem; }
}
@media (prefers-reduced-motion: reduce) { .bits .col { animation: none; }
  .sel-line, .sel-box i, .sel-tag { transition: none; }
  .sel::before, .sel::after, .sel-box::before, .sel-box::after { animation: none; } }
</style>
