<script setup lang="ts">
/*
 * Featured work, in a side-bordered frame. On wide screens the panel pins and
 * scrolling steps through the projects; the page scrolls normally the whole time
 * (no wheel hijacking), so keyboard, trackpad and screen readers keep working.
 * On narrow screens every project is shown in full, stacked.
 */
import type { Highlight } from '~/utils/highlights'
const props = defineProps<{ items: Highlight[] }>()

const n = computed(() => props.items.length)
const jack = ref<HTMLElement | null>(null)
const active = ref(0)
const local = ref(0) // 0..1 progress within the active step

let raf = 0
function measure() {
  raf = 0
  const el = jack.value
  if (!el || !n.value) return
  const pin = el.firstElementChild as HTMLElement
  if (getComputedStyle(pin).position !== 'sticky') return // stacked layout
  const pinTop = parseFloat(getComputedStyle(pin).top) || 0
  const travel = el.offsetHeight - pin.offsetHeight
  const p = Math.min(1, Math.max(0, (pinTop - el.getBoundingClientRect().top) / travel))
  const f = p * n.value
  active.value = Math.min(n.value - 1, Math.floor(f))
  local.value = active.value === n.value - 1 && p >= 1 ? 1 : f - Math.floor(f)
}
const onScroll = () => { if (!raf) raf = requestAnimationFrame(measure) }

onMounted(() => {
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onScroll)
  measure()
})
onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', onScroll)
  cancelAnimationFrame(raf)
})

