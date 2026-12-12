<script setup lang="ts">
defineProps<{ index: string; title: string; id?: string }>()
</script>

<template>
  <header class="section-head">
    <div>
      <p class="label">§ {{ index }}</p>
      <h2 :id="id">{{ title }}</h2>
    </div>
    <slot />
  </header>
</template>
