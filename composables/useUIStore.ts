import { reactive, computed } from "vue"
import type { WorkstationMode, ViewMode, HiddenUISections } from "~/types"
import { defaultHiddenUISections } from "~/types"

interface UIState {
  workstationMode: WorkstationMode
  viewMode: ViewMode
  sidebarOpen: boolean
  syntaxPanelOpen: boolean
  customizerOpen: boolean
  commandPaletteOpen: boolean
  devPanelOpen: boolean
  mobileWelcomeDismissed: boolean
  hidden: HiddenUISections
  /** Master toolbar/ribbon visibility */
  showToolbar: boolean
  /** Per-mode settings: color/maxWidth/lineHeight overrides */
  modeSettings: Record<WorkstationMode, { color: string | null; maxWidth: number | null; lineHeight: number | null }>
}

const state = reactive<UIState>({
  workstationMode: "write",
  viewMode: "write",
  sidebarOpen: false,
  syntaxPanelOpen: false,
  customizerOpen: false,
  commandPaletteOpen: false,
  devPanelOpen: false,
  mobileWelcomeDismissed: false,
  hidden: defaultHiddenUISections(),
  showToolbar: true,
  modeSettings: {
    write: { color: null, maxWidth: null, lineHeight: null },
    journal: { color: null, maxWidth: null, lineHeight: null },
    novel: { color: null, maxWidth: null, lineHeight: null },
  },
})

export function useUIStore() {
  const isWrite = computed(() => state.workstationMode === "write")
  const isJournal = computed(() => state.workstationMode === "journal")
  const isNovel = computed(() => state.workstationMode === "novel")

  function setWorkstationMode(mode: WorkstationMode) {
    state.workstationMode = mode
    if (mode === "novel") {
      // Novel is distraction-free: hide chrome
      state.sidebarOpen = false
      state.syntaxPanelOpen = false
    }
  }

  function toggleSidebar() { state.sidebarOpen = !state.sidebarOpen }
  function toggleSyntaxPanel() { state.syntaxPanelOpen = !state.syntaxPanelOpen }
  function toggleCustomizer() { state.customizerOpen = !state.customizerOpen }
  function toggleCommandPalette() { state.commandPaletteOpen = !state.commandPaletteOpen }
  function toggleDevPanel() { state.devPanelOpen = !state.devPanelOpen }
  function toggleToolbar() { state.showToolbar = !state.showToolbar }

  function setModeSetting(
    mode: WorkstationMode,
    key: "color" | "maxWidth" | "lineHeight",
    value: string | number | null,
  ) {
    state.modeSettings[mode] = { ...state.modeSettings[mode], [key]: value }
  }

  function toggleHidden(section: keyof HiddenUISections) {
    state.hidden = { ...state.hidden, [section]: !state.hidden[section] }
  }

  return {
    state,
    isWrite,
    isJournal,
    isNovel,
    setWorkstationMode,
    toggleSidebar,
    toggleSyntaxPanel,
    toggleCustomizer,
    toggleCommandPalette,
    toggleDevPanel,
    toggleToolbar,
    setModeSetting,
    toggleHidden,
  }
}
