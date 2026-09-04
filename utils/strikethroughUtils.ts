/**
 * Utility functions for handling strikethrough markers in markdown text.
 * Handles merging adjacent/overlapping strikethrough ranges.
 */

const MARKER = "~~"
const MARKER_LENGTH = MARKER.length
const STRIKETHROUGH_BLOCK_REGEX = /~~(?:[^~]|~(?!~))+~~/g
const STRIKETHROUGH_BLOCK_TEST_REGEX = /~~(?:[^~]|~(?!~))+~~/

export function stripStrikethroughMarkers(text: string): string {
  return text.replace(/~~/g, "")
}

export function hasStrikethroughBlocks(text: string): boolean {
  return STRIKETHROUGH_BLOCK_TEST_REGEX.test(text)
}

export function removeStrikethroughBlocks(text: string): string {
  return text
    .replace(STRIKETHROUGH_BLOCK_REGEX, "")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n[ \t]+/g, "\n")
    .replace(/[ \t]+$/g, "")
}

function findStrikethroughRegion(content: string, position: number): { start: number; end: number } | null {
  const regex = /~~([^~]+)~~/g
  let match
  while ((match = regex.exec(content)) !== null) {
    const regionStart = match.index
    const regionEnd = match.index + match[0].length
    if (position >= regionStart && position <= regionEnd) return { start: regionStart, end: regionEnd }
  }
  return null
}

export function applyStrikethrough(content: string, selectionStart: number, selectionEnd: number): string {
  if (selectionStart === selectionEnd) return content
  const leftRegion = findStrikethroughRegion(content, selectionStart - 1)
  const rightRegion = findStrikethroughRegion(content, selectionEnd)
  const startRegion = findStrikethroughRegion(content, selectionStart)
  const endRegion = findStrikethroughRegion(content, selectionEnd - 1)

  let finalStart = selectionStart
  let finalEnd = selectionEnd
  if (leftRegion) finalStart = leftRegion.start
  if (startRegion && startRegion.start < finalStart) finalStart = startRegion.start
  if (rightRegion) finalEnd = rightRegion.end
  if (endRegion && endRegion.end > finalEnd) finalEnd = endRegion.end

  const textToWrap = content.substring(finalStart, finalEnd)
  const cleanText = stripStrikethroughMarkers(textToWrap)
  const before = content.substring(0, finalStart)
  const after = content.substring(finalEnd)
  return before + MARKER + cleanText + MARKER + after
}

export function isFullyStruckThrough(content: string, selectionStart: number, selectionEnd: number): boolean {
  const hasOpenMarker = content.substring(selectionStart - MARKER_LENGTH, selectionStart) === MARKER
  const hasCloseMarker = content.substring(selectionEnd, selectionEnd + MARKER_LENGTH) === MARKER
  if (!hasOpenMarker || !hasCloseMarker) return false
  const selectedText = content.substring(selectionStart, selectionEnd)
  return !selectedText.includes(MARKER)
}

export function removeStrikethrough(content: string, selectionStart: number, selectionEnd: number): string {
  const before = content.substring(0, selectionStart - MARKER_LENGTH)
  const selectedText = content.substring(selectionStart, selectionEnd)
  const after = content.substring(selectionEnd + MARKER_LENGTH)
  return before + selectedText + after
}
