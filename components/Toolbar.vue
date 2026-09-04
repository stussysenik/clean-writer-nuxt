<script setup lang="ts">
import { computed } from "vue"
import type { RisoTheme, ViewMode, FocusMode } from "~/types"
import { getIconColor } from "~/utils/colorContrast"
import Tooltip from "./Tooltip.vue"
import Icon from "./Icon.vue"

const props = withDefaults(defineProps<{
  theme: RisoTheme
  viewMode: ViewMode
  hasStrikethroughs: boolean
  focusMode: FocusMode
  unstylizedMode: boolean
  selectionCharCount?: number
  selectionWordCount?: number
  totalCharCount?: number
  totalWordCount?: number
  showCharCounts?: boolean
}>(), {
  selectionCharCount: 0, selectionWordCount: 0, totalCharCount: 0, totalWordCount: 0, showCharCounts: false,
})

const emit = defineEmits<{
  (e: "toggle-view"): void
  (e: "strikethrough"): void
  (e: "clean-strikethroughs"): void
  (e: "export"): void
  (e: "clear"): void
  (e: "sample-text"): void
  (e: "cycle-focus"): void
  (e: "toggle-unstylized"): void
  (e: "toggle-novel"): void
  (e: "toggle-char-counts"): void
  (e: "toggle-toolbar"): void
}>()

const iconColor = computed(() => getIconColor(props.theme.background, props.unstylizedMode ? "#333333" : props.theme.text))

const FOCUS_LABELS: Record<FocusMode, string> = { none: "Focus", sentence: "Sentence", word: "Word", paragraph: "Para" }

const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)
const mod = (k: string) => (isMac ? `⌘${k}` : `Ctrl+${k}`)

const totalsLine = computed(() => `${props.totalWordCount} words · ${props.totalCharCount} characters`)
const charsTooltip = computed(() => {
  const base = props.showCharCounts ? "Hide character counts" : "Show character counts per paragraph"
  return props.selectionCharCount > 0
    ? `Selection: ${props.selectionWordCount}w · ${props.selectionCharCount}c — Total: ${totalsLine.value} — ${base}`
    : `${totalsLine.value} — ${base}`
})

interface Btn {
  id: string
  icon: string
  label: string
  tooltip: string
  shortcut?: string
  action: () => void
  active?: boolean
  disabled?: boolean
}

const buttons = computed<Btn[]>(() => {
  const t = props.theme
  const unstyl = props.unstylizedMode
  const viewWrite = props.viewMode === "write"
  return [
    { id: "view", icon: viewWrite ? "eye" : "eye-off", label: viewWrite ? "Preview" : "Edit", tooltip: viewWrite ? "Preview markdown" : "Back to editing", shortcut: mod("⇧P"), action: () => emit("toggle-view") },
    { id: "plain", icon: "plain", label: "Plain", tooltip: unstyl ? "Exit plain text mode" : "Plain text mode", shortcut: mod("⇧U"), action: () => emit("toggle-unstylized"), active: unstyl },
    { id: "novel", icon: "novel", label: "Novel", tooltip: "Novel mode — hide all UI for long-form writing", shortcut: "⌘7", action: () => emit("toggle-novel") },
    { id: "strike", icon: "strike", label: "Strike", tooltip: "Apply strikethrough to selected text", shortcut: mod("⇧X"), action: () => emit("strikethrough"), disabled: !viewWrite },
    { id: "clean", icon: "clean", label: "Clean", tooltip: "Remove all ~~...~~ segments", shortcut: mod("⇧K"), action: () => emit("clean-strikethroughs"), disabled: !props.hasStrikethroughs },
    { id: "focus", icon: "focus", label: FOCUS_LABELS[props.focusMode], tooltip: props.focusMode === "none" ? "Focus mode (click to cycle)" : `Focus: ${props.focusMode}`, shortcut: mod("⇧F"), action: () => emit("cycle-focus"), active: props.focusMode !== "none" },
    { id: "chars", icon: "chars", label: props.selectionCharCount > 0 ? `${props.selectionWordCount}w` : "Chars", tooltip: charsTooltip.value, action: () => emit("toggle-char-counts"), active: props.showCharCounts || props.selectionCharCount > 0 },
    { id: "export", icon: "download", label: "Export", tooltip: "Download as markdown file", shortcut: mod("⇧E"), action: () => emit("export") },
    { id: "sample", icon: "sample", label: "Sample", tooltip: "Load sample text", action: () => emit("sample-text") },
    { id: "clear", icon: "trash", label: "Clear", tooltip: "Clear all content", shortcut: mod("⇧D"), action: () => emit("clear") },
    { id: "hide-toolbar", icon: "eye-off", label: "Hide", tooltip: "Hide toolbar", shortcut: mod("⇧T"), action: () => emit("toggle-toolbar") },
  ]
})

const activeColor = computed(() => props.theme.accent)
</script>

<template>
  <footer
    class="absolute bottom-0 left-0 right-0 flex flex-col items-stretch z-50 pointer-events-none transition-opacity duration-300"
    style="padding: 8px 13px; padding-bottom: max(8px, env(safe-area-inset-bottom));"
  >
    <div class="pointer-events-auto relative overflow-hidden">
      <div class="overflow-x-auto no-scrollbar" style="webkit-overflow-scrolling: touch">
        <div class="flex flex-nowrap items-center" :style="{ color: iconColor, gap: '4px' }">
          <Tooltip v-for="b in buttons" :key="b.id" :content="b.tooltip" :shortcut="b.shortcut" position="top" :delay="400">
            <button
              class="min-w-[44px] min-h-[44px] flex flex-col items-center justify-center gap-0.5 p-2 rounded-xl transition-all duration-150 hover:bg-current/5"
              :class="b.disabled ? 'opacity-30 cursor-not-allowed' : b.active ? 'opacity-100' : 'opacity-60 hover:opacity-100'"
              :style="{ color: b.active ? activeColor : iconColor }"
              :aria-label="b.tooltip"
              :data-testid="`${b.id}-btn`"
              :disabled="b.disabled"
              @click="b.action"
            >
              <span class="flex items-center justify-center">
                <Icon v-if="b.icon !== 'chars'" :name="b.icon" :size="22" />
                <span v-else style="font-size: 16px; font-weight: 700; line-height: 1">#</span>
              </span>
              <span class="text-[9px] uppercase tracking-wider font-medium block">{{ b.label }}</span>
            </button>
          </Tooltip>
        </div>
      </div>
      <!-- Right fade: signals more tools are scrollable -->
      <div
        class="absolute inset-y-0 right-0 pointer-events-none"
        :style="{ width: '40px', background: `linear-gradient(to right, transparent, ${props.theme.background})` }"
      />
    </div>
  </footer>
</template>