/** Jump to a step: scroll to the point in the runway where it becomes active. */
function go(i: number) {
  const el = jack.value
  if (!el) return
  const pin = el.firstElementChild as HTMLElement
  if (getComputedStyle(pin).position !== 'sticky') return
  const pinTop = parseFloat(getComputedStyle(pin).top) || 0
  const travel = el.offsetHeight - pin.offsetHeight
  const y = window.scrollY + el.getBoundingClientRect().top - pinTop + ((i + 0.05) / n.value) * travel
  window.scrollTo({ top: y, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
}

const current = computed(() => props.items[active.value]!)
</script>

<template>
  <div class="frame">
    <CornerMarks />

    <!-- one row: a small heading with its line under it, buttons at the edge -->
    <div class="row row-lead">
      <div class="lead-text">
        <p class="slash-head label"><span class="slashes" aria-hidden="true">//</span>selected work. {{ n }} figures.</p>
        <p class="lead">Built. Shipped. Measured. The problem, my role, the result and the stack for each.</p>
      </div>
      <div class="lead-cta">
        <UiButton to="#more">Projects ↓</UiButton>
        <UiButton to="/experience" variant="ghost">Experiences</UiButton>
      </div>
    </div>

    <div ref="jack" class="jack" :style="{ '--steps': n }">
      <div class="pin">
        <ol class="steps">
          <li v-for="(p, i) in items" :key="p.key" class="step" :class="{ 'is-active': i === active }">
            <!-- three lines: eyebrow (Experience or Project), title, short description -->
            <button class="step-btn" :aria-current="i === active ? 'step' : undefined" @click="go(i)">
              <span class="step-eyebrow label"><span class="step-num">{{ pad2(i + 1) }}</span> {{ p.kind === 'experience' ? 'Experience' : 'Project' }}<span v-if="p.tag" class="tag-chip step-tag" :style="{ '--tag': p.tag.color }">{{ p.tag.name }}</span></span>
              <span class="step-title display">{{ p.title }}</span>
            </button>
            <p class="step-sum">{{ p.summary }}</p>
            <span class="step-bar" aria-hidden="true">
              <i :style="{ transform: `scaleX(${i < active ? 1 : i === active ? local : 0})` }" />
            </span>

            <!-- Stacked layout only -->
            <div class="step-full">
              <FigureCard :item="p" :n="i + 1" />
            </div>
          </li>
        </ol>

        <div class="stage" aria-live="polite">
          <Transition name="swap" mode="out-in">
            <div :key="current.key" class="stage-inner">
              <NuxtLink :to="current.href" class="stage-media" tabindex="-1" aria-hidden="true">
                <video v-if="isVideo(current.cover)" :src="current.cover!" muted loop playsinline autoplay preload="metadata" />
                <img v-else-if="current.cover" :src="current.cover" alt="">
                <div v-else class="stage-ph"><span class="display">{{ current.title.slice(0, 1) }}</span></div>
                <span class="stage-fig label">FIG. {{ pad2(active + 1) }}</span>
              </NuxtLink>
              <dl class="stage-facts">
                <div v-for="f in current.facts" :key="f.label"><dt class="label">{{ f.label }}</dt><dd>{{ f.value }}</dd></div>
              </dl>
              <div class="stage-foot">
                <ul class="stage-stack" aria-label="Stack"><li v-for="s in current.stack" :key="s"><UiTag>{{ s }}</UiTag></li></ul>
                <NuxtLink :to="current.href" class="stage-more">{{ current.more }}</NuxtLink>
              </div>
            </div>
          </Transition>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.frame {
  position: relative;
  width: 100%;
  max-width: var(--w-frame);
  margin-inline: auto;
  border-left: var(--b-line);
  border-right: var(--b-line);
  background: color-mix(in srgb, var(--c-bg) 70%, transparent);
}

.row { border-bottom: var(--b-line); padding: var(--s-6) var(--s-4); }
@media (min-width: 44rem) { .row { padding-inline: var(--s-6); } }

.lead-text { display: grid; gap: var(--s-1); }
.slash-head { color: var(--c-text); }
.slashes { margin-right: var(--s-2); color: var(--c-accent); letter-spacing: -0.2em; }

.row-lead { display: grid; gap: var(--s-3); padding-block: var(--s-4); }
.lead { font-size: var(--t-sm); color: var(--c-muted); line-height: var(--lh-snug); max-width: 48ch; }
.lead-cta { display: flex; flex-wrap: wrap; gap: var(--s-3); }

/* Stacked (default, narrow screens) */
.steps { padding: 0; margin: 0; list-style: none; }
.step { border-bottom: var(--b-line); padding: var(--s-4); }
.step-btn { display: none; flex-direction: column; align-items: flex-start; gap: var(--s-1); padding: 0; border: 0; background: none; text-align: left; }
.step-title { font-size: var(--t-xl); }
.step-sum, .step-bar { display: none; }
.step-full { margin: 0; }
.stage { display: none; }

/* Pinned scroll-through (wide screens) */
@media (min-width: 60rem) {
  .row-lead { grid-template-columns: 1fr auto; align-items: center; }

  .jack { position: relative; height: calc(var(--steps) * 85vh); }
  .pin {
    position: sticky;
    top: calc(var(--nav-h) + var(--zone-bar-h));
    display: grid;
    grid-template-columns: 30% 70%; /* titles column kept narrow; the stage gets the room */
    height: calc(100vh - var(--nav-h) - var(--zone-bar-h) - 4px); /* 4px clear of the bottom of the screen */
    border-bottom: var(--b-line); /* a visible edge, so the gap below reads */
    background: var(--c-bg);
    min-height: 30rem;
  }
  .steps { display: flex; flex-direction: column; border-right: var(--b-line); }
  .step {
    position: relative;
    flex: 1 1 0;
    min-height: 0;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: var(--s-2);
    padding: var(--s-3) var(--s-4);
    color: var(--c-muted);
    transition: color var(--d-base) var(--ease), background var(--d-base) var(--ease);
  }
  .step:last-child { border-bottom: 0; }
  /* the active highlight grows and shows its description */
  .step { transition: flex-grow var(--d-slow) var(--ease), color var(--d-base) var(--ease), background var(--d-base) var(--ease); }
  .step.is-active { flex-grow: 2; color: var(--c-text); background: color-mix(in srgb, var(--c-card) 55%, transparent); }
  .step-btn { display: flex; cursor: pointer; color: inherit; }
  .step-btn:hover .step-title { color: var(--c-accent); }
  .step.is-active .step-num { color: var(--c-accent); }
  .step-eyebrow { display: flex; align-items: center; gap: var(--s-2); color: var(--c-muted); }
  .step-tag { line-height: 1.3rem; text-transform: none; letter-spacing: 0; }
  /* titles are meant to be a word or two */
  .step-btn { max-width: 100%; }
  .step-title { max-width: 100%; overflow: hidden; font-size: var(--t-2xl); line-height: 1.1; white-space: nowrap; text-overflow: ellipsis; /* one line; longer titles trail off */ transition: color var(--d-fast) var(--ease); }
  /* short description: only the active highlight shows it, cut to three lines */
  .step-sum {
    display: none;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 3;
    overflow: hidden;
    font-size: var(--t-xs);
    line-height: var(--lh-snug);
    color: var(--c-muted);
  }
  .step.is-active .step-sum { display: -webkit-box; animation: sum-in var(--d-base) var(--ease); }
  @keyframes sum-in { from { opacity: 0; } }
  .step-bar { display: block; position: absolute; left: 0; right: 0; bottom: -1px; height: 2px; }
  .step-bar i { display: block; height: 100%; background: var(--c-accent); transform-origin: left; transform: scaleX(0); }
  .step-full { display: none; }

  .stage { display: block; position: relative; overflow: hidden; }
  .stage-inner { display: flex; flex-direction: column; height: 100%; }
  .stage-media { position: relative; display: block; flex: 1; min-height: 0; overflow: hidden; border-bottom: var(--b-line); background: var(--c-bg-deep); }
  .stage-media video, .stage-media img { width: 100%; height: 100%; object-fit: cover; }
  .stage-ph {
    display: grid; place-items: center; height: 100%;
    background-image: radial-gradient(var(--c-line) var(--b-width), transparent var(--b-width));
    background-size: var(--s-3) var(--s-3);
  }
  .stage-ph span { font-size: calc(var(--t-3xl) * 1.6); color: var(--c-line); }
  .stage-fig { position: absolute; left: var(--s-3); top: var(--s-3); padding: 0 var(--s-2); border: var(--b-line); background: var(--c-bg); color: var(--c-accent); }
  .stage-facts { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; margin: 0; border-bottom: var(--b-line); }
  .stage-facts > div { padding: var(--s-3) var(--s-4); border-right: var(--b-line); font-size: var(--t-sm); }
  .stage-facts > div:last-child { border-right: 0; }
  .stage-facts dd { margin: var(--s-1) 0 0; line-height: var(--lh-snug); }
  .stage-foot { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--s-3); padding: var(--s-3) var(--s-4); }
  .stage-stack { display: flex; flex-wrap: wrap; gap: var(--s-2); padding: 0; list-style: none; }
  .stage-more { font-family: var(--f-mono); font-size: var(--t-sm); text-decoration: none; }
}

.swap-enter-active, .swap-leave-active { transition: opacity var(--d-base) var(--ease), transform var(--d-base) var(--ease); }
.swap-enter-from { opacity: 0; transform: translateY(var(--s-3)); }
.swap-leave-to { opacity: 0; transform: translateY(calc(var(--s-3) * -1)); }
</style>
