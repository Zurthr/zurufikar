<script setup lang="ts">
/*
 * The Experiences TV on phones. The section pins under the section bar: a
 * square TV (40% of the screen's height) over a row of tickets. Scrolling down
 * slides the tickets sideways, one at a time, each holding a moment in the
 * middle. A ticket arriving there is read by a vertical scan line sweeping
 * across it; once read, the TV switches to it. Standing still, the TV cycles
 * through that ticket's photos. The tickets come in through the default slot
 * (the page styles them), one element per ticket.
 */
import type { TvChannel } from '~/components/ExperienceTV.vue'

const props = defineProps<{ channels: TvChannel[] }>()
const n = computed(() => props.channels.length)

const jack = ref<HTMLElement>()
const rail = ref<HTMLElement>()
const pos = ref(0) // 0 … n-1: which ticket is in the middle, fractional while sliding
const active = ref(-1) // the ticket on air (-1: none read yet)
const scanning = ref(-1)
const scanP = ref(0)
const photo = ref(0)
const channel = computed(() => (active.value >= 0 ? props.channels[active.value] : undefined))
const pad = (k: number) => String(k).padStart(2, '0')

/* the visible screen height, toolbars included (as in Highlights) */
const appH = ref(0)
const step = () => Math.round(appH.value * 0.6) || 480 // scrolling per ticket

let raf = 0
let lastScroll = 0
function measure() {
  raf = 0
  const j = jack.value
  if (!j || !j.offsetParent) return // hidden (wide screens)
  const pin = j.firstElementChild as HTMLElement
  const top = parseFloat(getComputedStyle(pin).top) || 0
  const run = Math.max(0, top - j.getBoundingClientRect().top) / step()
  // each ticket holds for the first half of its step, then slides to the next
  const k = Math.min(Math.floor(run), n.value - 1)
  const f = run - k
  pos.value = Math.min(n.value - 1, k + Math.min(1, Math.max(0, (f - 0.5) / 0.5)))
  // a ticket's bullets that don't fit scroll through during its hold
  const hold = Math.min(1, Math.max(0, f / 0.45))
  ;([...(rail.value?.children ?? [])] as HTMLElement[]).forEach((el, i) => {
    const ul = fitBullets(el)
    if (!ul) return
    const max = ul.scrollHeight - ul.clientHeight
    ul.scrollTop = i < k ? max : i > k ? 0 : max * hold
    ul.classList.toggle('xp-end', ul.scrollTop >= max - 1)
  })
  const mid = Math.round(pos.value)
  if (!scanned.has(mid) && scanning.value < 0 && j.getBoundingClientRect().top < innerHeight * 0.6) startScan(mid)
  let a = mid
  while (a >= 0 && !scanned.has(a)) a--
  if (a !== active.value) { active.value = a; photo.value = 0 }
  if (j.getBoundingClientRect().top > innerHeight) { scanned.clear(); active.value = -1 } // back above: read again next time
}

/* bullets: if a ticket is taller than its room, cap its bullets (and the Built line under them) to fit and let them scroll */
function fitBullets(el: HTMLElement): HTMLElement | null {
  const ul = el.querySelector<HTMLElement>('.role-more')
  if (!ul) return null
  if (el.dataset.fit) return el.dataset.fit === 'y' ? ul : null
  ul.style.maxHeight = ''
  ul.classList.remove('xp-scrolls')
  const over = el.scrollHeight - el.clientHeight
  if (over <= 1) { el.dataset.fit = 'n'; return null }
  ul.classList.add('xp-scrolls') // a block now, so it can be measured and scrolled
  ul.style.maxHeight = `${Math.max(48, ul.offsetHeight - over - 6)}px`
  ul.style.overflow = 'hidden'
  el.dataset.fit = 'y'
  return ul
}

