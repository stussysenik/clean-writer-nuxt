<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, watch } from "vue"
import { useRouter } from "vue-router"
import type { SyntaxAnalysis, SongAnalysis, WorkstationMode, FocusMode, ViewMode } from "~/types"
import { toSyntaxSets } from "~/types"
import { FRESH_LOAD_TEXT, FONT_OPTIONS, getFont, MODE_CONFIG, RHYME_COLORS } from "~/constants"
import { useThemeStore } from "~/composables/useThemeStore"
import { useEditorStore } from "~/composables/useEditorStore"
import { useUIStore } from "~/composables/useUIStore"
import { useDocumentsStore } from "~/composables/useDocumentsStore"
import { useAutoSave } from "~/composables/useAutoSave"
import { useSyntaxWorker } from "~/composables/useSyntaxWorker"
import { useFocusNavigation } from "~/composables/useFocusNavigation"
import { useAuth } from "~/composables/useAuth"
import { countWords } from "~/services/localSyntaxService"
import { countChars } from "~/services/textStatsService"
import { applyStrikethrough, hasStrikethroughBlocks, removeStrikethroughBlocks } from "~/utils/strikethroughUtils"
import Typewriter from "~/components/Typewriter.vue"
import Toolbar from "~/components/Toolbar.vue"
import Ribbon from "~/components/Ribbon.vue"
import CommandPalette, { type CommandItem } from "~/components/CommandPalette.vue"
import ConfirmDialog from "~/components/ConfirmDialog.vue"
import Toast from "~/components/Toast.vue"
import MobileWelcome from "~/components/MobileWelcome.vue"
import CustomizerPanel from "~/components/CustomizerPanel.vue"

const router = useRouter()
const auth = useAuth()
const themeStore = useThemeStore()
const editor = useEditorStore()
const ui = useUIStore()
const docs = useDocumentsStore()
const worker = useSyntaxWorker()

// Restore session, then redirect if unauthenticated
onMounted(async () => {
  await auth.checkSession()
  if (!auth.isAuthenticated.value) {
    router.push("/login")
  } else {
    await auth.applyServerSettings()
  }
})

// ── Auth menu ──
const showUserMenu = ref(false)
async function handleLogout() {
  await auth.logout()
  router.push("/login")
}

// ── Theme ──
const currentTheme = computed(() => themeStore.currentTheme.value)
const effectiveHighlight = computed(() => themeStore.effectiveHighlight.value)
const currentFont = computed(() => getFont(themeStore.state.fontId))
const displayFontFamily = computed(
  () => `${currentFont.value.family}, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji", "PingFang SC", "Hiragino Sans", sans-serif`,
)
const fluidFontSize = computed(() =>
  themeStore.state.fontSizeOffset === 0
    ? "clamp(18px, 10px + 1.1vw, 24px)"
    : `calc(clamp(18px, 10px + 1.1vw, 24px) + ${themeStore.state.fontSizeOffset}px)`,
)

// ── Editor mode / view ──
const viewMode = ref<ViewMode>("write")
const songMode = ref(false)
const codeMode = ref(false)
const codeLanguage = ref("javascript")
const unstylizedMode = ref(false)
const showCharCounts = ref(false)
const showSyllableAnnotations = ref(true)
const focusedRhymeKey = ref<string | null>(null)
const hoveredRhymeKey = ref<string | null>(null)
const disabledRhymeKeys = ref<Set<string>>(new Set())

// ── Layout ──
const maxWidth = ref(800)
const activeModeMaxWidth = computed(() => ui.state.modeSettings[ui.state.workstationMode].maxWidth ?? MODE_CONFIG[ui.state.workstationMode].maxWidth)
const effectiveMaxWidth = computed(() => activeModeMaxWidth.value ?? maxWidth.value)
const activeModeLineHeight = computed(() => ui.state.modeSettings[ui.state.workstationMode].lineHeight ?? MODE_CONFIG[ui.state.workstationMode].lineHeight)
const effectiveLineHeight = computed(() => activeModeLineHeight.value ?? themeStore.state.lineHeight ?? 1.6)
const effectiveLetterSpacing = computed(() => themeStore.state.letterSpacing ?? 0)

