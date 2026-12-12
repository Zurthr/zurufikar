<script setup lang="ts">
/*
 * "Hear that..?" — rotates through recommendations like an incoming chat:
 * a quote shows, then "Someone is typing…", then the next quote.
 * The mail button skips ahead. Timers pause while the tab is hidden or the box is hovered.
 */
import type { Recommendation } from '~~/shared/types'
const props = defineProps<{ items: Recommendation[] }>()

const i = ref(0)
const typing = ref(false)
const paused = ref(false)
const cur = computed(() => props.items[i.value % Math.max(1, props.items.length)])

const SHOW = 7000
const TYPE = 1400
let timer: ReturnType<typeof setTimeout> | undefined
let reduced = false

function schedule(ms = SHOW) {
  clearTimeout(timer)
  timer = setTimeout(step, ms)
}
function step() {
  if (paused.value || document.hidden) return schedule(1000)
  if (reduced) { i.value++; return schedule() }
  typing.value = true
  timer = setTimeout(() => {
    i.value++
    typing.value = false
    schedule()
  }, TYPE)
}
function next() {
  clearTimeout(timer)
  typing.value = false
  i.value++
  schedule()
}

onMounted(() => {
  reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  if (props.items.length > 1) schedule()
})
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <aside v-if="cur" class="rec" aria-label="Recommendations" @mouseenter="paused = true" @mouseleave="paused = false">
    <p class="rec-head display">Hear that..?</p>

    <div class="rec-body" :class="{ 'is-out': typing }" aria-live="polite">
      <div class="rec-who">
        <span class="avatars" aria-hidden="true">
          <img v-if="cur.person_image" :src="cur.person_image" alt="" width="32" height="32">
          <img v-if="cur.company_image" :src="cur.company_image" alt="" width="32" height="32" class="logo">
        </span>
        <span class="who-text">
          <span class="who-name">{{ cur.person_name }}</span>
          <span class="who-role">{{ cur.title }} @ {{ cur.company }}</span>
        </span>
      </div>
      <blockquote class="bubble">“{{ cur.message }}”</blockquote>
    </div>

    <div class="rec-foot">
      <button class="mail" type="button" aria-label="Next recommendation" @click="next">
        <img src="/Assets/Chat/Mail.svg" alt="" width="18" height="18">
      </button>
      <span class="typing" :class="{ 'is-on': typing }" aria-hidden="true">
        Someone is typing<i /><i /><i />
      </span>
      <span class="count label">{{ (i % items.length) + 1 }}/{{ items.length }}</span>
    </div>
  </aside>
</template>

<style scoped>
.rec {
  display: flex;
  flex-direction: column;
  gap: var(--s-2);
  width: 100%;
  padding: var(--s-3);
  border: var(--b-line);
  background: var(--c-card);
  font-size: var(--t-sm);
}
.rec-head { font-size: var(--t-xl); line-height: 1; }

.rec-body { display: flex; flex-direction: column; gap: var(--s-2); transition: opacity var(--d-base) var(--ease), transform var(--d-base) var(--ease); }
.rec-body.is-out { opacity: 0; transform: translateY(calc(var(--s-1) * -1)); }

.rec-who { display: flex; align-items: center; gap: var(--s-2); }
.avatars { display: flex; flex: none; }
.avatars img { width: var(--s-5); height: var(--s-5); object-fit: cover; border: var(--b-line); background: var(--c-bg); image-rendering: pixelated; }
.avatars .logo { margin-left: calc(var(--s-2) * -1); }
.who-text { display: flex; flex-direction: column; min-width: 0; line-height: var(--lh-snug); }
.who-name { font-weight: 600; }
.who-role { font-family: var(--f-mono); font-size: var(--t-xs); color: var(--c-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.bubble {
  position: relative;
  min-height: 7.5rem;
  padding: var(--s-2) var(--s-3);
  border: var(--b-line);
  background: var(--c-bg-deep);
  color: var(--c-text);
  line-height: var(--lh-snug);
}
/* square speech tail */
.bubble::before {
  content: '';
  position: absolute;
  top: calc(var(--s-2) * -1);
  left: var(--s-3);
  width: var(--s-2);
  height: var(--s-2);
  border-left: var(--b-line);
  border-top: var(--b-line);
  background: var(--c-bg-deep);
  transform: translateY(50%) rotate(45deg);
}

.rec-foot { display: flex; align-items: center; gap: var(--s-2); }
.mail { display: grid; place-items: center; width: var(--s-5); height: var(--s-5); padding: 0; border: var(--b-line); background: none; cursor: pointer; }
.mail:hover { border-color: var(--c-accent); }
.typing {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  font-family: var(--f-mono);
  font-size: var(--t-xs);
  color: var(--c-muted);
  opacity: 0;
  transform: translateX(calc(var(--s-1) * -1));
  transition: opacity var(--d-base) var(--ease), transform var(--d-base) var(--ease);
}
.typing.is-on { opacity: 1; transform: none; }
.typing i { width: 3px; height: 3px; margin-left: 2px; background: currentColor; animation: dot 1s steps(1) infinite; }
.typing i:nth-of-type(2) { animation-delay: 0.2s; }
.typing i:nth-of-type(3) { animation-delay: 0.4s; }
@keyframes dot { 50% { opacity: 0.2; } }
.count { margin-left: auto; }
</style>