/* the read: 12 hard steps over 1.2 s, never cut short */
const scanned = new Set<number>()
let scanT: ReturnType<typeof setInterval> | undefined
function startScan(k: number) {
  clearInterval(scanT)
  scanning.value = k
  scanP.value = 0
  let s = 0
  paint()
  scanT = setInterval(() => {
    s++
    scanP.value = Math.min(1, s / 12)
    paint()
    if (s <= 12) return
    clearInterval(scanT)
    scanned.add(k)
    scanning.value = -1
    const el = rail.value?.children[k] as HTMLElement | undefined
    if (el) { el.setAttribute('data-read', ''); setTimeout(() => el.removeAttribute('data-read'), 420) }
    paint()
    measure()
  }, 100)
}
function paint() {
  ;([...(rail.value?.children ?? [])] as HTMLElement[]).forEach((el, k) => {
    el.toggleAttribute('data-scan', k === scanning.value)
    if (k === scanning.value) el.style.setProperty('--scan', String(scanP.value))
  })
}

/* standing still: the TV moves on to the next photo every 2.5 s */
let cycle: ReturnType<typeof setInterval> | undefined
function tick() {
  const c = channel.value
  if (!c || c.photos.length < 2 || Date.now() - lastScroll < 2000) return
  photo.value = (photo.value + 1) % c.photos.length
}

/* resting between tickets: settle on the nearest one */
let rest: ReturnType<typeof setTimeout> | undefined
function settle() {
  const j = jack.value
  if (!j || !j.offsetParent) return
  const pin = j.firstElementChild as HTMLElement
  const top = parseFloat(getComputedStyle(pin).top) || 0
  const d = top - j.getBoundingClientRect().top
  if (d <= 0 || d >= (n.value - 1) * step() + step() * 0.5) return // not inside the run
  // resting mid-slide: finish the slide to whichever ticket is nearer (inside a hold, stay put: bullets may be scrolling)
  const run = d / step()
  const k = Math.floor(run)
  const f = run - k
  if (f <= 0.5) return
  const target = f > 0.75 ? (k + 1) * step() + 4 : k * step() + step() * 0.45
  if (Math.abs(target - d) > 8) scrollBy({ top: target - d, behavior: 'smooth' })
}
function onScroll() {
  lastScroll = Date.now()
  clearTimeout(rest)
  rest = setTimeout(settle, 160)
  if (!raf) raf = requestAnimationFrame(measure)
}
function syncH() {
  appH.value = Math.round(window.visualViewport?.height ?? innerHeight)
  ;([...(rail.value?.children ?? [])] as HTMLElement[]).forEach((el) => { delete el.dataset.fit }) // refit at the new size
  onScroll()
}
onMounted(() => {
  syncH()
  addEventListener('scroll', onScroll, { passive: true })
  addEventListener('resize', syncH)
  window.visualViewport?.addEventListener('resize', syncH)
  cycle = setInterval(tick, 2500)
})
onBeforeUnmount(() => {
  removeEventListener('scroll', onScroll)
  removeEventListener('resize', syncH)
  window.visualViewport?.removeEventListener('resize', syncH)
  cancelAnimationFrame(raf)
  clearInterval(scanT)
  clearInterval(cycle)
  clearTimeout(rest)
})
</script>

<template>
  <div ref="jack" class="xp-jack" :style="{ '--n': n, '--xp-step': `${step()}px`, '--app-h': appH ? `${appH}px` : undefined }">
    <div class="xp-pin">
      <!--
        a small CRT set: a chunky case with pixel-cut corners, a curved dark
        screen with an on-screen channel readout, a control strip (name plate,
        speaker grille, two knobs) and, underneath, the ticket scanner
      -->
      <div class="xp-tv" aria-label="Experience photos">
        <div class="xp-case">
          <div class="xp-screen">
            <Transition name="xp-flip">
              <img v-if="channel?.photos.length" :key="`${channel.key}-${photo}`" :src="channel.photos[photo]" :alt="`${channel.title}, photo ${photo + 1}`">
              <p v-else :key="channel?.key ?? 'none'" class="xp-none">{{ channel ? 'NO SIGNAL' : 'INSERT TAPE' }}</p>
            </Transition>
            <!-- on-screen display, like an old set's channel readout -->
            <span class="xp-osd">
              <template v-if="scanning >= 0">READ <i v-for="k in 5" :key="k" :class="{ on: scanP * 5 >= k }" /></template>
              <template v-else>{{ channel ? `CH ${pad(active + 1)}` : 'CH --' }}</template>
            </span>
            <span v-if="channel && channel.photos.length > 1" class="xp-dots" aria-hidden="true">
              <i v-for="(_, k) in channel.photos" :key="k" :class="{ on: k === photo }" />
            </span>
          </div>
          <div class="xp-panel">
            <span class="xp-plate">{{ channel ? channel.title : scanning >= 0 ? `Reading TKT-${pad(scanning + 1)}` : 'Standby' }}</span>
            <span class="xp-grille" aria-hidden="true" />
            <i class="xp-knob" aria-hidden="true" /><i class="xp-knob" aria-hidden="true" />
            <i class="xp-power" :class="{ on: !!channel }" aria-hidden="true" />
          </div>
        </div>
        <!-- the scanner: a slim bar under the set; it lights while a ticket is read -->
        <div class="xp-scanner" :class="{ on: scanning >= 0 }" aria-hidden="true"><i /><span /><i /></div>
      </div>
      <!-- the tickets, side by side; scrolling slides them through the middle -->
      <div class="xp-track">
        <div ref="rail" class="xp-rail" :style="{ '--pos': pos }">
          <slot />
        </div>
      </div>
      <p class="xp-count" aria-hidden="true">TKT {{ pad(Math.round(pos) + 1) }} / {{ pad(n) }} <span>scroll ▸</span></p>
    </div>
  </div>