// ── Mode colors ──
const modeColors = computed<Record<WorkstationMode, string>>(() => ({
  write: ui.state.modeSettings.write.color ?? MODE_CONFIG.write.defaultColor ?? currentTheme.value.accent,
  journal: ui.state.modeSettings.journal.color ?? MODE_CONFIG.journal.defaultColor ?? currentTheme.value.accent,
  novel: ui.state.modeSettings.novel.color ?? MODE_CONFIG.novel.defaultColor ?? currentTheme.value.accent,
}))

// ── Syntax sets ──
const syntaxData = ref<SyntaxAnalysis>({ nouns: [], pronouns: [], verbs: [], adjectives: [], adverbs: [], prepositions: [], conjunctions: [], articles: [], interjections: [], urls: [], numbers: [], hashtags: [] })
const syntaxSets = computed(() => toSyntaxSets(syntaxData.value))
const songData = ref<SongAnalysis | null>(null)
const effectiveRhymeColors = computed(() => currentTheme.value.rhymeColors ?? [...RHYME_COLORS])

// ── Focus navigation ──
const focusNav = useFocusNavigation(
  () => editor.state.content,
  () => editor.state.focusMode,
  (m) => editor.setFocusMode(m),
  (s) => setContent(s),
)

// ── Content management ──
function setContent(s: string) {
  editor.setContent(s)
  autoSave.request()
}

// ── Auto-save ──
const autoSave = useAutoSave(async () => {
  const id = docs.state.activeDocumentId
  if (id) await docs.saveDocument(id, { content: editor.state.content })
}, 1500)

// ── Syntax analysis (debounced, in worker) ──
let syntaxTimer: ReturnType<typeof setTimeout> | null = null
function runSyntax(content: string) {
  if (syntaxTimer) clearTimeout(syntaxTimer)
  if (content.length > 0) {
    syntaxTimer = setTimeout(async () => {
      try { syntaxData.value = await worker.analyze(content) } catch {}
    }, 150)
  } else {
    syntaxData.value = { nouns: [], pronouns: [], verbs: [], adjectives: [], adverbs: [], prepositions: [], conjunctions: [], articles: [], interjections: [], urls: [], numbers: [], hashtags: [] }
  }
}
watch(() => editor.state.content, runSyntax, { immediate: true })

// ── Song analysis ──
let songTimer: ReturnType<typeof setTimeout> | null = null
function runSong(content: string, isSong: boolean) {
  if (songTimer) clearTimeout(songTimer)
  if (!isSong || !content.length) { songData.value = null; return }
  songTimer = setTimeout(async () => {
    try { songData.value = await worker.analyzeSong(content) } catch {}
  }, 200)
}
watch(() => [editor.state.content, songMode.value] as const, ([content, isSong]) => runSong(content, isSong), { immediate: true })

watch(songData, () => { focusedRhymeKey.value = null; disabledRhymeKeys.value = new Set() })

// ── Word counts ──
const wordCount = computed(() => countWords(editor.state.content))
const totalCharCount = computed(() => countChars(editor.state.content))

// ── Strikethrough ──
const hasStrikethroughs = computed(() => hasStrikethroughBlocks(editor.state.content))
function handleStrikethrough() {
  if (focusNav.focusNavState.value.isNavigating && focusNav.focusNavState.value.focusedRange) {
    focusNav.applyStrikethroughAtFocus()
    return
  }
  // No live selection access without ref; rely on focus nav or document query
  const ta = document.querySelector("textarea")
  if (!ta || ta.selectionStart === ta.selectionEnd) return
  setContent(applyStrikethrough(editor.state.content, ta.selectionStart, ta.selectionEnd))
  setTimeout(() => ta.focus(), 10)
}

// ── Dialogs ──
const showClearDialog = ref(false)
const showSampleDialog = ref(false)
const toastVisible = ref(false)
const toastMessage = ref("")

