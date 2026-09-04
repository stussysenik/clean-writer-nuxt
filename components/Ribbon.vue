<script setup lang="ts">
import { ref, computed } from "vue"
import type { RisoTheme, WorkstationMode } from "~/types"

const props = withDefaults(defineProps<{
  theme: RisoTheme
  top?: string | number
  mode: WorkstationMode
  modeColors: Record<WorkstationMode, string>
  subdued?: boolean
}>(), { top: "144px", subdued: false })

const emit = defineEmits<{ (e: "open-sidebar"): void; (e: "select-mode", mode: WorkstationMode): void }>()

const hovered = ref<string | null>(null)
const focused = ref<string | null>(null)
const bookmarkColor = computed(() => props.theme.bookmark || props.theme.accent)
const showLabel = (id: string) => hovered.value === id || focused.value === id

const NOTCH = "polygon(0 0, 100% 0, calc(100% - 7px) 50%, 100% 100%, 0 100%)"
const EASE_SPRING = "cubic-bezier(0.34, 1.4, 0.64, 1)"

const tabs: Array<{ mode: WorkstationMode; letter: string; label: string }> = [
  { mode: "write", letter: "W", label: "Write" },
  { mode: "journal", letter: "J", label: "Journal · ⌘8" },
  { mode: "novel", letter: "N", label: "Novel · ⌘7" },
]
</script>

<template>
  <nav
    aria-label="Workstation modes"
    class="fixed left-0 z-[58] flex flex-col gap-1.5"
    :style="{ top: typeof top === 'number' ? `${top}px` : top, opacity: subdued && !hovered && !focused ? 0.14 : 1, transition: 'opacity 320ms cubic-bezier(0.22,1,0.36,1)' }"
  >
    <!-- Documents sidebar trigger -->
    <div class="relative">
      <button
        type="button"
        data-testid="sidebar-bookmark-trigger"
        aria-label="Open documents sidebar (Cmd+Shift+B)"
        class="block focus:outline-none"
        @mouseenter="hovered = 'docs'"
        @mouseleave="hovered = null"
        @focus="focused = 'docs'"
        @blur="focused = null"
        @click="emit('open-sidebar')"
        :style="{
          width: '20px', height: '58px', padding: 0, border: 'none',
          backgroundColor: bookmarkColor, clipPath: NOTCH,
          boxShadow: `2px 2px 10px ${theme.text}1f`, cursor: 'pointer',
          transformOrigin: 'left center',
          transform: showLabel('docs') ? 'translateX(3px)' : 'translateX(0)',
          opacity: showLabel('docs') ? 1 : 0.88,
          filter: showLabel('docs') ? 'brightness(1.06)' : 'none',
          transition: `transform 220ms ${EASE_SPRING}, filter 200ms ease-out, opacity 200ms ease-out`,
        }"
      />
      <span
        v-if="showLabel('docs')"
        aria-hidden="true"
        class="absolute left-full top-1/2 -translate-y-1/2 ml-2 px-2 py-1 rounded-md text-[10px] font-semibold uppercase tracking-widest whitespace-nowrap pointer-events-none"
        :style="{ backgroundColor: theme.text, color: theme.background, opacity: 0.92 }"
      >Documents · ⌘⇧B</span>
    </div>

    <!-- Mode tabs -->
    <div v-for="t in tabs" :key="t.mode" class="relative">
      <button
        type="button"
        :aria-label="`${t.label.split(' ·')[0]} mode`"
        :aria-pressed="mode === t.mode"
        class="flex items-center justify-start focus:outline-none"
        @mouseenter="hovered = t.mode"
        @mouseleave="hovered = null"
        @focus="focused = t.mode"
        @blur="focused = null"
        @click="emit('select-mode', t.mode)"
        :style="{
          width: '20px', height: '38px', padding: '0 0 0 4px', border: 'none',
          backgroundColor: mode === t.mode ? modeColors[t.mode] : showLabel(t.mode) ? modeColors[t.mode] : theme.text,
          clipPath: NOTCH,
          boxShadow: `2px 2px 10px ${theme.text}1f`, cursor: 'pointer',
          transformOrigin: 'left center',
          transform: mode === t.mode ? 'translateX(4px)' : showLabel(t.mode) ? 'translateX(3px)' : 'translateX(0)',
          opacity: mode === t.mode ? 1 : showLabel(t.mode) ? 0.82 : 0.34,
          filter: showLabel(t.mode) && mode !== t.mode ? 'brightness(1.04)' : 'none',
          transition: `transform 220ms ${EASE_SPRING}, background-color 200ms ease-out, filter 200ms ease-out, opacity 200ms ease-out`,
        }"
      >
        <span class="text-[9px] font-bold leading-none select-none" :style="{ color: theme.background }">{{ t.letter }}</span>
      </button>
      <span
        v-if="showLabel(t.mode)"
        aria-hidden="true"
        class="absolute left-full top-1/2 -translate-y-1/2 ml-2 px-2 py-1 rounded-md text-[10px] font-semibold uppercase tracking-widest whitespace-nowrap pointer-events-none"
        :style="{ backgroundColor: theme.text, color: theme.background, opacity: 0.92 }"
      >{{ t.label }}</span>
    </div>
  </nav>
</template>
