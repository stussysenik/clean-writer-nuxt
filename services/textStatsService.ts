import type { TextStats, CursorStats } from "~/types"
import { countWords } from "./localSyntaxService"
import { getSentenceBoundaries, getParagraphBoundaries } from "~/utils/textSegmentation"
import { graphemeLength } from "~/utils/graphemeUtils"

export const countChars = (text: string): number => (text ? graphemeLength(text) : 0)

const CJK_PATTERN = /[一-鿿㐀-䶿豈-﫿぀-ゟ゠-ヿ가-힯ᄀ-ᇿ]/g

function getCjkRatio(text: string): number {
  if (!text) return 0
  const cjkMatches = text.match(CJK_PATTERN)
  const cjkCount = cjkMatches ? cjkMatches.length : 0
  const totalChars = countChars(text)
  if (totalChars === 0) return 0
  return cjkCount / totalChars
}

export function getReadingTime(wordCount: number, charCount: number, cjkRatio: number): number {
  const englishMs = (wordCount / 200) * 60_000
  const cjkMs = (charCount / 400) * 60_000
  return Math.round(englishMs * (1 - cjkRatio) + cjkMs * cjkRatio)
}

export function getStatsForText(text: string): TextStats {
  if (!text) return { chars: 0, words: 0, sentences: 0, paragraphs: 0, readingTimeMs: 0 }
  const chars = countChars(text)
  const words = countWords(text)
  const sentences = getSentenceBoundaries(text).length
  const paragraphs = getParagraphBoundaries(text).filter(
    (p) => text.slice(p.start, p.end).trim().length > 0,
  ).length
  const cjkRatio = getCjkRatio(text)
  const readingTimeMs = getReadingTime(words, chars, cjkRatio)
  return { chars, words, sentences, paragraphs, readingTimeMs }
}

export function getStatsAtCursor(
  content: string,
  cursorPos: number,
  selStart?: number,
  selEnd?: number,
): CursorStats {
  const documentStats = getStatsForText(content)

  const sentenceBounds = getSentenceBoundaries(content)
  const sentenceRange =
    sentenceBounds.find((r) => cursorPos >= r.start && cursorPos <= r.end) ??
    sentenceBounds[sentenceBounds.length - 1] ?? { start: 0, end: content.length }
  const sentenceStats = getStatsForText(content.slice(sentenceRange.start, sentenceRange.end))

  const paragraphBounds = getParagraphBoundaries(content)
  const paragraphRange =
    paragraphBounds.find((r) => cursorPos >= r.start && cursorPos <= r.end) ??
    paragraphBounds[paragraphBounds.length - 1] ?? { start: 0, end: content.length }
  const paragraphStats = getStatsForText(content.slice(paragraphRange.start, paragraphRange.end))

  let selection: TextStats | undefined
  if (selStart !== undefined && selEnd !== undefined && selStart !== selEnd) {
    const selText = content.slice(Math.min(selStart, selEnd), Math.max(selStart, selEnd))
    selection = getStatsForText(selText)
  }

  return { sentence: sentenceStats, paragraph: paragraphStats, document: documentStats, selection, lastEditedAt: Date.now() }
}

export function getPerParagraphStats(content: string): TextStats[] {
  if (!content) return []
  return getParagraphBoundaries(content)
    .map((p) => getStatsForText(content.slice(p.start, p.end)))
    .filter((s) => s.chars > 0)
}