function handleExport() {
  const blob = new Blob([editor.state.content], { type: "text/markdown" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = "clean-writer.md"
  a.click()
  URL.revokeObjectURL(url)
  toastMessage.value = "Exported clean-writer.md"
  toastVisible.value = true
}

// ── Focus mode cycling ──
function cycleFocusMode() {
  const order: FocusMode[] = ["none", "word", "sentence", "paragraph"]
  const idx = order.indexOf(editor.state.focusMode)
  editor.setFocusMode(order[(idx + 1) % order.length])
}

// ── Mode switching ──
function selectMode(mode: WorkstationMode) {
  ui.setWorkstationMode(mode)
  if (mode === "novel") {
    songMode.value = false
    codeMode.value = false
    unstylizedMode.value = false
  }
}
function toggleMode(target: WorkstationMode) {
  selectMode(ui.state.workstationMode === target ? "write" : target)
}

// ── Command palette ──
const commandPaletteOpen = ref(false)
const commandItems = computed<CommandItem[]>(() => {
  const t = currentTheme.value
  return [
    { id: "theme-syntax", label: "Switch to Syntax", category: "Theme", action: () => themeStore.setTheme("syntax") },
    { id: "theme-paper", label: "Switch to Paper", category: "Theme", action: () => themeStore.setTheme("paper") },
    ...themeStore.archivedThemes.map(th => ({ id: `theme-${th.id}`, label: `Switch to ${th.name}`, category: "Theme", action: () => themeStore.setTheme(th.id) })),
    { id: "view-preview", label: "Toggle Preview", shortcut: "⌘⇧P", category: "View", action: () => viewMode.value = viewMode.value === "write" ? "preview" : "write" },
    { id: "view-plain", label: "Toggle Plain Mode", shortcut: "⌘⇧U", category: "View", action: () => toggleUnstylized() },
    { id: "view-focus", label: "Cycle Focus Mode", shortcut: "⌘⇧F", category: "View", action: cycleFocusMode },
    { id: "mode-journal", label: ui.isJournal.value ? "Exit Journal" : "Enter Journal", shortcut: "⌘8", category: "View", action: () => toggleMode("journal") },
    { id: "mode-novel", label: ui.isNovel.value ? "Exit Novel" : "Enter Novel", shortcut: "⌘7", category: "View", action: () => toggleMode("novel") },
    { id: "edit-strikethrough", label: "Strikethrough Selection", shortcut: "⌘⇧X", category: "Editing", action: handleStrikethrough },
    { id: "edit-clean", label: "Clean Struck Text", shortcut: "⌘⇧K", category: "Editing", action: () => setContent(removeStrikethroughBlocks(editor.state.content)) },
    { id: "edit-export", label: "Export Markdown", shortcut: "⌘⇧E", category: "Editing", action: handleExport },
    { id: "edit-clear", label: "Clear Page", shortcut: "⌘⇧D", category: "Editing", action: () => showClearDialog.value = true },
    ...FONT_OPTIONS.map(f => ({ id: `font-${f.id}`, label: `Font: ${f.name}`, category: "Font", action: () => themeStore.setFont(f.id) })),
    { id: "ui-customize", label: "Customize Appearance…", category: "UI", action: () => ui.toggleCustomizer() },
    { id: "ui-sample", label: "Load Sample Text", category: "UI", action: () => showSampleDialog.value = true },
    { id: "ui-toggle-toolbar", label: ui.state.showToolbar ? "Hide Toolbar" : "Show Toolbar", shortcut: "⌘⇧T", category: "UI", action: () => ui.toggleToolbar() },
  ]
})

function toggleUnstylized() {
  unstylizedMode.value = !unstylizedMode.value
  if (unstylizedMode.value) { songMode.value = false; codeMode.value = false }
}

// ── Keyboard shortcuts ──
function onGlobalKeydown(e: KeyboardEvent) {
  const mod = e.metaKey || e.ctrlKey
  if (mod && e.shiftKey && e.key.toLowerCase() === "b") { e.preventDefault(); ui.toggleSidebar(); return }
  if (mod && !e.shiftKey && e.key.toLowerCase() === "k") { e.preventDefault(); commandPaletteOpen.value = !commandPaletteOpen.value; return }
  if (mod && e.shiftKey && e.key.toLowerCase() === "p") { e.preventDefault(); viewMode.value = viewMode.value === "write" ? "preview" : "write"; return }
  if (mod && e.shiftKey && e.key.toLowerCase() === "t") { e.preventDefault(); ui.toggleToolbar(); return }
}

// Focus-mode arrow key capture
function onCaptureKeydown(e: KeyboardEvent) {
  if (editor.state.focusMode === "none") return
  if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Escape"].includes(e.key)) {
    focusNav.handleFocusKeyDown(e)
  }
}

onMounted(() => {
  window.addEventListener("keydown", onGlobalKeydown)
  window.addEventListener("keydown", onCaptureKeydown, true)
  // Hydrate documents
  docs.fetchProjects()
})

onBeforeUnmount(() => {
  window.removeEventListener("keydown", onGlobalKeydown)
  window.removeEventListener("keydown", onCaptureKeydown, true)
  worker.dispose()
  autoSave.dispose()
})

// ── Mobile detection ──
const isMobile = ref(false)
onMounted(() => {
  isMobile.value = window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 768
})
const showMobileWelcome = ref(false)
onMounted(() => {
  if (!isMobile.value) return
  if (localStorage.getItem("cw_mobile_welcome_seen")) return
  setTimeout(() => { showMobileWelcome.value = true }, 1000)
})
function dismissMobileWelcome() {
  showMobileWelcome.value = false
  localStorage.setItem("cw_mobile_welcome_seen", "true")
}

// ── Selection stats ──
const selectionCharCount = ref(0)
const selectionWordCount = ref(0)
function updateSelectionStats() {
  const ta = document.querySelector("textarea") as HTMLTextAreaElement | null
  if (!ta) return
  const s = ta.selectionStart, e = ta.selectionEnd
  if (s !== e) {
    const sel = ta.value.slice(Math.min(s, e), Math.max(s, e))
    selectionCharCount.value = countChars(sel)
    selectionWordCount.value = countWords(sel)
  } else {
    selectionCharCount.value = 0
    selectionWordCount.value = 0
  }
}
onMounted(() => {
  document.addEventListener("selectionchange", updateSelectionStats)
})
onBeforeUnmount(() => {
  document.removeEventListener("selectionchange", updateSelectionStats)
})

const mobileBackground = computed(() => {
  if (unstylizedMode.value) return "#FFFFFF"
  return currentTheme.value.background
})
</script>

<template>
  <div
    class="w-full h-[100dvh] flex flex-col relative overflow-x-hidden transition-colors duration-500"
    :style="{ backgroundColor: mobileBackground, color: currentTheme.text }"
  >
    <!-- Top bar -->
    <header class="relative z-[60] flex items-center justify-between px-4 py-2" :style="{ color: currentTheme.text }">
      <div class="flex items-center gap-3">
        <span class="text-sm font-bold tracking-tight opacity-70">Clean Writer</span>
      </div>
      <div class="flex items-center gap-2">
        <span class="text-xs opacity-50">{{ wordCount }}w</span>
        <div class="relative">
          <button
            class="min-w-[44px] min-h-[44px] px-3 rounded-lg text-xs font-medium opacity-70 hover:opacity-100 transition-opacity"
            @click="showUserMenu = !showUserMenu"
          >
            {{ auth.user.value?.username || "User" }}
          </button>
          <div
            v-if="showUserMenu"
            class="absolute right-0 top-full mt-1 rounded-lg shadow-xl border p-2 min-w-[140px] z-[70]"
            :style="{ backgroundColor: currentTheme.background, borderColor: `${currentTheme.text}15`, color: currentTheme.text }"
          >
            <button class="w-full text-left px-3 py-2 text-sm rounded hover:opacity-80" @click="ui.toggleCustomizer()">Customize…</button>
            <div class="my-1 border-t" :style="{ borderColor: `${currentTheme.text}12` }" />
            <button class="w-full text-left px-3 py-2 text-sm rounded hover:opacity-80" @click="handleLogout">Sign out</button>
          </div>
        </div>
      </div>
    </header>

    <!-- Ribbon (mode rail) -->
    <Ribbon
      v-if="ui.state.showToolbar && !ui.state.sidebarOpen && !unstylizedMode && !ui.state.hidden.ribbon"
      :theme="currentTheme"
      :mode="ui.state.workstationMode"
      :mode-colors="modeColors"
      :subdued="ui.isNovel.value"
      @open-sidebar="ui.toggleSidebar()"
      @select-mode="selectMode"
    />

    <!-- Writing surface -->
    <main class="flex-1 relative overflow-hidden">
      <Typewriter
        v-if="viewMode === 'write'"
        :content="editor.state.content"
        :theme="currentTheme"
        :syntax-sets="syntaxSets"
        :highlight-config="effectiveHighlight"
        :font-size="fluidFontSize"
        :max-width="effectiveMaxWidth"
        :font-family="displayFontFamily"
        :song-mode="songMode"
        :song-data="songData"
        :rhyme-colors="effectiveRhymeColors"
        :show-syllable-annotations="showSyllableAnnotations"
        :focused-rhyme-key="focusedRhymeKey"
        :hovered-rhyme-key="hoveredRhymeKey"
        :disabled-rhyme-keys="disabledRhymeKeys"
        :letter-spacing="effectiveLetterSpacing"
        :line-height="effectiveLineHeight"
        :focus-mode="editor.state.focusMode"
        :focus-nav-state="focusNav.focusNavState.value"
        :is-mobile="isMobile"
        :code-mode="codeMode"
        :code-language="codeLanguage"
        :unstylized-mode="unstylizedMode"
        :show-char-counts="showCharCounts"
        @update:content="setContent"
        @focus-tap="focusNav.focusAtTextIndex"
      />
      <div
        v-else
        class="absolute inset-0 overflow-y-auto pt-[80px] pb-[120px] px-8 mx-auto"
        :style="{ maxWidth: `${effectiveMaxWidth}px`, fontFamily: displayFontFamily, fontSize: fluidFontSize, lineHeight: effectiveLineHeight }"
      >
        <pre class="whitespace-pre-wrap">{{ editor.state.content }}</pre>
      </div>
    </main>

    <!-- Toolbar -->
    <Toolbar
      v-if="ui.state.showToolbar"
      :theme="currentTheme"
      :view-mode="viewMode"
      :has-strikethroughs="hasStrikethroughs"
      :focus-mode="editor.state.focusMode"
      :unstylized-mode="unstylizedMode"
      :selection-char-count="selectionCharCount"
      :selection-word-count="selectionWordCount"
      :total-char-count="totalCharCount"
      :total-word-count="wordCount"
      :show-char-counts="showCharCounts"
      @toggle-view="viewMode = viewMode === 'write' ? 'preview' : 'write'"
      @strikethrough="handleStrikethrough"
      @clean-strikethroughs="setContent(removeStrikethroughBlocks(editor.state.content))"
      @export="handleExport"
      @clear="showClearDialog = true"
      @sample-text="showSampleDialog = true"
      @cycle-focus="cycleFocusMode"
      @toggle-unstylized="toggleUnstylized"
      @toggle-novel="toggleMode('novel')"
      @toggle-char-counts="showCharCounts = !showCharCounts"
      @toggle-toolbar="ui.toggleToolbar()"
    />

    <!-- Persistent show-UI handle when toolbar is hidden -->
    <button
      v-if="!ui.state.showToolbar"
      class="fixed bottom-3 right-3 z-[60] w-10 h-10 rounded-full flex items-center justify-center shadow-lg transition-all duration-200 hover:scale-110"
      :style="{ backgroundColor: currentTheme.text + '20', color: currentTheme.text, backdropFilter: 'blur(8px)' }"
      aria-label="Show toolbar (⌘⇧T)"
      title="Show toolbar — ⌘⇧T"
      @click="ui.toggleToolbar()"
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg>
    </button>

    <!-- Command Palette -->
    <CommandPalette
      :is-open="commandPaletteOpen"
      :commands="commandItems"
      :theme="currentTheme"
      @close="commandPaletteOpen = false"
    />

    <!-- Dialogs -->
    <ConfirmDialog
      :is-open="showClearDialog"
      :theme="currentTheme"
      title="Clear Page?"
      message="This will wipe the page clean. This action cannot be undone."
      confirm-label="CLEAR"
      @confirm="setContent(''); showClearDialog = false"
      @cancel="showClearDialog = false"
    />
    <ConfirmDialog
      :is-open="showSampleDialog"
      :theme="currentTheme"
      title="Load Sample Text?"
      message="This replaces your current writing with sample text."
      confirm-label="LOAD"
      @confirm="setContent(FRESH_LOAD_TEXT); showSampleDialog = false"
      @cancel="showSampleDialog = false"
    />

    <!-- Toast -->
    <Toast :model-value="toastVisible" :message="toastMessage" type="success" @update:model-value="toastVisible = $event" />

    <!-- Mobile welcome -->
    <MobileWelcome v-if="showMobileWelcome" :theme="currentTheme" @dismiss="dismissMobileWelcome" />

    <!-- Customizer -->
    <CustomizerPanel v-if="ui.state.customizerOpen" :theme="currentTheme" @close="ui.toggleCustomizer()" />
  </div>
</template>
