import { reactive, computed } from "vue"
import type { SyntaxAnalysis, SongAnalysis, FocusMode, FocusNavState, CursorStats } from "~/types"
import { FRESH_LOAD_TEXT } from "~/constants"
import { getStatsAtCursor } from "~/services/textStatsService"

interface EditorState {
  content: string
  syntax: SyntaxAnalysis | null
  song: SongAnalysis | null
  focusMode: FocusMode
  focusNav: FocusNavState
  /** editor mode: syntax highlighting, song/rhyme, or code */
  editorMode: "syntax" | "song" | "code"
  unstylized: boolean
  /** cursor + selection */
  cursorPos: number
  selStart: number
  selEnd: number
  lastEditedAt: number
}

const state = reactive<EditorState>({
  content: FRESH_LOAD_TEXT,
  syntax: null,
  song: null,
  focusMode: "none",
  focusNav: { mode: "none", focusedRange: null, lastFocusedWordRange: null, isNavigating: false },
  editorMode: "syntax",
  unstylized: false,
  cursorPos: 0,
  selStart: 0,
  selEnd: 0,
  lastEditedAt: Date.now(),
})

export function useEditorStore() {
  const cursorStats = computed<CursorStats>(() =>
    getStatsAtCursor(state.content, state.cursorPos, state.selStart, state.selEnd),
  )

  const wordCount = computed(() => cursorStats.value.document.words)
  const charCount = computed(() => cursorStats.value.document.chars)
  const readingTimeMs = computed(() => cursorStats.value.document.readingTimeMs)

  function setContent(content: string) {
    state.content = content
    state.lastEditedAt = Date.now()
  }

  function updateCursor(pos: number, selStart: number, selEnd: number) {
    state.cursorPos = pos
    state.selStart = selStart
    state.selEnd = selEnd
  }

  function setSyntax(syntax: SyntaxAnalysis | null) {
    state.syntax = syntax
  }

  function setSong(song: SongAnalysis | null) {
    state.song = song
  }

  function setFocusMode(mode: FocusMode) {
    state.focusMode = mode
    state.focusNav.mode = mode
    if (mode === "none") state.focusNav.focusedRange = null
  }

  function setEditorMode(mode: "syntax" | "song" | "code") {
    state.editorMode = mode
  }

  function toggleUnstylized() {
    state.unstylized = !state.unstylized
  }

  function setFocusedRange(start: number, end: number) {
    state.focusNav.focusedRange = { start, end }
  }

  return {
    state,
    cursorStats,
    wordCount,
    charCount,
    readingTimeMs,
    setContent,
    updateCursor,
    setSyntax,
    setSong,
    setFocusMode,
    setEditorMode,
    toggleUnstylized,
    setFocusedRange,
  }
}
