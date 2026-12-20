<script setup lang="ts">
/* Ctrl+K (⌘K): jump to any page or section, or start a new page, by typing a few letters */
import { filterItems } from '~/utils/editorKit'
import type { CommandItem } from '~/utils/adminPages'

const props = defineProps<{ items: CommandItem[] }>()
const open = defineModel<boolean>({ required: true })
const q = ref('')
const index = ref(0)
const input = ref<HTMLInputElement | null>(null)
const listEl = ref<HTMLElement | null>(null)

const results = computed(() => (q.value.trim() ? filterItems(props.items, q.value, 30) : props.items.slice(0, 30)))
const groups = computed(() => {
  const m = new Map<string, { it: CommandItem; i: number }[]>()
  results.value.forEach((it, i) => m.set(it.group, [...(m.get(it.group) ?? []), { it, i }]))
  return [...m]
})
watch(q, () => { index.value = 0 })
watch(open, (o) => { if (o) { q.value = ''; index.value = 0; nextTick(() => input.value?.focus()) } }, { immediate: true })

function run(it: CommandItem | undefined) {
  if (!it) return
  open.value = false
  it.run()
}
function key(e: KeyboardEvent) {
  const n = results.value.length
  if (e.key === 'ArrowDown') { e.preventDefault(); index.value = (index.value + 1) % Math.max(1, n) }
  else if (e.key === 'ArrowUp') { e.preventDefault(); index.value = (index.value - 1 + n) % Math.max(1, n) }
  else if (e.key === 'Enter') { e.preventDefault(); run(results.value[index.value]) }
  else if (e.key === 'Escape') { e.preventDefault(); open.value = false }
  else return
  nextTick(() => listEl.value?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' }))
}
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="scrim" @click.self="open = false">
      <div class="palette" role="dialog" aria-label="Search and go">
        <input
          ref="input"
          v-model="q"
          class="q"
          type="text"
          placeholder="Search pages, or type an action…"
          aria-label="Search"
          role="combobox"
          aria-expanded="true"
          aria-controls="cmd-list"
          @keydown="key"
        >
        <ul id="cmd-list" ref="listEl" class="results" role="listbox">
          <template v-for="[g, list] in groups" :key="g">
            <li class="group label" role="presentation">{{ g }}</li>
            <li
              v-for="{ it, i } in list"
              :key="it.id"
              role="option"
              :aria-selected="i === index"
              @mousemove="index = i"
              @click="run(it)"
            >
              <span class="ico" aria-hidden="true">{{ it.icon }}</span>
              <span class="t">{{ it.title }}</span>
              <span v-if="it.sub" class="sub">{{ it.sub }}</span>
            </li>
          </template>
          <li v-if="!results.length" class="none">Nothing called that.</li>
        </ul>
        <p class="hint label">↑↓ to move · Enter to open · Esc to close</p>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.scrim { position: fixed; inset: 0; z-index: 60; display: grid; justify-items: center; align-items: start; padding: 12vh var(--s-3) var(--s-3); background: rgb(0 0 0 / 0.5); }
.palette { display: flex; flex-direction: column; width: min(36rem, 100%); max-height: 70vh; border: var(--b-line); background: var(--c-bg-deep); box-shadow: 0 24px 64px rgb(0 0 0 / 0.5); }
.q { padding: var(--s-3) var(--s-4); border: 0; border-bottom: var(--b-line); background: none; color: var(--c-text); font-size: var(--t-lg); outline: none; }
.results { flex: 1; margin: 0; padding: var(--s-1); overflow-y: auto; list-style: none; }
.group { padding: var(--s-2) var(--s-2) var(--s-1); color: var(--c-muted); }
[role='option'] { display: flex; align-items: center; gap: var(--s-3); padding: var(--s-2); cursor: pointer; }
[aria-selected='true'] { background: var(--c-card); }
.ico { flex: none; width: 1.5rem; text-align: center; }
.t { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sub { margin-left: auto; flex: none; color: var(--c-muted); font-size: var(--t-xs); }
.none { padding: var(--s-4); color: var(--c-muted); }
.hint { padding: var(--s-2) var(--s-4); border-top: var(--b-line); color: var(--c-line); }
</style>
