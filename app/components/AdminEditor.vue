<script setup lang="ts">
/* The plain form for the smaller tables (tags, skills, certifications, recommendations, profile) */
import type { SupabaseClient } from '@supabase/supabase-js'
import type { TableDef } from '~/utils/adminSchema'

const props = defineProps<{ def: TableDef; row: Record<string, unknown> | null; sb: SupabaseClient }>()
const emit = defineEmits<{ saved: []; cancel: [] }>()

const form = reactive<Record<string, unknown>>(formFrom(props.def, props.row))
const saving = ref(false)
const error = ref('')
const isNew = computed(() => !props.row)

// Suggest a slug from the title (or organisation and role) on new rows
watch(() => props.def.slugFrom?.(form), (slug) => {
  if (isNew.value && 'slug' in form && slug !== undefined) form.slug = slug
})
if ('slug' in form && !form.slug && props.def.slugFrom) form.slug = props.def.slugFrom(form)

async function save() {
  error.value = ''
  const missing = missingRequired(props.def, form)
  if (missing) { error.value = `${missing.label} is required.`; return }
  saving.value = true
  const payload = payloadFrom(props.def, form)
  const q = props.def.single
    ? props.sb.from(props.def.table).upsert({ id: 1, ...payload })
    : isNew.value
      ? props.sb.from(props.def.table).insert(payload)
      : props.sb.from(props.def.table).update(payload).eq('id', props.row!.id as number)
  const { error: err } = await q
  saving.value = false
  if (err) error.value = err.message
  else emit('saved')
}
</script>

<template>
  <form class="editor" @submit.prevent="save">
    <header class="editor-head">
      <p class="label">{{ def.label }} · {{ isNew ? 'New' : 'Edit' }}</p>
      <div class="actions">
        <UiButton v-if="!def.single" variant="ghost" @click="emit('cancel')">Cancel</UiButton>
        <UiButton type="submit">{{ saving ? 'Saving…' : 'Save' }}</UiButton>
      </div>
    </header>
    <p v-if="error" class="error" role="alert">{{ error }}</p>

    <FormField v-for="f in def.fields" :id="`f-${f.key}`" :key="f.key" :label="f.label" :hint="f.hint">
      <AdminField :field="f" :form="form" :def="def" :sb="sb" :row-id="(row?.id as number) ?? null" :input-id="`f-${f.key}`" @error="error = $event" />
    </FormField>
  </form>
</template>

<style scoped>
.editor { display: grid; gap: var(--s-4); }
.editor-head { position: sticky; top: 0; z-index: 2; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--s-3); padding-block: var(--s-3); border-bottom: var(--b-line); background: var(--c-bg); }
.actions { display: flex; align-items: center; gap: var(--s-3); }
.error { padding: var(--s-2) var(--s-3); border: var(--b-width) solid var(--c-accent); color: var(--c-accent); font-size: var(--t-sm); }
</style>
