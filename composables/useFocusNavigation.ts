import { ref, computed, watch } from "vue"
import type { FocusMode, FocusNavState, TextRange } from "~/types"
import { getBoundaries, findBoundaryIndexAtPosition, safeStrikethroughSplit } from "~/utils/textSegmentation"
import { applyStrikethrough } from "~/utils/strikethroughUtils"

export function useFocusNavigation(
  content: () => string,
  focusMode: () => FocusMode,
  setFocusMode: (m: FocusMode) => void,
  setContent: (s: string) => void,
) {
  const currentIndex = ref(-1)
  const isNavigating = ref(false)
  const lastWordRange = ref<TextRange | null>(null)
  const prevLen = ref(content().length)

  const boundaries = computed(() => getBoundaries(content(), focusMode()))

  // Snap focus to end on typing
  watch(() => content().length, (len) => {
    if (len > prevLen.value && isNavigating.value) {
      isNavigating.value = false
      currentIndex.value = boundaries.value.length - 1
    }
    prevLen.value = len
  })

  // Reset on mode change
  watch(focusMode, (m) => {
    if (m === "none") { isNavigating.value = false; currentIndex.value = -1; return }
    currentIndex.value = boundaries.value.length - 1
    isNavigating.value = false
  })

  function navigateLeft() {
    if (boundaries.value.length <= 1) return
    isNavigating.value = true
    currentIndex.value = Math.max(0, currentIndex.value - 1)
  }
  function navigateRight() {
    if (boundaries.value.length <= 1) return
    isNavigating.value = true
    currentIndex.value = Math.min(boundaries.value.length - 1, currentIndex.value + 1)
  }
  function navigateUp() {
    const m = focusMode()
    if (m === "paragraph") return
    const cur = boundaries.value[currentIndex.value]
    if (m === "word" && cur) lastWordRange.value = cur
    const next: FocusMode = m === "word" ? "sentence" : "paragraph"
    setFocusMode(next)
    if (cur) {
      const nb = getBoundaries(content(), next)
      const mid = (cur.start + cur.end) / 2
      const idx = nb.findIndex((b) => mid >= b.start && mid < b.end)
      currentIndex.value = idx >= 0 ? idx : nb.length - 1
    }
  }
  function navigateDown() {
    const m = focusMode()
    if (m === "word") return
    const next: FocusMode = m === "paragraph" ? "sentence" : "word"
    setFocusMode(next)
    if (next === "word" && lastWordRange.value) {
      const nb = getBoundaries(content(), "word")
      const savedMid = (lastWordRange.value.start + lastWordRange.value.end) / 2
      let best = nb.length - 1, bestDist = Infinity
      for (let i = 0; i < nb.length; i++) {
        const mid = (nb[i].start + nb[i].end) / 2
        const dist = Math.abs(mid - savedMid)
        if (dist < bestDist) { bestDist = dist; best = i }
      }
      currentIndex.value = best
    } else {
      const cur = boundaries.value[currentIndex.value]
      if (cur) {
        const nb = getBoundaries(content(), next)
        const idx = nb.findIndex((b) => b.start >= cur.start && b.start < cur.end)
        currentIndex.value = idx >= 0 ? idx : nb.length - 1
      }
    }
  }

  function handleFocusKeyDown(e: KeyboardEvent): boolean {
    if (focusMode() === "none") return false
    if (e.metaKey || e.ctrlKey || e.altKey) return false
    switch (e.key) {
      case "ArrowLeft": e.preventDefault(); navigateLeft(); return true
      case "ArrowRight": e.preventDefault(); navigateRight(); return true
      case "ArrowUp": e.preventDefault(); navigateUp(); return true
      case "ArrowDown": e.preventDefault(); navigateDown(); return true
      case "Escape": e.preventDefault(); setFocusMode("none"); return true
      default: return false
    }
  }

  function applyStrikethroughAtFocus() {
    const m = focusMode()
    if (m === "none" || currentIndex.value < 0) return
    const range = boundaries.value[currentIndex.value]
    if (!range) return
    const start = safeStrikethroughSplit(content(), range.start)
    const end = safeStrikethroughSplit(content(), range.end)
    setContent(applyStrikethrough(content(), start, end === start ? range.end : end))
  }

  function focusAtTextIndex(index: number) {
    if (focusMode() === "none" || boundaries.value.length === 0) return
    const clamped = Math.max(0, Math.min(content().length, index))
    const bIdx = findBoundaryIndexAtPosition(boundaries.value, clamped)
    if (bIdx < 0) return
    currentIndex.value = bIdx
    isNavigating.value = true
    const wb = getBoundaries(content(), "word")
    const wi = findBoundaryIndexAtPosition(wb, clamped)
    lastWordRange.value = wi >= 0 ? wb[wi] : null
  }

  const focusedRange = computed<TextRange | null>(() => {
    if (focusMode() === "none" || currentIndex.value < 0) return null
    return boundaries.value[currentIndex.value] ?? null
  })

  const focusNavState = computed<FocusNavState>(() => ({
    mode: focusMode(),
    focusedRange: focusedRange.value,
    lastFocusedWordRange: focusMode() !== "word" ? lastWordRange.value : null,
    isNavigating: isNavigating.value,
  }))

  return { focusNavState, handleFocusKeyDown, applyStrikethroughAtFocus, focusAtTextIndex }
}
