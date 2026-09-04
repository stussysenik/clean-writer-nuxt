import nlp from "compromise"
import type { SyntaxAnalysis, SyntaxSets, LanguageMode } from "~/types"
import {
  HASHTAG_MATCH_REGEX,
  URL_MATCH_REGEX,
  countPatternMatches,
  extractHashtags,
  extractNumbers,
  extractUrls,
  isHashtagToken,
  isNumberToken,
  normalizeApostrophes,
  normalizeTokenForSyntaxLookup,
} from "~/utils/syntaxPatterns"

/**
 * Centralized word counting with CJK + emoji support.
 */
export function countWords(content: string, languageMode?: LanguageMode): number {
  if (!content.trim()) return 0

  if (languageMode === "phrase-grouping" && typeof Intl !== "undefined" && "Segmenter" in Intl) {
    try {
      const segmenter = new Intl.Segmenter("zh-Hant", { granularity: "word" })
      return Array.from(segmenter.segment(content.trim())).filter((s) => s.isWordLike).length
    } catch { /* fall through */ }
  }

  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    try {
      const segmenter = new Intl.Segmenter(undefined, { granularity: "word" })
      return Array.from(segmenter.segment(content.trim())).filter((s) => s.isWordLike).length
    } catch { /* fall through */ }
  }

  const text = content.trim()
  let count = 0
  const cjkPattern = /[一-鿿㐀-䶿豈-﫿]/g
  const kanaPattern = /[぀-ゟ゠-ヿ]/g
  const koreanPattern = /[가-힯ᄀ-ᇿ]/g
  const emojiPattern = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu

  count += (text.match(cjkPattern) || []).length
  count += (text.match(kanaPattern) || []).length
  count += (text.match(koreanPattern) || []).length
  count += (text.match(emojiPattern) || []).length

  const westernText = text
    .replace(cjkPattern, " ")
    .replace(kanaPattern, " ")
    .replace(koreanPattern, " ")
    .replace(emojiPattern, " ")
    .trim()
  if (westernText) count += westernText.split(/\s+/).filter(Boolean).length

  return count
}

export function getWordTypeCounts(syntaxData: SyntaxAnalysis): Record<string, number> {
  return {
    nouns: syntaxData.nouns.length,
    verbs: syntaxData.verbs.length,
    adjectives: syntaxData.adjectives.length,
    adverbs: syntaxData.adverbs.length,
    pronouns: syntaxData.pronouns.length,
    prepositions: syntaxData.prepositions.length,
    conjunctions: syntaxData.conjunctions.length,
    articles: syntaxData.articles.length,
    interjections: syntaxData.interjections.length,
    urls: syntaxData.urls.length,
    numbers: syntaxData.numbers.length,
    hashtags: syntaxData.hashtags.length,
  }
}

