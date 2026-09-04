export type SyntaxType =
  | "noun" | "pronoun" | "verb" | "adjective" | "adverb"
  | "preposition" | "conjunction" | "article" | "interjection"
  | "url" | "number" | "hashtag"

export interface SyntaxAnalysis {
  nouns: string[]
  pronouns: string[]
  verbs: string[]
  adjectives: string[]
  adverbs: string[]
  prepositions: string[]
  conjunctions: string[]
  articles: string[]
  interjections: string[]
  urls: string[]
  numbers: string[]
  hashtags: string[]
}

export interface SyntaxSets {
  nouns: Set<string>
  pronouns: Set<string>
  verbs: Set<string>
  adjectives: Set<string>
  adverbs: Set<string>
  prepositions: Set<string>
  conjunctions: Set<string>
  articles: Set<string>
  interjections: Set<string>
  urls: Set<string>
  numbers: Set<string>
  hashtags: Set<string>
}

export function toSyntaxSets(analysis: SyntaxAnalysis): SyntaxSets {
  return {
    nouns: new Set(analysis.nouns),
    pronouns: new Set(analysis.pronouns),
    verbs: new Set(analysis.verbs),
    adjectives: new Set(analysis.adjectives),
    adverbs: new Set(analysis.adverbs),
    prepositions: new Set(analysis.prepositions),
    conjunctions: new Set(analysis.conjunctions),
    articles: new Set(analysis.articles),
    interjections: new Set(analysis.interjections),
    urls: new Set(analysis.urls),
    numbers: new Set(analysis.numbers),
    hashtags: new Set(analysis.hashtags),
  }
}

export interface HighlightConfig {
  nouns: boolean
  pronouns: boolean
  verbs: boolean
  adjectives: boolean
  adverbs: boolean
  prepositions: boolean
  conjunctions: boolean
  articles: boolean
  interjections: boolean
  urls: boolean
  numbers: boolean
  hashtags: boolean
}

export const ALL_HIGHLIGHT_KEYS: (keyof HighlightConfig)[] = [
  "nouns", "pronouns", "verbs", "adjectives", "adverbs",
  "prepositions", "conjunctions", "articles", "interjections",
  "urls", "numbers", "hashtags",
]

export function defaultHighlightConfig(): HighlightConfig {
  return {
    nouns: true, pronouns: true, verbs: true, adjectives: true, adverbs: true,
    prepositions: true, conjunctions: true, articles: true, interjections: true,
    urls: true, numbers: true, hashtags: true,
  }
}

export interface RisoTheme {
  id: string
  name: string
  text: string
  background: string
  highlight: {
    noun: string; pronoun: string; verb: string; adjective: string; adverb: string
    preposition: string; conjunction: string; article: string; interjection: string
    url: string; number: string; hashtag: string
  }
  accent: string
  cursor: string
  strikethrough: string
  selection: string
  bookmark?: string
  rhymeColors?: string[]
}

export type SyntaxColorKey = keyof RisoTheme["highlight"]

export type ColorEditTarget =
  | { type: "syntax"; key: SyntaxColorKey }
  | { type: "rhyme"; index: number }
  | { type: "editor"; key: "background" | "text" | "cursor" | "selection" | "accent" | "strikethrough" }

export type HexColor = `#${string}`

export const isValidHex = (value: string): value is HexColor =>
  /^#[0-9a-fA-F]{6}$/.test(value)

export interface CustomTheme extends RisoTheme {
  isCustom: boolean
  wordVisibility: HighlightConfig
}

export interface SavedCustomTheme {
  id: string
  name: string
  theme: RisoTheme
  rhymeColors?: string[]
  createdAt: number
}

export type ViewMode = "write" | "preview"
export type FocusMode = "none" | "sentence" | "word" | "paragraph"

export interface HiddenUISections {
  helpButton: boolean
  fontControls: boolean
  topBar: boolean
  devToggle: boolean
  ribbon: boolean
}

export function defaultHiddenUISections(): HiddenUISections {
  return { helpButton: false, fontControls: false, topBar: false, devToggle: false, ribbon: false }
}

export interface TextRange { start: number; end: number }

export interface FocusNavState {
  mode: FocusMode
  focusedRange: TextRange | null
  lastFocusedWordRange: TextRange | null
  isNavigating: boolean
}

export interface SongWord { text: string; syllables: number; rhymeKey: string }
export interface SongLine { text: string; words: SongWord[]; totalSyllables: number }

export interface RhymeGroup {
  key: string
  words: string[]
  colorIndex: number
  approximate?: boolean
}

