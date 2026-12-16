<script setup lang="ts">
import { paletteCss, resolvePalette } from '~~/shared/palettes'

// the colour palette is a site setting (admin > Palette). ?palette=1.3 previews a preset without saving
const { data } = await useSite()
const route = useRoute()
const theme = computed(() => (route.query.palette as string | undefined) ?? data.value?.profile.theme ?? '1.0')
// [data-theme] outranks tokens.css, whichever loads last
const css = computed(() => `:root[data-theme]{${paletteCss(resolvePalette(theme.value, data.value?.profile.palettes))}}`)
useHead({
  htmlAttrs: { 'data-theme': theme },
  style: [{ key: 'palette', innerHTML: css }],
})
</script>

<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>