export function stripMarkdownStructure(content: string): {
  strippedContent: string
  headingWordCount: number
  todoCount: number
  todoDoneCount: number
} {
  const lines = content.split("\n")
  const outputLines: string[] = []
  let headingWordCount = 0
  let todoCount = 0
  let todoDoneCount = 0

  for (const line of lines) {
    const headingMatch = line.match(/^#{1,4}\s(.+)$/)
    if (headingMatch) {
      headingWordCount += headingMatch[1].trim().split(/\s+/).filter(Boolean).length
      outputLines.push("")
      continue
    }
    const todoMatch = line.match(/^- \[([ xX])\] ?(.*)$/)
    if (todoMatch) {
      todoCount++
      if (todoMatch[1].toLowerCase() === "x") todoDoneCount++
      outputLines.push(todoMatch[2])
      continue
    }
    outputLines.push(line)
  }

  return {
    strippedContent: outputLines.join("\n"),
    headingWordCount,
    todoCount,
    todoDoneCount,
  }
}

export function getWordTypeOccurrences(
  content: string,
  syntaxSets: SyntaxSets,
): Record<string, number> {
  const counts: Record<string, number> = {
    nouns: 0, verbs: 0, adjectives: 0, adverbs: 0, pronouns: 0,
    prepositions: 0, conjunctions: 0, articles: 0, interjections: 0,
    urls: 0, numbers: 0, hashtags: 0,
  }
  if (!content.trim()) return counts

  const { strippedContent } = stripMarkdownStructure(content)
  const textToAnalyze = strippedContent

  counts.urls = countPatternMatches(textToAnalyze, URL_MATCH_REGEX)
  counts.hashtags = countPatternMatches(textToAnalyze, HASHTAG_MATCH_REGEX)

  const normalizedTokens = textToAnalyze
    .trim()
    .split(/\s+/)
    .map((token) => normalizeTokenForSyntaxLookup(token))
    .filter((token) => token.length > 0)

  const urlTokenSet = new Set<string>(extractUrls(content))

  for (const word of normalizedTokens) {
    if (urlTokenSet.has(word)) continue
    else if (isHashtagToken(word)) continue
    else if (syntaxSets.numbers.has(word) || isNumberToken(word)) counts.numbers++
    else if (syntaxSets.articles.has(word)) counts.articles++
    else if (syntaxSets.interjections.has(word)) counts.interjections++
    else if (syntaxSets.prepositions.has(word)) counts.prepositions++
    else if (syntaxSets.conjunctions.has(word)) counts.conjunctions++
    else if (syntaxSets.pronouns.has(word)) counts.pronouns++
    else if (syntaxSets.nouns.has(word)) counts.nouns++
    else if (syntaxSets.verbs.has(word)) counts.verbs++
    else if (syntaxSets.adjectives.has(word)) counts.adjectives++
    else if (syntaxSets.adverbs.has(word)) counts.adverbs++
  }

  return counts
}

// ── Static word lists (high-accuracy detection) ──

const ARTICLES = ["a", "an", "the"]

const PREPOSITIONS = [
  "in","on","at","to","for","with","by","from","up","about","into","over","after",
  "under","between","through","during","before","behind","above","below","across",
  "against","along","among","around","beside","beyond","despite","down","except",
  "inside","near","off","onto","outside","past","since","toward","towards",
  "underneath","until","upon","within","without",
]

const INTERJECTIONS = [
  "wow","oh","ah","oops","ouch","yay","hey","hmm","ugh","phew","alas","bravo",
  "hurray","hooray","yikes","ooh","aha","ahem","aww","bah","boo","duh","eek",
  "gee","geez","gosh","ha","haha","huh","hurrah","jeez","meh","nah","nope","okay",
  "ok","ow","psst","shh","shush","tsk","uh","um","whoa","whoops","yep","yes",
  "yeah","yup","yo","hello",
]

const CONTRACTIONS: Record<string, { types: (keyof SyntaxAnalysis)[] }> = {
  "i'm": { types: ["pronouns", "verbs"] },
  "you're": { types: ["pronouns", "verbs"] },
  "he's": { types: ["pronouns", "verbs"] },
  "she's": { types: ["pronouns", "verbs"] },
  "it's": { types: ["pronouns", "verbs"] },
  "we're": { types: ["pronouns", "verbs"] },
  "they're": { types: ["pronouns", "verbs"] },
  "i've": { types: ["pronouns", "verbs"] },
  "you've": { types: ["pronouns", "verbs"] },
  "we've": { types: ["pronouns", "verbs"] },
  "they've": { types: ["pronouns", "verbs"] },
  "i'll": { types: ["pronouns", "verbs"] },
  "you'll": { types: ["pronouns", "verbs"] },
  "he'll": { types: ["pronouns", "verbs"] },
  "she'll": { types: ["pronouns", "verbs"] },
  "it'll": { types: ["pronouns", "verbs"] },
  "we'll": { types: ["pronouns", "verbs"] },
  "they'll": { types: ["pronouns", "verbs"] },
  "i'd": { types: ["pronouns", "verbs"] },
  "you'd": { types: ["pronouns", "verbs"] },
  "he'd": { types: ["pronouns", "verbs"] },
  "she'd": { types: ["pronouns", "verbs"] },
  "it'd": { types: ["pronouns", "verbs"] },
  "we'd": { types: ["pronouns", "verbs"] },
  "they'd": { types: ["pronouns", "verbs"] },
  "where's": { types: ["adverbs", "verbs"] },
  "what's": { types: ["pronouns", "verbs"] },
  "who's": { types: ["pronouns", "verbs"] },
  "that's": { types: ["pronouns", "verbs"] },
  "there's": { types: ["adverbs", "verbs"] },
  "here's": { types: ["adverbs", "verbs"] },
  "how's": { types: ["adverbs", "verbs"] },
  "when's": { types: ["adverbs", "verbs"] },
  "why's": { types: ["adverbs", "verbs"] },
  "let's": { types: ["verbs", "pronouns"] },
  "don't": { types: ["verbs", "adverbs"] },
  "doesn't": { types: ["verbs", "adverbs"] },
  "didn't": { types: ["verbs", "adverbs"] },
  "won't": { types: ["verbs", "adverbs"] },
  "wouldn't": { types: ["verbs", "adverbs"] },
  "can't": { types: ["verbs", "adverbs"] },
  "couldn't": { types: ["verbs", "adverbs"] },
  "shouldn't": { types: ["verbs", "adverbs"] },
  "isn't": { types: ["verbs", "adverbs"] },
  "aren't": { types: ["verbs", "adverbs"] },
  "wasn't": { types: ["verbs", "adverbs"] },
  "weren't": { types: ["verbs", "adverbs"] },
  "hasn't": { types: ["verbs", "adverbs"] },
  "haven't": { types: ["verbs", "adverbs"] },
  "hadn't": { types: ["verbs", "adverbs"] },
  "mustn't": { types: ["verbs", "adverbs"] },
  "needn't": { types: ["verbs", "adverbs"] },
  "shan't": { types: ["verbs", "adverbs"] },
  "mightn't": { types: ["verbs", "adverbs"] },
  "ain't": { types: ["verbs", "adverbs"] },
}

function extractContractions(text: string, result: SyntaxAnalysis): void {
  const normalizedText = normalizeApostrophes(text.toLowerCase())
  for (const [contraction, info] of Object.entries(CONTRACTIONS)) {
    const escaped = contraction.replace("'", "['']")
    const regex = new RegExp(`\\b${escaped}\\b`, "gi")
    if (regex.test(normalizedText)) {
      const primaryType = info.types[0]
      if (!result[primaryType].includes(contraction)) result[primaryType].push(contraction)
    }
  }
}

export function analyzeSyntax(text: string): SyntaxAnalysis {
  if (!text.trim()) {
    return {
      nouns: [], pronouns: [], verbs: [], adjectives: [], adverbs: [],
      prepositions: [], conjunctions: [], articles: [], interjections: [],
      urls: [], numbers: [], hashtags: [],
    }
  }

  const urls = extractUrls(text)
  const numbers = extractNumbers(text)
  const hashtags = extractHashtags(text)

  const doc = nlp(text)

  const getUniqueWords = (tag: string): string[] => {
    const words = doc.match(tag).out("array")
    return Array.from(
      new Set(
        (words as string[]).map((w: string) => normalizeTokenForSyntaxLookup(w)).filter((w: string) => w.length > 0),
      ),
    )
  }

  const extractArticles = (t: string): string[] => {
    const words = t.split(/\s+/).map((w) => normalizeTokenForSyntaxLookup(w)).filter((w) => w.length > 0)
    return Array.from(new Set(words.filter((w) => ARTICLES.includes(w))))
  }

  const extractPrepositions = (t: string): string[] => {
    const nlpPreps = getUniqueWords("#Preposition")
    const words = t.split(/\s+/).map((w) => normalizeTokenForSyntaxLookup(w)).filter((w) => w.length > 0)
    const staticPreps = words.filter((w) => PREPOSITIONS.includes(w))
    return Array.from(new Set([...nlpPreps, ...staticPreps]))
  }

  const extractInterjections = (t: string): string[] => {
    const normalizedWords = t.split(/\s+/).map((w) => normalizeTokenForSyntaxLookup(w)).filter((w) => w.length > 0)
    const wordSet = new Set(normalizedWords)
    return Array.from(new Set(INTERJECTIONS.filter((i) => wordSet.has(i))))
  }

  const result: SyntaxAnalysis = {
    nouns: getUniqueWords("#Noun"),
    pronouns: getUniqueWords("#Pronoun"),
    verbs: getUniqueWords("#Verb"),
    adjectives: getUniqueWords("#Adjective"),
    adverbs: getUniqueWords("#Adverb"),
    prepositions: extractPrepositions(text),
    conjunctions: getUniqueWords("#Conjunction"),
    articles: extractArticles(text),
    interjections: extractInterjections(text),
    urls, numbers, hashtags,
  }

  extractContractions(text, result)
  return result
}
