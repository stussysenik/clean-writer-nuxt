import type { RisoTheme, HighlightConfig, SyntaxSets, SongAnalysis } from "~/types"
import { isUrlToken, isNumberToken, isHashtagToken, normalizeTokenForSyntaxLookup } from "./syntaxPatterns"

export interface Segment {
  text: string
  color: string
  bold?: boolean
  dim?: boolean
}

type Mode = "syntax" | "song" | "code" | "unstylized"

/**
 * Build renderable segments for the backdrop layer.
 * Pure function: given content + analysis + theme, returns colored segments.
 */
export function buildSegments(
  content: string,
  mode: Mode,
  theme: RisoTheme,
  highlight: HighlightConfig,
  syntaxSets: SyntaxSets | null,
  song: SongAnalysis | null,
  focusRange: { start: number; end: number } | null = null,
): Segment[] {
  if (!content) return []

  if (mode === "unstylized") {
    return [{ text: content, color: theme.text }]
  }

  if (mode === "code") {
    // Code mode renders as a single block (shiki handles it in the component)
    return [{ text: content, color: theme.text }]
  }

  if (mode === "song" && song) {
    return buildSongSegments(content, song, theme, focusRange)
  }

  return buildSyntaxSegments(content, theme, highlight, syntaxSets, focusRange)
}

function inFocus(idx: number, len: number, focusRange: { start: number; end: number } | null): boolean {
  if (!focusRange) return true
  return idx >= focusRange.start && idx + len <= focusRange.end
}

function buildSyntaxSegments(
  content: string,
  theme: RisoTheme,
  highlight: HighlightConfig,
  syntaxSets: SyntaxSets | null,
  focusRange: { start: number; end: number } | null,
): Segment[] {
  const segments: Segment[] = []
  // Split preserving whitespace tokens
  const tokens = content.split(/(\s+)/)

  for (const token of tokens) {
    if (!token) continue
    if (/^\s+$/.test(token)) {
      segments.push({ text: token, color: theme.text })
      continue
    }

    const idx = content.indexOf(token) // approximate; fine for coloring
    const focused = inFocus(idx, token.length, focusRange)
    const color = wordColor(token, theme, highlight, syntaxSets)
    segments.push({
      text: token,
      color: color ?? theme.text,
      bold: !!color,
      dim: !focused,
    })
  }

  return segments
}

function wordColor(
  token: string,
  theme: RisoTheme,
  highlight: HighlightConfig,
  syntaxSets: SyntaxSets | null,
): string | null {
  const normalized = normalizeTokenForSyntaxLookup(token)
  if (!normalized) return null

  // Priority: url → hashtag → number → NLP
  if (isUrlToken(normalized)) {
    return highlight.urls ? theme.highlight.url : null
  }
  if (isHashtagToken(normalized)) {
    return highlight.hashtags ? theme.highlight.hashtag : null
  }
  if (isNumberToken(normalized) || (syntaxSets?.numbers.has(normalized))) {
    return highlight.numbers ? theme.highlight.number : null
  }

  if (syntaxSets) {
    if (syntaxSets.nouns.has(normalized) && highlight.nouns) return theme.highlight.noun
    if (syntaxSets.verbs.has(normalized) && highlight.verbs) return theme.highlight.verb
    if (syntaxSets.adjectives.has(normalized) && highlight.adjectives) return theme.highlight.adjective
    if (syntaxSets.adverbs.has(normalized) && highlight.adverbs) return theme.highlight.adverb
    if (syntaxSets.pronouns.has(normalized) && highlight.pronouns) return theme.highlight.pronoun
    if (syntaxSets.prepositions.has(normalized) && highlight.prepositions) return theme.highlight.preposition
    if (syntaxSets.conjunctions.has(normalized) && highlight.conjunctions) return theme.highlight.conjunction
    if (syntaxSets.articles.has(normalized) && highlight.articles) return theme.highlight.article
    if (syntaxSets.interjections.has(normalized) && highlight.interjections) return theme.highlight.interjection
  }

  return null
}

function buildSongSegments(
  content: string,
  song: SongAnalysis,
  theme: RisoTheme,
  focusRange: { start: number; end: number } | null,
): Segment[] {
  // Build a lookup: word text (lowercase) → rhyme color
  const rhymeColorByIndex = theme.rhymeColors || []
  const wordToColor = new Map<string, string>()
  for (const group of song.rhymeGroups) {
    const color = rhymeColorByIndex[group.colorIndex % rhymeColorByIndex.length]
    for (const w of group.words) wordToColor.set(w.toLowerCase(), color)
  }

  const segments: Segment[] = []
  const tokens = content.split(/(\s+)/)
  for (const token of tokens) {
    if (!token) continue
    if (/^\s+$/.test(token)) {
      segments.push({ text: token, color: theme.text })
      continue
    }
    const idx = content.indexOf(token)
    const focused = inFocus(idx, token.length, focusRange)
    const normalized = normalizeTokenForSyntaxLookup(token)
    const color = (normalized && wordToColor.get(normalized)) || null
    segments.push({ text: token, color: color ?? theme.text, bold: !!color, dim: !focused })
  }
  return segments
}
