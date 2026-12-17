<script setup lang="ts">
import type { Highlight } from '~/utils/highlights'

/**
 * The hero art: an open window holding a photo of me, with the face band
 * glitching now and then, and three cards tilted around it: projects as
 * cartridges, experiences as tickets (the first three highlights).
 */
const props = withDefaults(defineProps<{
  items: Highlight[]
  photo?: string
  name?: string
  /** where the face sits in the photo, as % of its height: top and band height */
  faceTop?: number
  faceHeight?: number
}>(), { photo: '/Assets/Images/Me.jpg', name: 'Me', faceTop: 16, faceHeight: 30 })

/** a highlight with a project page is a cartridge; a role is a ticket */
const cards = computed(() => props.items.slice(0, 3).map((c) => ({ ...c, cart: c.href.startsWith('/work/') })))
const noPhoto = ref(false)
const meEl = ref<HTMLImageElement | null>(null)
// the image may have failed before the page came alive, so check once mounted too
onMounted(() => { const i = meEl.value; if (i && i.complete && !i.naturalWidth) noPhoto.value = true })
</script>

<template>
  <div class="art" :style="{ '--fy': `${faceTop}%`, '--fh': `${faceHeight}%` }">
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
      <div class="shot">
        <template v-if="!noPhoto">
          <img ref="meEl" class="me" :src="photo" :alt="`Photo of ${name}`" @error="noPhoto = true">
          <!-- the face band, copied and torn sideways in hard steps -->
          <span class="face" aria-hidden="true">
            <img :src="photo" alt="">
            <img :src="photo" alt="">
          </span>
        </template>
        <span v-else class="placeholder">
          <b>Photo goes here</b>
          <small>public/Assets/Images/Me.jpg</small>
        </span>
        <span class="mosaic" aria-hidden="true" />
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
.me, .face img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.me { filter: grayscale(0.35) contrast(1.05); }

/* face glitch: two copies of the photo, clipped to the face band, torn sideways */
.face { position: absolute; inset: 0; pointer-events: none; }
.face img { clip-path: inset(var(--fy) 0 calc(100% - var(--fy) - var(--fh)) 0); opacity: 0; }
.face img:first-child { animation: tear-a 4.2s steps(1) infinite; mix-blend-mode: screen; filter: drop-shadow(0 0 0 #ff2d6f) sepia(1) saturate(6) hue-rotate(-50deg); }
.face img:last-child { animation: tear-b 4.2s steps(1) infinite; mix-blend-mode: screen; filter: sepia(1) saturate(6) hue-rotate(150deg); }
@keyframes tear-a {
  0%, 62%, 100% { opacity: 0; transform: none; clip-path: inset(var(--fy) 0 calc(100% - var(--fy) - var(--fh)) 0); }
  64% { opacity: 0.9; transform: translateX(-9px); clip-path: inset(calc(var(--fy) + 4%) 0 calc(100% - var(--fy) - 12%) 0); }
  68% { opacity: 0.9; transform: translateX(7px); clip-path: inset(calc(var(--fy) + 14%) 0 calc(100% - var(--fy) - 22%) 0); }
  72% { opacity: 0.8; transform: translateX(-4px); clip-path: inset(calc(var(--fy) + 20%) 0 calc(100% - var(--fy) - var(--fh)) 0); }
  76% { opacity: 0; }
  90% { opacity: 0.7; transform: translateX(5px); clip-path: inset(calc(var(--fy) + 8%) 0 calc(100% - var(--fy) - 16%) 0); }
  92% { opacity: 0; }
}
@keyframes tear-b {
  0%, 62%, 100% { opacity: 0; transform: none; }
  64% { opacity: 0.8; transform: translateX(8px); clip-path: inset(calc(var(--fy) + 6%) 0 calc(100% - var(--fy) - 14%) 0); }
  68% { opacity: 0.8; transform: translateX(-6px); clip-path: inset(calc(var(--fy) + 16%) 0 calc(100% - var(--fy) - 26%) 0); }
  72% { opacity: 0; }
  90% { opacity: 0.6; transform: translateX(-5px); clip-path: inset(calc(var(--fy) + 10%) 0 calc(100% - var(--fy) - 18%) 0); }
  92% { opacity: 0; }
}
/* pixel blocks over the face, flickering in place */
.mosaic {
  position: absolute; left: 22%; right: 22%; top: var(--fy); height: var(--fh);
  pointer-events: none;
  background:
    linear-gradient(var(--c-accent) 0 0) 10% 20% / 22% 12% no-repeat,
    linear-gradient(#000 0 0) 70% 30% / 30% 10% no-repeat,
    linear-gradient(#fff 0 0) 40% 64% / 12% 8% no-repeat,
    linear-gradient(#2de1ff 0 0) 85% 78% / 14% 8% no-repeat,
    linear-gradient(rgb(0 0 0 / 0.55) 0 0) 20% 50% / 60% 14% no-repeat;
  opacity: 0;
  animation: mosaic 4.2s steps(1) infinite;
}
@keyframes mosaic {
  0%, 62%, 100% { opacity: 0; }
  64% { opacity: 1; transform: translateX(4px); }
  68% { opacity: 1; transform: translateX(-6px) scaleX(-1); }
  72%, 89% { opacity: 0; }
  90% { opacity: 0.8; transform: translateX(3px) scaleY(-1); }
  92% { opacity: 0; }
}
.scan { position: absolute; inset: 0; pointer-events: none; background: repeating-linear-gradient(0deg, rgb(0 0 0 / 0.22) 0 1px, transparent 1px 3px); }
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
@media (prefers-reduced-motion: reduce) { .face img, .mosaic { animation: none; } }
</style>