export interface FlowMetrics {
  rhymeDensity: number
  avgSyllablesPerLine: number
  internalRhymeCount: number
  multiSyllabicRhymes: number
  longestRhymeChain: number
}

export interface RhymeScheme { pattern: string; label: string }

export interface SongAnalysis {
  lines: SongLine[]
  rhymeGroups: RhymeGroup[]
  totalSyllables: number
  nonLatinWarning?: boolean
  flowMetrics: FlowMetrics
  rhymeScheme: RhymeScheme
}

export type ColorHarmonyType =
  | "complementary" | "analogous" | "triadic" | "split-complementary" | "tetradic"
export type ColorSystemMode = "free" | "system"

export interface ColorSystemConfig {
  mode: ColorSystemMode
  harmonyType: ColorHarmonyType
  baseHue: number
}

export type EditorMode = "syntax" | "song" | "code"

export interface CodeModeState { language: string; lineCount: number; charCount: number }

export interface TextStats {
  chars: number; words: number; sentences: number; paragraphs: number; readingTimeMs: number
}

export interface CursorStats {
  sentence: TextStats
  paragraph: TextStats
  document: TextStats
  selection?: TextStats
  lastEditedAt: number
}

export interface CountingConfig { showSentence: boolean; showParagraph: boolean; showTotal: boolean }
export type LanguageMode = "per-char" | "phrase-grouping"
export type DocType = "chapter" | "standalone" | "scratchpad"
export type WorkstationMode = "write" | "journal" | "novel"
export type JournalView = "daily" | "weekly" | "month" | "archive"

export interface ModeSettings {
  color: string | null
  maxWidth: number | null
  lineHeight: number | null
}

export type SessionType = "chapter" | "journal" | "freewrite"
export type FeedbackKind = "wish" | "friction" | "bug" | "delight"
export type FeedbackSyncStatus = "local" | "pending" | "synced" | "failed"

export interface Project {
  id: string; userId: string; title: string; description?: string
  position: number; createdAt: string; updatedAt: string
}

export interface Document {
  id: string; projectId?: string; userId: string; title: string; content: string
  docType: DocType; position: number; wordCount: number; charCount: number
  createdAt: string; updatedAt: string
}

export interface JournalEntry {
  id: string; userId: string; entryDate: string; content: string; mood?: string
  wordCount: number; charCount: number; writingDurationSeconds: number
  createdAt: string; updatedAt: string
}

export interface WritingSession {
  id: string; userId: string; documentId?: string; journalEntryId?: string
  startedAt: string; endedAt?: string; wordsWritten: number; charsWritten: number
  sessionType: SessionType
}

export interface UserSettings {
  userId: string
  themeId: string | null
  fontId: string | null
  fontSizeOffset: number
  lineHeight: number | null
  letterSpacing: number | null
  paragraphSpacing: number | null
  highlightConfig: HighlightConfig | null
  countingConfig: CountingConfig | null
  languageMode: LanguageMode
  modeSettings: Partial<Record<WorkstationMode, ModeSettings>> | null
  customThemes: SavedCustomTheme[] | null
  themeOverrides: Record<string, Record<string, string>> | null
  updatedAt: string
}

export function defaultUserSettings(userId: string): UserSettings {
  return {
    userId,
    themeId: "syntax",
    fontId: "space-mono",
    fontSizeOffset: 0,
    lineHeight: null,
    letterSpacing: null,
    paragraphSpacing: null,
    highlightConfig: null,
    countingConfig: null,
    languageMode: "per-char",
    modeSettings: null,
    customThemes: null,
    themeOverrides: null,
    updatedAt: new Date().toISOString(),
  }
}

export interface FeedbackContext {
  documentId?: string | null; themeId?: string; wordCount: number; charCount: number
  viewportWidth?: number; viewportHeight?: number
}

export type ExperimentStatus = "draft" | "running" | "ended"

export interface ExperimentVariant {
  id: string
  weight: number
  config: Record<string, unknown>
}

export interface Experiment {
  id: string
  slug: string
  name: string
  status: ExperimentStatus
  variants: ExperimentVariant[]
  targetMetric: string | null
  createdAt: string
  endedAt: string | null
}

export interface ExperimentAssignment {
  experimentId: string
  userId: string
  variant: string
  assignedAt: string
}

export interface AnalyticsOverview {
  available: boolean
  dailyWordCounts: Array<{ date: string; words: number }>
  streak: number
  velocity: number
}

export interface FeedbackNote {
  id: string; kind: FeedbackKind; note: string; contactEmail?: string
  wantsReply: boolean; source: "sidebar"; syncStatus: FeedbackSyncStatus
  context: FeedbackContext; createdAt: string
}
