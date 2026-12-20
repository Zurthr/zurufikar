<script setup lang="ts">
/* An empty picture slot: upload a file or paste a link. Emits the picture once it's ready. Used by the picture and image-and-text blocks. */
const props = withDefaults(defineProps<{ label?: string }>(), { label: 'Image' })
const emit = defineEmits<{ picked: [{ src: string; w: number | null; h: number | null }] }>()
const ctx = inject(PAGE_EDITOR)!
const progress = ref<number | null>(null)
const error = ref('')
const link = ref('')

async function pick(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  error.value = ''
  progress.value = 0
  try {
    const m = await ctx.upload(file, (p) => { progress.value = p })
    emit('picked', { src: m.src, w: m.w, h: m.h })
  } catch (err) { error.value = (err as Error).message } finally { progress.value = null }
}
async function useLink() {
  const src = link.value.trim()
  if (!/^(https?:\/\/|\/)/.test(src)) { error.value = 'Paste a link starting with https:// or /'; return }
  const size = await measure(src, 'image')
  emit('picked', { src, w: size?.w ?? null, h: size?.h ?? null })
}
</script>

<template>
  <div class="ed-empty" contenteditable="false">
    <span class="label">{{ props.label }}</span>
    <template v-if="progress === null">
      <label class="ed-btn">Upload<input type="file" accept="image/*" class="sr-only" @change="pick"></label>
      <span class="muted">or</span>
      <input v-model="link" type="url" placeholder="Paste an image link" aria-label="Image link" @keydown.enter.prevent="useLink">
      <button v-if="link" type="button" class="ed-btn" @click="useLink">Add</button>
    </template>
    <span v-else class="ed-progress" role="status"><span :style="{ width: `${Math.round(progress * 100)}%` }" />Uploading… {{ Math.round(progress * 100) }}%</span>
    <p v-if="error" class="ed-error" role="alert">{{ error }}</p>
  </div>
</template>
