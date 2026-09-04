import type { TextRange, FocusMode } from "~/types"

/**
 * Get word boundaries — non-whitespace runs.
 * Strikethrough `~~...~~` blocks are treated as atomic (single word).
 */
export function getWordBoundaries(content: string): TextRange[] {
  if (!content) return []
  const ranges: TextRange[] = []

  const strikeRanges: TextRange[] = []
  const strikePattern = /~~(?:[^~]|~(?!~))+~~/g
  let m: RegExpExecArray | null
  while ((m = strikePattern.exec(content)) !== null) {
    strikeRanges.push({ start: m.index, end: m.index + m[0].length })
  }

  let i = 0
  while (i < content.length) {
    if (/\s/.test(content[i])) { i++; continue }
    const strikeBlock = strikeRanges.find((r) => r.start === i)
    if (strikeBlock) {
      ranges.push({ start: strikeBlock.start, end: strikeBlock.end })
      i = strikeBlock.end
      continue
    }
    const insideStrike = strikeRanges.find((r) => i > r.start && i < r.end)
    if (insideStrike) { i = insideStrike.end; continue }
    const start = i
    while (i < content.length && !/\s/.test(content[i])) {
      const nextStrike = strikeRanges.find((r) => r.start === i)
      if (nextStrike) break
      i++
    }
    if (i > start) ranges.push({ start, end: i })
  }
  return ranges
}

export function getSentenceBoundaries(content: string): TextRange[] {
  if (!content) return []
  const ranges: TextRange[] = []
  const pattern = /[.!?]["'\)]*\s+/g
  let lastStart = 0
  let m: RegExpExecArray | null
  while ((m = pattern.exec(content)) !== null) {
    const sentenceEnd = m.index + m[0].length
    if (sentenceEnd <= content.length) {
      ranges.push({ start: lastStart, end: sentenceEnd })
      lastStart = sentenceEnd
    }
  }
  if (lastStart < content.length) ranges.push({ start: lastStart, end: content.length })
  return ranges
}

export function getParagraphBoundaries(content: string): TextRange[] {
  if (!content) return []
  const ranges: TextRange[] = []
  const pattern = /\n\n+/g
  let lastStart = 0
  let m: RegExpExecArray | null
  while ((m = pattern.exec(content)) !== null) {
    ranges.push({ start: lastStart, end: m.index + m[0].length })
    lastStart = m.index + m[0].length
  }
  if (lastStart < content.length) ranges.push({ start: lastStart, end: content.length })
  return ranges
}

export function getBoundaries(content: string, mode: FocusMode): TextRange[] {
  switch (mode) {
    case "word": return getWordBoundaries(content)
    case "sentence": return getSentenceBoundaries(content)
    case "paragraph": return getParagraphBoundaries(content)
    default: return []
  }
}

export function findBoundaryIndexAtPosition(boundaries: TextRange[], position: number): number {
  if (boundaries.length === 0) return -1
  const containingIndex = boundaries.findIndex((range, index) => {
    const isLast = index === boundaries.length - 1
    return position >= range.start && (position < range.end || (isLast && position <= range.end))
  })
  if (containingIndex >= 0) return containingIndex
  let nearestIndex = 0
  let nearestDistance = Infinity
  boundaries.forEach((range, index) => {
    const distance =
      position < range.start ? range.start - position : position > range.end ? position - range.end : 0
    if (distance < nearestDistance) { nearestDistance = distance; nearestIndex = index }
  })
  return nearestIndex
}

export function safeStrikethroughSplit(content: string, index: number): number {
  const strikePattern = /~~(?:[^~]|~(?!~))+~~/g
  let m: RegExpExecArray | null
  while ((m = strikePattern.exec(content)) !== null) {
    if (index > m.index && index < m.index + m[0].length) return m.index
  }
  return index
}
