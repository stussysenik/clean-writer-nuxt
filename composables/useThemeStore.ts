import { reactive, computed, watch } from "vue"
import type { RisoTheme, HighlightConfig, SavedCustomTheme, ColorEditTarget } from "~/types"
import { defaultHighlightConfig } from "~/types"
import { THEMES, ARCHIVED_THEMES, ALL_THEMES, getTheme } from "~/constants"

/** Fields pushed to /api/settings. Mirrors user_settings columns we own. */
type SettingsPatch = Partial<{
  themeId: string
  fontId: string
  fontSizeOffset: number
  lineHeight: number | null
  letterSpacing: number | null
  paragraphSpacing: number | null
  highlightConfig: HighlightConfig
  customThemes: SavedCustomTheme[]
  themeOverrides: Record<string, Record<string, string>>
}>

export type { SettingsPatch }

const STORAGE_KEY = "cw_state_v1"

interface ThemeState {
  themeId: string
  fontId: string
  fontSizeOffset: number
  lineHeight: number | null
  letterSpacing: number | null
  paragraphSpacing: number | null
  highlightConfig: HighlightConfig
  customThemes: SavedCustomTheme[]
  /** Per-theme color overrides: themeId -> { key -> hex } */
  themeOverrides: Record<string, Record<string, string>>
  /** Per-theme word visibility: themeId -> HighlightConfig */
  wordVisibility: Record<string, HighlightConfig>
}

function defaultState(): ThemeState {
  return {
    themeId: "syntax",
    fontId: "space-mono",
    fontSizeOffset: 0,
    lineHeight: null,
    letterSpacing: null,
    paragraphSpacing: null,
    highlightConfig: defaultHighlightConfig(),
    customThemes: [],
    themeOverrides: {},
    wordVisibility: {},
  }
}

function loadState(): ThemeState {
  const base = defaultState()
  if (typeof localStorage === "undefined") return base
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return base
    const parsed = JSON.parse(raw)
    return { ...base, ...parsed, highlightConfig: { ...base.highlightConfig, ...(parsed.highlightConfig || {}) } }
  } catch {
    return base
  }
}

const state = reactive<ThemeState>(loadState())

let saveTimer: ReturnType<typeof setTimeout> | null = null
function persist() {
  if (typeof localStorage === "undefined") return
  if (saveTimer) clearTimeout(saveTimer)
  saveTimer = setTimeout(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      themeId: state.themeId,
      fontId: state.fontId,
      fontSizeOffset: state.fontSizeOffset,
      lineHeight: state.lineHeight,
      letterSpacing: state.letterSpacing,
      paragraphSpacing: state.paragraphSpacing,
      highlightConfig: state.highlightConfig,
      customThemes: state.customThemes,
      themeOverrides: state.themeOverrides,
      wordVisibility: state.wordVisibility,
    }))
  }, 120)
}

// Persist on change
watch(state, persist, { deep: true })

// Mirror settings to the server so they follow the user. LocalStorage is the
// fast local cache; the server is source of truth once authenticated.
let syncEnabled = false
let pushTimer: ReturnType<typeof setTimeout> | null = null

function buildPatch(): SettingsPatch {
  return {
    themeId: state.themeId,
    fontId: state.fontId,
    fontSizeOffset: state.fontSizeOffset,
    lineHeight: state.lineHeight,
    letterSpacing: state.letterSpacing,
    paragraphSpacing: state.paragraphSpacing,
    highlightConfig: state.highlightConfig,
    customThemes: state.customThemes,
    themeOverrides: state.themeOverrides,
  }
}

export async function loadFromServer(): Promise<void> {
  try {
    const s = await $fetch<SettingsPatch>("/api/settings")
    if (!s) return
    if (s.themeId && ALL_THEMES.some((t) => t.id === s.themeId)) state.themeId = s.themeId
    if (s.fontId) state.fontId = s.fontId
    if (s.fontSizeOffset != null) state.fontSizeOffset = s.fontSizeOffset
    if (s.lineHeight != null) state.lineHeight = s.lineHeight
    if (s.letterSpacing != null) state.letterSpacing = s.letterSpacing
    if (s.paragraphSpacing != null) state.paragraphSpacing = s.paragraphSpacing
    if (s.highlightConfig) state.highlightConfig = { ...state.highlightConfig, ...s.highlightConfig }
    if (s.customThemes) state.customThemes = s.customThemes
    if (s.themeOverrides) state.themeOverrides = s.themeOverrides
  } catch {
    // Not authed / offline — keep local cache.
  }
}

function schedulePushToServer() {
  if (!syncEnabled || typeof localStorage === "undefined") return
  if (pushTimer) clearTimeout(pushTimer)
  pushTimer = setTimeout(() => {
    $fetch("/api/settings", { method: "PUT", body: buildPatch() }).catch(() => {})
  }, 250)
}

export function enableServerSync() {
  syncEnabled = true
}

export function disableServerSync() {
  syncEnabled = false
  if (pushTimer) clearTimeout(pushTimer)
}

watch(state, schedulePushToServer, { deep: true })

