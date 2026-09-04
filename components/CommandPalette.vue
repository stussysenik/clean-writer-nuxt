<script setup lang="ts">
import { ref, computed, watch, onBeforeUnmount, nextTick } from "vue"
import type { RisoTheme } from "~/types"

export interface CommandItem {
  id: string
  label: string
  shortcut?: string
  category: string
  keywords?: string[]
  action: () => void
}

const props = defineProps<{ isOpen: boolean; commands: CommandItem[]; theme: RisoTheme }>()
const emit = defineEmits<{ (e: "close"): void }>()

const query = ref("")
const selectedIndex = ref(0)
const inputRef = ref<HTMLInputElement | null>(null)

function fuzzyMatch(text: string, q: string): boolean {
  if (!q) return true
  const lower = text.toLowerCase()
  let qi = 0
  for (let ti = 0; ti < lower.length && qi < q.length; ti++) {
    if (lower[ti] === q[qi]) qi++
  }
  return qi === q.length
}

const filtered = computed(() =>
  props.commands.filter((c) =>
    fuzzyMatch(c.label, query.value) ||
    c.keywords?.some((k) => fuzzyMatch(k, query.value)) ||
    (c.shortcut && fuzzyMatch(c.shortcut, query.value)),
  ),
)

const grouped = computed(() => {
  const g: Record<string, CommandItem[]> = {}
  for (const c of filtered.value) {
    if (!g[c.category]) g[c.category] = []
    g[c.category].push(c)
  }
  return g
})

watch(() => props.isOpen, (v) => {
  if (v) {
    query.value = ""
    selectedIndex.value = 0
    nextTick(() => inputRef.value?.focus())
  }
})
watch(query, () => { selectedIndex.value = 0 })

function execute(cmd: CommandItem) {
  emit("close")
  setTimeout(cmd.action, 10)
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === "ArrowDown") { e.preventDefault(); selectedIndex.value = Math.min(selectedIndex.value + 1, filtered.value.length - 1) }
  else if (e.key === "ArrowUp") { e.preventDefault(); selectedIndex.value = Math.max(selectedIndex.value - 1, 0) }
  else if (e.key === "Enter") { e.preventDefault(); const c = filtered.value[selectedIndex.value]; if (c) execute(c) }
  else if (e.key === "Escape") emit("close")
}

watch(() => props.isOpen, (v) => {
  if (v) window.addEventListener("keydown", onKeydown)
  else window.removeEventListener("keydown", onKeydown)
})
onBeforeUnmount(() => window.removeEventListener("keydown", onKeydown))
</script>

<template>
  <Teleport to="body">
    <div v-if="isOpen" class="fixed inset-0 z-[200] flex items-start justify-center pt-[20vh]">
      <div class="absolute inset-0 bg-black/30" @click="emit('close')" />
      <div
        class="relative w-full max-w-lg mx-4 rounded-2xl shadow-2xl border overflow-hidden"
        :style="{ backgroundColor: theme.background, borderColor: `${theme.text}15`, color: theme.text }"
      >
        <div class="flex items-center gap-3 px-4 py-3 border-b" :style="{ borderColor: `${theme.text}10` }">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="opacity:0.4"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input
            ref="inputRef"
            v-model="query"
            type="text"
            placeholder="Search commands..."
            class="flex-1 bg-transparent border-none outline-none text-sm"
            :style="{ color: theme.text }"
            spellcheck="false"
            autocomplete="off"
          />
          <span class="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold" :style="{ backgroundColor: `${theme.text}10`, border: `1px solid ${theme.text}20`, color: theme.text }">esc</span>
        </div>

        <div class="max-h-[320px] overflow-y-auto py-2">
          <div v-if="filtered.length === 0" class="px-4 py-8 text-center text-sm" style="opacity:0.4">No commands found</div>
          <div v-for="(cmds, cat) in grouped" :key="cat">
            <div class="px-4 py-1.5 text-[10px] font-semibold uppercase tracking-widest" style="opacity:0.25">{{ cat }}</div>
            <div
              v-for="cmd in cmds"
              :key="cmd.id"
              class="flex items-center gap-3 px-4 py-2 cursor-pointer transition-colors mx-1 rounded-md"
              :style="{ backgroundColor: filtered.indexOf(cmd) === selectedIndex ? `${theme.accent}14` : 'transparent' }"
              @click="execute(cmd)"
              @mouseenter="selectedIndex = filtered.indexOf(cmd)"
            >
              <span
                class="flex-1 text-sm"
                :style="{ opacity: filtered.indexOf(cmd) === selectedIndex ? 1 : 0.7, fontWeight: filtered.indexOf(cmd) === selectedIndex ? 500 : 400 }"
              >{{ cmd.label }}</span>
              <span v-if="cmd.shortcut" class="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold" :style="{ backgroundColor: `${theme.text}10`, border: `1px solid ${theme.text}20`, color: theme.text }">{{ cmd.shortcut }}</span>
            </div>
          </div>
        </div>

        <div class="flex items-center gap-4 px-4 py-2 border-t text-[10px]" :style="{ borderColor: `${theme.text}08`, opacity: 0.35 }">
          <span>↑↓ Navigate</span><span>↵ Execute</span><span>esc Dismiss</span>
        </div>
      </div>
    </div>
  </Teleport>
</template>
