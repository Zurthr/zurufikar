<script setup lang="ts">
import type { NuxtError } from '#app'
const props = defineProps<{ error: NuxtError }>()
const is404 = computed(() => props.error.statusCode === 404)
useHead({ title: is404.value ? 'Not found' : 'Error' })
</script>

<template>
  <NuxtLayout>
    <div class="wrap err">
      <p class="label accent">Error {{ error.statusCode }}</p>
      <h1 class="pixel">{{ is404 ? 'Chunk not loaded' : 'Something broke' }}</h1>
      <p class="lead">{{ is404 ? "This page isn't in the world. It may have moved." : error.statusMessage }}</p>
      <UiButton to="/" @click="clearError({ redirect: '/' })">Back to spawn</UiButton>
    </div>
  </NuxtLayout>
</template>

<style scoped>
.err { display: flex; flex-direction: column; align-items: flex-start; gap: var(--s-3); padding-block: var(--s-9); }
.err h1 { font-size: var(--t-2xl); font-weight: 400; }
.lead { color: var(--c-muted); font-size: var(--t-lg); margin-bottom: var(--s-3); }
</style>
