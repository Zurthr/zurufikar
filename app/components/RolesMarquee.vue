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
  </div>
</template>

<style scoped>
.roles { width: 100%; overflow: hidden; } /* placed full width, edge to edge */
.row { overflow: hidden; }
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
@media (prefers-reduced-motion: reduce) { .track { animation: none; } }
</style>
