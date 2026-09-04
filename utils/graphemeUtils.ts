/**
 * Grapheme-aware cursor utilities.
 *
 * JavaScript strings count UTF-16 code units, but visual characters
 * (grapheme clusters) can span multiple code units:
 *   - 💎 (U+1F48E) = 2 code units, 1 grapheme
 *   - 👨‍👩‍👧 = 8 code units, 1 grapheme
 *   - 🏳️‍🌈 = 6 code units, 1 grapheme
 *
 * These utilities bridge the gap between UTF-16 indices (used by
 * textarea.selectionStart) and visual character positions.
 */

const segmenter =
  typeof Intl !== "undefined" && "Segmenter" in Intl
    ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
    : null

/** Count visual characters (grapheme clusters) in a string */
export function graphemeLength(text: string): number {
  if (segmenter) {
    let count = 0
    for (const _ of segmenter.segment(text)) count++
    return count
  }
  // Fallback: array spread handles surrogate pairs
  return [...text].length
}

/** Count graphemes up to a UTF-16 code unit index */
export function graphemeCountUpTo(text: string, codeUnitIndex: number): number {
  return graphemeLength(text.slice(0, codeUnitIndex))
}

/** Convert a grapheme index to a UTF-16 code unit index */
export function graphemeToCodeUnit(text: string, graphemeIndex: number): number {
  if (segmenter) {
    let count = 0
    for (const { index } of segmenter.segment(text)) {
      if (count === graphemeIndex) return index
      count++
    }
    return text.length
  }
  // Fallback: array spread splits surrogates; walk code units
  const chars = [...text]
  if (graphemeIndex >= chars.length) return text.length
  let codeUnits = 0
  for (let i = 0; i < graphemeIndex; i++) codeUnits += chars[i].length
  return codeUnits
}

/**
 * Get the current line text and column at a given cursor position,
 * accounting for soft wrapping in a textarea (mirror div technique).
 */
export function getCursorMetrics(textarea: HTMLTextAreaElement): {
  line: number
  cursorY: number
  lineText: string
  cursorXInLine: number
} {
  const pos = textarea.selectionStart
  const text = textarea.value
  const computed = getComputedStyle(textarea)

  const mirror = document.createElement("div")
  mirror.style.cssText = `
    position: absolute;
    visibility: hidden;
    pointer-events: none;
    white-space: pre-wrap;
    word-wrap: break-word;
    overflow-wrap: break-word;
    width: ${textarea.clientWidth}px;
    font-family: ${computed.fontFamily};
    font-size: ${computed.fontSize};
    line-height: ${computed.lineHeight};
    letter-spacing: ${computed.letterSpacing};
    padding-left: ${computed.paddingLeft};
    padding-right: ${computed.paddingRight};
    padding-top: 0;
    border: none;
    box-sizing: border-box;
  `

  const beforeCursor = document.createTextNode(text.slice(0, pos))
  const marker = document.createElement("span")
  marker.textContent = "​"
  marker.style.display = "inline"
  const afterCursor = document.createTextNode(text.slice(pos))

  mirror.appendChild(beforeCursor)
  mirror.appendChild(marker)
  mirror.appendChild(afterCursor)
  document.body.appendChild(mirror)

  const markerTop = marker.offsetTop
  const markerLeft = marker.offsetLeft
  const lineHeightPx = parseFloat(computed.lineHeight) || parseFloat(computed.fontSize) * 1.625
  const line = Math.round(markerTop / lineHeightPx)
  const cursorY = markerTop
  const cursorXInLine = markerLeft - parseFloat(computed.paddingLeft)

  const lines = text.split("\n")
  let charCount = 0
  let lineText = ""
  for (const l of lines) {
    if (charCount + l.length >= pos) { lineText = l; break }
    charCount += l.length + 1
  }

  document.body.removeChild(mirror)
  return { line, cursorY, lineText, cursorXInLine }
}

/**
 * Measure the pixel width of a string using a canvas context.
 */
let measureCanvas: HTMLCanvasElement | null = null

export function measureTextWidth(text: string, font: string, letterSpacing?: string): number {
  if (!measureCanvas) measureCanvas = document.createElement("canvas")
  const ctx = measureCanvas.getContext("2d")!
  ctx.font = font
  let width = ctx.measureText(text).width
  if (letterSpacing) {
    const spacing = parseFloat(letterSpacing)
    if (!isNaN(spacing) && spacing !== 0) width += spacing * graphemeLength(text)
  }
  return width
}
