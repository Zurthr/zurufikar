<script setup lang="ts">
import type { NuxtError } from '#app'
const props = defineProps<{ error: NuxtError }>()
const is404 = computed(() => props.error.statusCode === 404)
useHead({ title: is404.value ? 'Not found' : 'Error' })
</script>

<template>
  <NuxtLayout>
    <div class="wrap err" :class="{ 'is-404': is404 }">
      <div class="err-copy">
      <p class="label accent">Error {{ error.statusCode }}</p>
      <h1 class="display">{{ is404 ? 'Chunk not loaded' : 'Something broke' }}</h1>
      <p class="lead">{{ is404 ? "This page isn't in the world. It may have moved." : error.statusMessage }}</p>
      <UiButton to="/" @click="clearError({ redirect: '/' })">Back to spawn</UiButton>
      </div>
      <BlueprintBlock v-if="is404" class="err-art" />
    </div>
  </NuxtLayout>
</template>

<style scoped>
.err { display: grid; gap: var(--s-7); align-items: center; padding-block: var(--s-9); }
.err.is-404 { grid-template-columns: minmax(0, 24rem) 1fr; }
.err-art { order: -1; } /* the block comes before the text */
.err-copy { display: flex; flex-direction: column; align-items: flex-start; gap: var(--s-3); }
@media (max-width: 52rem) {
  .err.is-404 { grid-template-columns: 1fr; padding-block: var(--s-6); }
  .err-art { max-width: 16rem; justify-self: center; }
}
.err h1 { font-size: var(--t-3xl); }
.lead { color: var(--c-muted); font-size: var(--t-lg); margin-bottom: var(--s-3); }
</style>