export function useThemeStore() {
  const currentTheme = computed<RisoTheme>(() => {
    const base = getTheme(state.themeId)
    const overrides = state.themeOverrides[state.themeId] || {}
    const visibility = state.wordVisibility[state.themeId]

    // Apply highlight overrides
    const highlight = { ...base.highlight }
    for (const [k, v] of Object.entries(overrides)) {
      if (k in highlight) (highlight as any)[k] = v
    }

    // Apply rhyme color overrides (stored as "rhyme_0", "rhyme_1", ...)
    let rhymeColors = base.rhymeColors ? [...base.rhymeColors] : undefined
    if (rhymeColors) {
      for (const [k, v] of Object.entries(overrides)) {
        if (k.startsWith("rhyme_")) {
          const idx = parseInt(k.slice(6), 10)
          if (!isNaN(idx) && idx < rhymeColors.length) rhymeColors[idx] = v
        }
      }
    }

    return {
      ...base,
      highlight,
      rhymeColors,
      ...(overrides.background ? { background: overrides.background } : {}),
      ...(overrides.text ? { text: overrides.text } : {}),
      ...(overrides.cursor ? { cursor: overrides.cursor } : {}),
      ...(overrides.selection ? { selection: overrides.selection } : {}),
      ...(overrides.accent ? { accent: overrides.accent } : {}),
      ...(overrides.strikethrough ? { strikethrough: overrides.strikethrough } : {}),
      ...(visibility ? { wordVisibility: visibility } : {}),
    }
  })

  const effectiveHighlight = computed(() => {
    const visibility = state.wordVisibility[state.themeId] || state.highlightConfig
    return visibility
  })

  function setTheme(id: string) {
    if (ALL_THEMES.some((t) => t.id === id) || state.customThemes.some((t) => t.id === id)) {
      state.themeId = id
    }
  }

  function setFont(id: string) { state.fontId = id }
  function setFontSizeOffset(px: number) { state.fontSizeOffset = Math.max(-4, Math.min(8, px)) }
  function setLineHeight(v: number | null) { state.lineHeight = v }
  function setLetterSpacing(v: number | null) { state.letterSpacing = v }
  function setParagraphSpacing(v: number | null) { state.paragraphSpacing = v }

  function toggleWordType(key: keyof HighlightConfig) {
    const cfg = state.highlightConfig
    state.highlightConfig = { ...cfg, [key]: !cfg[key] }
  }

  function setWordVisibilityForTheme(themeId: string, config: HighlightConfig) {
    state.wordVisibility = { ...state.wordVisibility, [themeId]: config }
  }

  /** Edit a single color on the current theme */
  function setColor(target: ColorEditTarget, hex: string) {
    const tid = state.themeId
    const overrides = { ...(state.themeOverrides[tid] || {}) }
    if (target.type === "syntax") {
      overrides[target.key] = hex
    } else if (target.type === "rhyme") {
      overrides[`rhyme_${target.index}`] = hex
    } else if (target.type === "editor") {
      overrides[target.key] = hex
    }
    state.themeOverrides = { ...state.themeOverrides, [tid]: overrides }
  }

  function resetColor(target: ColorEditTarget) {
    const tid = state.themeId
    const overrides = { ...(state.themeOverrides[tid] || {}) }
    if (target.type === "syntax") delete overrides[target.key]
    else if (target.type === "rhyme") delete overrides[`rhyme_${target.index}`]
    else if (target.type === "editor") delete overrides[target.key]
    state.themeOverrides = { ...state.themeOverrides, [tid]: overrides }
  }

  function resetAllOverrides() {
    const tid = state.themeId
    const overrides = { ...state.themeOverrides }
    delete overrides[tid]
    state.themeOverrides = overrides
  }

  function isOverridden(target: ColorEditTarget): boolean {
    const o = state.themeOverrides[state.themeId]
    if (!o) return false
    if (target.type === "syntax") return target.key in o
    if (target.type === "rhyme") return `rhyme_${target.index}` in o
    if (target.type === "editor") return target.key in o
    return false
  }

  /** Save current theme (with overrides) as a new custom theme */
  function saveCustomTheme(name: string): SavedCustomTheme {
    const theme = currentTheme.value
    const id = `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
    const saved: SavedCustomTheme = {
      id,
      name,
      theme: { ...theme, id, name },
      rhymeColors: theme.rhymeColors ? [...theme.rhymeColors] : undefined,
      createdAt: Date.now(),
    }
    state.customThemes = [...state.customThemes, saved]
    return saved
  }

  function deleteCustomTheme(id: string) {
    state.customThemes = state.customThemes.filter((t) => t.id !== id)
    if (state.themeId === id) state.themeId = "syntax"
  }

  function loadCustomTheme(id: string) {
    if (state.customThemes.some((t) => t.id === id)) state.themeId = id
  }

  const allThemes = computed(() => [...THEMES, ...state.customThemes.map((c) => c.theme)])
  const customThemes = computed(() => state.customThemes)

  return {
    state,
    currentTheme,
    effectiveHighlight,
    allThemes,
    customThemes,
    archivedThemes: ARCHIVED_THEMES,
    setTheme,
    setFont,
    setFontSizeOffset,
    setLineHeight,
    setLetterSpacing,
    setParagraphSpacing,
    toggleWordType,
    setWordVisibilityForTheme,
    setColor,
    resetColor,
    resetAllOverrides,
    isOverridden,
    saveCustomTheme,
    deleteCustomTheme,
    loadCustomTheme,
  }
}
