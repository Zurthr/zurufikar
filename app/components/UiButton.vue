<script setup lang="ts">
const props = withDefaults(defineProps<{
  to?: string
  href?: string
  variant?: 'primary' | 'ghost'
  type?: 'button' | 'submit'
}>(), { variant: 'primary', type: 'button' })
const external = computed(() => !!props.href && /^https?:|^mailto:/.test(props.href))
</script>

<template>
  <NuxtLink v-if="to" :to="to" class="btn" :class="`btn--${variant}`"><slot /></NuxtLink>
  <a v-else-if="href" :href="href" class="btn" :class="`btn--${variant}`" v-bind="external ? { target: '_blank', rel: 'noopener' } : {}"><slot /></a>
  <button v-else :type="type" class="btn" :class="`btn--${variant}`"><slot /></button>
</template>

<style scoped>
.btn {
  display: inline-flex;
  align-items: center;
  gap: var(--s-2);
  min-height: var(--s-6);
  padding: 0 var(--s-4);
  border: var(--b-width) solid var(--c-accent);
  border-radius: var(--radius);
  font-family: var(--f-mono);
  font-size: var(--t-sm);
  font-weight: 500;
  letter-spacing: 0.02em;
  text-decoration: none;
  cursor: pointer;
  transition: background var(--d-fast) var(--ease), color var(--d-fast) var(--ease), transform var(--d-fast) var(--ease);
}
.btn--primary {
  background: var(--c-accent);
  color: var(--c-on-accent);
}
.btn--primary:hover {
  background: var(--c-text);
  border-color: var(--c-text);
  color: var(--c-on-accent);
}
.btn--ghost {
  background: transparent;
  color: var(--c-text);
  border-color: var(--c-line);
}
.btn--ghost:hover {
  border-color: var(--c-accent);
  color: var(--c-accent);
}
.btn:active {
  transform: translateY(1px);
}
</style>