</template>

<style scoped>
.xp-jack {
  /* one screen, plus a step of scrolling per extra ticket */
  height: calc(var(--app-h, 100svh) - var(--nav-h) - var(--zone-bar-h) + (var(--n) - 1) * var(--xp-step) + var(--xp-step) * 0.5);
}
.xp-pin {
  position: sticky;
  top: calc(var(--nav-h) + var(--zone-bar-h));
  display: flex;
  flex-direction: column;
  gap: var(--s-2);
  height: calc(var(--app-h, 100svh) - var(--nav-h) - var(--zone-bar-h));
  padding-block: var(--s-2);
  overflow: hidden;
}

/* the set: 40% of the screen's height, about square */
.xp-tv {
  --side: calc(var(--app-h, 100svh) * 0.4);
  --cut: polygon(0 6px, 3px 6px, 3px 3px, 6px 3px, 6px 0, calc(100% - 6px) 0, calc(100% - 6px) 3px, calc(100% - 3px) 3px, calc(100% - 3px) 6px, 100% 6px, 100% calc(100% - 6px), calc(100% - 3px) calc(100% - 6px), calc(100% - 3px) calc(100% - 3px), calc(100% - 6px) calc(100% - 3px), calc(100% - 6px) 100%, 6px 100%, 6px calc(100% - 3px), 3px calc(100% - 3px), 3px calc(100% - 6px), 0 calc(100% - 6px));
  align-self: center;
  width: min(var(--side), 100%);
  flex: none;
  filter: drop-shadow(4px 4px 0 #000);
}
/* the case: a light top edge and dark bottom edge, in pixel bands, like a moulded plastic shell */
.xp-case {
  padding: 10px 10px 0;
  clip-path: var(--cut);
  background:
    linear-gradient(#5a646d 0 3px, #3c444b 3px 6px, transparent 6px) top / 100% 6px no-repeat,
    #2e353b;
  box-shadow: inset 0 -4px 0 #1b2024, inset 4px 0 0 #384047, inset -4px 0 0 #23292e;
}
/* the screen: a recessed, slightly curved tube, corners cut in pixel steps */
.xp-screen {
  position: relative;
  aspect-ratio: 6 / 5;
  overflow: hidden;
  background: #07090b;
  clip-path: var(--cut);
  box-shadow: 0 0 0 3px #15191c;
}
.xp-screen::after {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 2;
  pointer-events: none;
  background:
    repeating-linear-gradient(transparent 0 2px, rgb(0 0 0 / 0.22) 2px 3px),
    radial-gradient(ellipse at 50% 45%, transparent 55%, rgb(0 0 0 / 0.55) 100%),
    linear-gradient(160deg, rgb(255 255 255 / 0.08) 0 18%, transparent 18%);
}
.xp-screen img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.xp-none { position: absolute; inset: 0; display: grid; place-items: center; margin: 0; font-family: var(--f-display); font-size: var(--t-lg); color: #3a434b; }
.xp-osd {
  position: absolute;
  top: 6px;
  right: 8px;
  z-index: 3;
  display: inline-flex;
  gap: 2px;
  align-items: center;
  font-family: var(--f-display);
  font-size: var(--t-md);
  color: #9dff7a;
  text-shadow: 1px 1px 0 #000;
}
.xp-osd i { width: 5px; height: 8px; background: rgb(0 0 0 / 0.6); }
.xp-osd i.on { background: #ffd23f; }
.xp-dots { position: absolute; left: 50%; bottom: 6px; z-index: 3; display: flex; gap: 3px; transform: translateX(-50%); }
.xp-dots i { width: 6px; height: 6px; background: rgb(0 0 0 / 0.6); box-shadow: 0 0 0 1px #3a434b; }
.xp-dots i.on { background: var(--c-accent); }
/* the control strip under the screen */
.xp-panel { display: flex; align-items: center; gap: 6px; height: 26px; padding: 0 2px; }
.xp-plate {
  min-width: 0;
  flex: 1;
  overflow: hidden;
  padding: 1px 6px;
  font-family: var(--f-display);
  font-size: var(--t-sm);
  line-height: 1.2;
  white-space: nowrap;
  text-overflow: ellipsis;
  color: #c9d0d6;
  background: #1b2024;
  box-shadow: inset 1px 1px 0 #000, inset -1px -1px 0 #4a545c;
}
.xp-grille { flex: none; width: 22px; height: 12px; background: repeating-linear-gradient(90deg, #15191c 0 2px, transparent 2px 4px); }
.xp-knob { flex: none; width: 10px; height: 10px; background: #4a545c; clip-path: polygon(3px 0, 7px 0, 7px 1px, 9px 1px, 9px 3px, 10px 3px, 10px 7px, 9px 7px, 9px 9px, 7px 9px, 7px 10px, 3px 10px, 3px 9px, 1px 9px, 1px 7px, 0 7px, 0 3px, 1px 3px, 1px 1px, 3px 1px); box-shadow: inset -2px -2px 0 #2a3137; }
.xp-power { flex: none; width: 4px; height: 4px; background: #3a1a10; }
.xp-power.on { background: var(--c-accent); box-shadow: 0 0 4px var(--c-accent); }
/* the scanner: 8px tall, a little narrower than the set, two lights and a slit */
.xp-scanner {
  display: flex;
  align-items: center;
  gap: 4px;
  width: 84%;
  height: 8px;
  margin: 0 auto;
  padding: 0 4px;
  background: #23292e;
  box-shadow: inset 0 -2px 0 #15191c;
}
.xp-scanner i { flex: none; width: 4px; height: 4px; background: #2a3137; }
.xp-scanner span { flex: 1; height: 2px; background: #07090b; }
.xp-scanner.on i { background: var(--c-accent); animation: xp-led 0.3s steps(1) infinite; }
.xp-scanner.on i:last-child { animation-delay: 0.15s; }
.xp-scanner.on span { background: repeating-linear-gradient(90deg, #ffd23f 0 4px, transparent 4px 6px); }
@keyframes xp-led { 50% { background: #ffd23f; } }
/* a photo change: the new one wipes in, in hard steps */
.xp-flip-enter-active { animation: xp-in 0.32s steps(4); }
.xp-flip-leave-active { animation: xp-out 0.32s steps(4); }
@keyframes xp-in { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0 0 0 0); } }
@keyframes xp-out { from { opacity: 1; } to { opacity: 0.4; } }

/* the tickets: each 86% of the row, the next one peeking in from the right */
.xp-track { flex: 1; min-height: 0; overflow: hidden; }
.xp-rail {
  --gap: 12px;
  counter-reset: tkt; /* ticket numbers run across the row */
  display: flex;
  align-items: flex-start;
  gap: var(--gap);
  height: 100%;
  padding-left: 7cqw;
  transform: translateX(calc(var(--pos) * -1 * (86cqw + var(--gap))));
}
.xp-track { container-type: inline-size; }
.xp-rail > :slotted(*) { flex: none; width: 86cqw; max-height: 100%; overflow: hidden; }

.xp-count { margin: 0; text-align: center; font-family: var(--f-mono); font-size: 0.6875rem; letter-spacing: var(--tracking-label); color: var(--c-muted); }
.xp-count span { color: var(--c-accent); }

@media (min-width: 52.01rem) { .xp-jack { display: none; } }
</style>
