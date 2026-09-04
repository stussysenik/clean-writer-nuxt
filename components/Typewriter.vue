<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, watch, nextTick } from "vue"
import type { RisoTheme, SyntaxSets, HighlightConfig, SongAnalysis, FocusMode, FocusNavState } from "~/types"
import { getCursorMetrics } from "~/utils/graphemeUtils"
import { isDarkBackground } from "~/utils/colorContrast"
import { normalizeTokenForSyntaxLookup, isUrlToken, isHashtagToken, isNumberToken } from "~/utils/syntaxPatterns"
import { replaceEmojisWithUTF } from "~/utils/emojiUtils"
import { replaceShortcodesWithEmoji } from "~/utils/emojiShortcodes"
import { highlightCode, highlightCodeBlock, type CodeToken } from "~/composables/useShiki"

const props = withDefaults(defineProps<{
  content: string
  theme: RisoTheme
  syntaxSets: SyntaxSets | null
  highlightConfig: HighlightConfig
  fontSize: string
  maxWidth: number
  fontFamily: string
  showUtfEmojiCodes?: boolean
  showEmojiShortcodes?: boolean
  songMode?: boolean
  songData?: SongAnalysis | null
  rhymeColors?: readonly string[]
  showSyllableAnnotations?: boolean
  focusedRhymeKey?: string | null
  hoveredRhymeKey?: string | null
  disabledRhymeKeys?: Set<string>
  letterSpacing?: number
  lineHeight?: number
  focusMode?: FocusMode
  focusNavState?: FocusNavState | null
  isMobile?: boolean
  codeMode?: boolean
  codeLanguage?: string
  unstylizedMode?: boolean
  showCharCounts?: boolean
}>(), {
  showUtfEmojiCodes: false,
  showEmojiShortcodes: false,
  songMode: false,
  songData: null,
  rhymeColors: () => [],
  showSyllableAnnotations: false,
  focusedRhymeKey: null,
  hoveredRhymeKey: null,
  disabledRhymeKeys: () => new Set(),
  letterSpacing: 0,
  lineHeight: 1.6,
  focusMode: "none",
  focusNavState: null,
  isMobile: false,
  codeMode: false,
  codeLanguage: "javascript",
  unstylizedMode: false,
  showCharCounts: false,
})

const emit = defineEmits<{
  (e: "update:content", value: string): void
  (e: "focus-tap", index: number): void
}>()

// ── Refs ──
const textareaRef = ref<HTMLTextAreaElement | null>(null)
const backdropRef = ref<HTMLDivElement | null>(null)
const isTextareaFocused = ref(false)
const cursorAtFrontier = ref(true)
const isDraggingImage = ref(false)
let dragDepth = 0

// ── Derived typography ──
const effectiveLineHeight = computed(() =>
  props.songMode && props.showSyllableAnnotations ? "2.4" : String(props.lineHeight),
)
const effectiveLetterSpacing = computed(() =>
  props.letterSpacing ? `${props.letterSpacing}em` : undefined,
)
const codeModeFontSize = computed(() =>
  props.codeMode && props.isMobile ? "14px" : props.fontSize,
)

const focusRange = computed(() => props.focusNavState?.focusedRange ?? null)
const hasFocusNav = computed(() =>
  props.focusNavState !== null &&
  props.focusNavState.mode !== "none" &&
  focusRange.value !== null,
)

// ── Font family helpers ──
const unstylizedFont = "'Courier New', Courier, monospace"
const codeFont = 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace'
const displayFont = computed(() =>
  props.unstylizedMode ? unstylizedFont
    : props.codeMode ? codeFont
    : props.fontFamily,
)

// ── Scroll sync (sweet spot) ──
let animFrame: number | null = null

function scrollToSweetSpot() {
  const textarea = textareaRef.value
  if (!textarea) return
  const { cursorY } = getCursorMetrics(textarea)
  const viewportHeight = textarea.clientHeight
  const sweetSpotY = viewportHeight * 0.382
  const paddingTop = parseFloat(getComputedStyle(textarea).paddingTop) || 0
  const target = Math.max(0, cursorY + paddingTop - sweetSpotY)
  if (Math.abs(textarea.scrollTop - target) < 2) return
  if (animFrame !== null) cancelAnimationFrame(animFrame)

  const start = textarea.scrollTop
  const startTime = performance.now()
  const duration = 250
  const animate = (now: number) => {
    const progress = Math.min(1, (now - startTime) / duration)
    const eased = 1 - Math.pow(1 - progress, 2)
    textarea.scrollTop = start + (target - start) * eased
    if (progress < 1) animFrame = requestAnimationFrame(animate)
    else animFrame = null
  }
  animFrame = requestAnimationFrame(animate)
}

function scrollToBottom() {
  const textarea = textareaRef.value
  if (!textarea) return
  setTimeout(() => { textarea.scrollTop = textarea.scrollHeight }, 0)
}

function syncBackdropScroll() {
  const textarea = textareaRef.value
  if (!textarea) return
  if (backdropRef.value) backdropRef.value.scrollTop = textarea.scrollTop
}

// ── Frontier tracking ──
function checkFrontier() {
  const textarea = textareaRef.value
  if (!textarea) return
  cursorAtFrontier.value = textarea.selectionStart >= props.content.length
}

// ── Garfield cursor color (last word's syntax color) ──
const lastWordColor = computed(() => {
  if (!props.content) return props.theme.cursor
  const rawLastToken = props.content.trim().split(/\s+/).pop() || ""
  const lastWord = normalizeTokenForSyntaxLookup(rawLastToken)
  if (!lastWord) return props.theme.cursor
  const { highlightConfig: hc, syntaxSets: ss, theme } = props
  const s = ss
  if (hc.articles && s?.articles.has(lastWord)) return theme.highlight.article
  if (hc.urls && (s?.urls.has(lastWord) || isUrlToken(lastWord))) return theme.highlight.url
  if (hc.hashtags && (s?.hashtags.has(lastWord) || isHashtagToken(lastWord))) return theme.highlight.hashtag
  if (hc.numbers && (s?.numbers.has(lastWord) || isNumberToken(lastWord))) return theme.highlight.number
  if (hc.interjections && s?.interjections.has(lastWord)) return theme.highlight.interjection
  if (hc.prepositions && s?.prepositions.has(lastWord)) return theme.highlight.preposition
  if (hc.conjunctions && s?.conjunctions.has(lastWord)) return theme.highlight.conjunction
  if (hc.pronouns && s?.pronouns.has(lastWord)) return theme.highlight.pronoun
  if (hc.adverbs && s?.adverbs.has(lastWord)) return theme.highlight.adverb
  if (hc.verbs && s?.verbs.has(lastWord)) return theme.highlight.verb
  if (hc.adjectives && s?.adjectives.has(lastWord)) return theme.highlight.adjective
  if (hc.nouns && s?.nouns.has(lastWord)) return theme.highlight.noun
  return theme.cursor
})

// ── IME composition ──
const isComposing = ref(false)
function onCompositionStart() { isComposing.value = true }
function onCompositionEnd(e: CompositionEvent) {
  isComposing.value = false
  const textarea = textareaRef.value
  if (!textarea) return
  const composed = e.data
  if (!composed) return
  const pos = textarea.selectionStart ?? props.content.length
  const newContent = props.content.slice(0, pos) + composed + props.content.slice(pos)
  emit("update:content", newContent)
  setTimeout(() => {
    textarea.selectionStart = textarea.selectionEnd = pos + composed.length
  }, 0)
}

// ── Keyboard: forward-only input ──
const NON_TEXT_KEYS = new Set([
  "Backspace", "Delete", "Tab", "Escape", "Enter",
  "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight",
  "Home", "End", "PageUp", "PageDown", "Insert",
  "PrintScreen", "ScrollLock", "Pause", "CapsLock", "NumLock",
  "Shift", "Control", "Alt", "Meta", "ContextMenu",
  "F1","F2","F3","F4","F5","F6","F7","F8","F9","F10","F11","F12",
  "AudioVolumeUp","AudioVolumeDown","AudioVolumeMute",
  "MediaPlayPause","MediaTrackNext","MediaTrackPrevious","MediaStop",
  "Unidentified", "Process", "Dead",
])

function onKeyDown(e: KeyboardEvent) {
  if (isComposing.value) return
  const textarea = textareaRef.value
  if (!textarea) return

  // 1. Disable deletion
  if (e.key === "Backspace" || e.key === "Delete") {
    e.preventDefault()
    return
  }

  // 2. Jump to end
  if ((e.key === "ArrowDown" && e.metaKey) || (e.key === "End" && e.ctrlKey)) {
    e.preventDefault()
    textarea.selectionStart = textarea.selectionEnd = props.content.length
    scrollToBottom()
    return
  }

  // 3. Allow modifiers
  if (e.ctrlKey || e.metaKey || e.altKey) return

  // 4. Insert character at cursor
  if (!NON_TEXT_KEYS.has(e.key) || e.key === "Enter") {
    e.preventDefault()
    const char = e.key === "Enter" ? "\n" : e.key
    const pos = textarea.selectionStart ?? props.content.length
    const newContent = props.content.slice(0, pos) + char + props.content.slice(pos)
    emit("update:content", newContent)
    setTimeout(() => {
      textarea.selectionStart = textarea.selectionEnd = pos + char.length
    }, 0)
  }
}

// ── Input fallback (OS emoji pickers) ──
function onInput() {
  const textarea = textareaRef.value
  if (!textarea) return
  const newValue = textarea.value
  if (newValue.length < props.content.length) {
    textarea.value = props.content
    return
  }
  if (newValue !== props.content) emit("update:content", newValue)
}

// ── Paste ──
function onPaste(e: ClipboardEvent) {
  e.preventDefault()
  const textarea = textareaRef.value
  const pasted = e.clipboardData?.getData("text")
  if (pasted && textarea) {
    const pos = textarea.selectionStart ?? props.content.length
    const newContent = props.content.slice(0, pos) + pasted + props.content.slice(pos)
    emit("update:content", newContent)
    setTimeout(() => {
      textarea.selectionStart = textarea.selectionEnd = pos + pasted.length
    }, 0)
  }
}

// ── Drag & drop images (no-op in this build — no imageStore) ──
function onDragEnter(e: DragEvent) {
  if (!e.dataTransfer?.types.includes("Files")) return
  e.preventDefault()
  dragDepth++
  isDraggingImage.value = true
}
function onDragOver(e: DragEvent) {
  if (!e.dataTransfer?.types.includes("Files")) return
  e.preventDefault()
  if (e.dataTransfer) e.dataTransfer.dropEffect = "copy"
}
function onDragLeave(e: DragEvent) {
  if (!e.dataTransfer?.types.includes("Files")) return
  dragDepth = Math.max(0, dragDepth - 1)
  if (dragDepth === 0) isDraggingImage.value = false
}
function onDrop(e: DragEvent) {
  if (!e.dataTransfer?.types.includes("Files")) return
  e.preventDefault()
  dragDepth = 0
  isDraggingImage.value = false
}

// ── Mobile focus tap ──
function onClick() {
  if (!props.isMobile || props.focusMode === "none") return
  const textarea = textareaRef.value
  if (!textarea) return
  requestAnimationFrame(() => {
    emit("focus-tap", textarea.selectionStart ?? props.content.length)
  })
}

// ── Code highlighting cache ──
const codeCache = ref<Map<string, CodeToken[]>>(new Map())

function cacheKey(prefix: string, lang: string, isDark: boolean, body: string) {
  return `${prefix}:${lang}:${isDark}:${body}`
}

async function ensureCodeHighlight() {
  if (!shikiReady.value) return
  const isDark = isDarkBackground(props.theme.background)
  if (props.codeMode) {
    const key = cacheKey("full", props.codeLanguage, isDark, props.content)
    if (codeCache.value.has(key)) return
    const tokens = await highlightCode(props.content, props.codeLanguage, isDark)
    codeCache.value.set(key, tokens)
    codeCache.value = new Map(codeCache.value)
    return
  }
  // Writing mode: highlight fenced code blocks
  const regex = /```(\w*)\n([\s\S]*?)```/g
  const promises: Array<{ key: string; promise: Promise<CodeToken[]> }> = []
  let m: RegExpExecArray | null
  while ((m = regex.exec(props.content)) !== null) {
    const lang = m[1] || "text"
    const code = m[2]
    const key = cacheKey("block", lang, isDark, code)
    if (!codeCache.value.has(key)) {
      promises.push({ key, promise: highlightCodeBlock(code, lang, isDark) })
    }
  }
  if (promises.length > 0) {
    const results = await Promise.all(promises.map((p) => p.promise))
    results.forEach((tokens, i) => codeCache.value.set(promises[i].key, tokens))
    codeCache.value = new Map(codeCache.value)
  }
}

// Shiki readiness (lazy-load on first use)
const shikiReady = ref(false)
let shikiWarm = false
function warmShiki() {
  if (shikiWarm) return
  shikiWarm = true
  import("shiki").then((shiki) =>
    shiki.createHighlighter({
      themes: ["github-light", "github-dark"],
      langs: ["javascript", "typescript", "python", "html", "css", "json", "markdown", "bash"],
    }).then(() => { shikiReady.value = true }),
  )
}

// ── Render helpers ──
function displayText(text: string): string {
  if (props.showUtfEmojiCodes) return replaceEmojisWithUTF(text)
  if (props.showEmojiShortcodes) return replaceShortcodesWithEmoji(text)
  return text
}

function wordColor(word: string): string | null {
  const normalized = normalizeTokenForSyntaxLookup(word)
  if (!normalized) return null
  const { highlightConfig: hc, syntaxSets: ss, theme } = props
  if (hc.urls && (ss?.urls.has(normalized) || isUrlToken(normalized))) return theme.highlight.url
  if (hc.hashtags && (ss?.hashtags.has(normalized) || isHashtagToken(normalized))) return theme.highlight.hashtag
  if (hc.numbers && (ss?.numbers.has(normalized) || isNumberToken(normalized))) return theme.highlight.number
  if (hc.articles && ss?.articles.has(normalized)) return theme.highlight.article
  if (hc.interjections && ss?.interjections.has(normalized)) return theme.highlight.interjection
  if (hc.prepositions && ss?.prepositions.has(normalized)) return theme.highlight.preposition
  if (hc.conjunctions && ss?.conjunctions.has(normalized)) return theme.highlight.conjunction
  if (hc.pronouns && ss?.pronouns.has(normalized)) return theme.highlight.pronoun
  if (hc.adverbs && ss?.adverbs.has(normalized)) return theme.highlight.adverb
  if (hc.verbs && ss?.verbs.has(normalized)) return theme.highlight.verb
  if (hc.adjectives && ss?.adjectives.has(normalized)) return theme.highlight.adjective
  if (hc.nouns && ss?.nouns.has(normalized)) return theme.highlight.noun
  return null
}

// Build syntax spans for a plain text segment (handles strikethrough + token coloring)
function syntaxSpans(text: string): Array<{ text: string; color: string; strike?: boolean; bold?: boolean }> {
  const result: Array<{ text: string; color: string; strike?: boolean; bold?: boolean }> = []
  const chunks = text.split(/(~~(?:[^~]|~(?!~))+~~)/g)
  for (const chunk of chunks) {
    if (chunk.startsWith("~~") && chunk.endsWith("~~") && chunk.length >= 4) {
      result.push({ text: displayText(chunk), color: props.theme.text, strike: true })
      continue
    }
    // Tokenize: keep URLs whole, split punctuation/whitespace otherwise
    const urlPattern = /((?:https?:\/\/)\S+|(?:www\.)\S+)/g
    const urlTest = /^(?:https?:\/\/)\S+$|^(?:www\.)\S+$/i
    const urlParts = chunk.split(urlPattern)
    for (const seg of urlParts) {
      if (urlTest.test(seg)) {
        result.push({ text: displayText(seg), color: props.theme.highlight.url, bold: true })
        continue
      }
      const subParts = seg.split(/(\s+|[.,!?;:"()\-]+|(?<!\w)['']|[''](?!\w))/g)
      for (const part of subParts) {
        if (!part) continue
        const color = wordColor(part)
        result.push({ text: displayText(part), color: color ?? props.theme.text, bold: !!color })
      }
    }
  }
  return result
}

// ── Backdrop content (computed spans) ──
const backdropSegments = computed(() => {
  // Returns structured segments for the backdrop layer.
  // For code mode we render tokens; for song mode rhyme shells; otherwise syntax.
  return buildBackdrop()
})

type BackdropSegment = {
  type: "text" | "code" | "song" | "heading" | "todo" | "empty"
  text?: string
  color?: string
  bold?: boolean
  strike?: boolean
  dim?: boolean
  fontSize?: string
  opacity?: number
  tokens?: CodeToken[]
  lang?: string
  checked?: boolean
  checkboxOffset?: number
  headingLevel?: number
  /** Song mode: rhyme marker background color */
  songBg?: string
  /** Song mode: syllable count annotation */
  syllables?: number
}

function buildBackdrop(): BackdropSegment[] {
  const content = props.content
  if (!content) return []

  if (props.unstylizedMode) {
    return [{ type: "text", text: content, color: "#000000" }]
  }

  if (props.codeMode) {
    return renderCodeMode(content)
  }

  if (props.songMode && props.songData) {
    return renderSong(content, props.songData)
  }

  return renderMarkdownAware(content)
}

function dimFor(idx: number, len: number): boolean {
  const fr = focusRange.value
  if (!fr) return false
  return !(idx >= fr.start && idx + len <= fr.end)
}

function renderCodeMode(content: string): BackdropSegment[] {
  const isDark = isDarkBackground(props.theme.background)
  const key = cacheKey("full", props.codeLanguage, isDark, content)
  const tokens = codeCache.value.get(key)
  if (tokens) return [{ type: "code", tokens, lang: props.codeLanguage }]
  return [{ type: "text", text: content, color: props.theme.text }]
}

function renderSong(content: string, song: SongAnalysis): BackdropSegment[] {
  const rhymeColorByIndex = props.rhymeColors || []
  const wordToColor = new Map<string, string>()
  for (const group of song.rhymeGroups) {
    const c = rhymeColorByIndex[group.colorIndex % rhymeColorByIndex.length]
    for (const w of group.words) wordToColor.set(w.toLowerCase(), c)
  }
  const lines = content.split("\n")
  const segs: BackdropSegment[] = []
  lines.forEach((lineText, lineIdx) => {
    if (lineIdx > 0) segs.push({ type: "text", text: "\n", color: props.theme.text })
    const songLine = song.lines[lineIdx]
    if (!songLine || songLine.words.length === 0) {
      segs.push({ type: "text", text: lineText, color: props.theme.text, dim: dimFor(0, lineText.length) })
      return
    }
    const parts = lineText.split(/(\s+)/)
    let wordIdx = 0
    for (const part of parts) {
      if (!part) continue
      if (/^\s+$/.test(part)) {
        segs.push({ type: "text", text: part, color: props.theme.text })
        continue
      }
      const songWord = songLine.words[wordIdx]
      wordIdx++
      if (!songWord) {
        segs.push({ type: "text", text: part, color: props.theme.text })
        continue
      }
      const rhymeColor = wordToColor.get(songWord.rhymeKey)
      const isDisabled = props.disabledRhymeKeys?.has(songWord.rhymeKey)
      const isFocused = props.focusedRhymeKey === null || props.focusedRhymeKey === songWord.rhymeKey
      const showFull = props.hoveredRhymeKey === songWord.rhymeKey || isFocused
      if (rhymeColor && !isDisabled) {
        const markerOpacity = showFull
          ? (isDarkBackground(props.theme.background) ? "A0" : "88")
          : "20"
        segs.push({
          type: "song",
          text: part,
          color: props.theme.text,
          songBg: `${rhymeColor}${markerOpacity}`,
          bold: showFull,
          syllables: props.showSyllableAnnotations ? songWord.syllables : undefined,
        })
      } else {
        segs.push({ type: "text", text: part, color: props.theme.text })
      }
    }
  })
  return segs
}

function renderMarkdownAware(content: string): BackdropSegment[] {
  // Split by fenced code blocks
  const codeBlockRegex = /(```\w*\n[\s\S]*?```)/g
  const segments = content.split(codeBlockRegex)
  const isDark = isDarkBackground(props.theme.background)
  const segs: BackdropSegment[] = []

  for (const segment of segments) {
    const blockMatch = segment.match(/^```(\w*)\n([\s\S]*?)```$/)
    if (blockMatch) {
      const lang = blockMatch[1] || "text"
      const code = blockMatch[2]
      if (props.unstylizedMode) {
        segs.push({ type: "text", text: `\`\`\`${lang}\n${code}\`\`\``, color: "#000000" })
        continue
      }
      const key = cacheKey("block", lang, isDark, code)
      const tokens = codeCache.value.get(key)
      segs.push({ type: "code", tokens: tokens ?? [], lang })
      continue
    }
    // Regular text — line by line for headings/todos
    const lines = segment.split("\n")
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]
      const headingMatch = line.match(/^(#{1,4})\s(.+)$/)
      if (headingMatch) {
        const level = headingMatch[1].length as 1 | 2 | 3 | 4
        segs.push({ type: "heading", text: headingMatch[2], headingLevel: level, color: props.theme.text })
        if (i < lines.length - 1) segs.push({ type: "text", text: "\n", color: props.theme.text })
        continue
      }
      const todoMatch = line.match(/^(- \[)([ xX])(\] ?)(.*)$/)
      if (todoMatch) {
        const isChecked = todoMatch[2].toLowerCase() === "x"
        const todoText = todoMatch[4]
        segs.push({ type: "todo", text: todoText, checked: isChecked, color: props.theme.text })
        if (i < lines.length - 1) segs.push({ type: "text", text: "\n", color: props.theme.text })
        continue
      }
      // Regular line — syntax spans
      const spans = syntaxSpans(line)
      for (const sp of spans) {
        segs.push({ type: "text", text: sp.text, color: sp.color, bold: sp.bold, strike: sp.strike })
      }
      if (i < lines.length - 1) segs.push({ type: "text", text: "\n", color: props.theme.text })
    }
  }
  return segs
}

// ── Focus mode dimming wrapper ──
const focusSegments = computed(() => {
  if (!hasFocusNav.value || !focusRange.value) return null
  return { start: focusRange.value.start, end: focusRange.value.end }
})

// ── Lifecycle ──
onMounted(() => {
  // Focus textarea on mount for hot-start
  requestAnimationFrame(() => textareaRef.value?.focus())
  // Warm shiki lazily
  warmShiki()
})

onBeforeUnmount(() => {
  if (animFrame !== null) cancelAnimationFrame(animFrame)
})

// Re-highlight code when content/mode changes
watch(() => [props.content, props.codeMode, props.codeLanguage, props.theme.background, shikiReady.value], () => {
  if (shikiReady.value) void ensureCodeHighlight()
}, { deep: true })

// Recalculate scroll on content change
watch(() => props.content, () => {
  setTimeout(scrollToSweetSpot, 16)
})

// Expose textarea ref for parent (selection persistence)
defineExpose({ textareaRef, scrollToBottom })
</script>

<template>
  <div
    class="relative h-full overflow-hidden mx-auto transition-[max-width] duration-300 ease-in-out"
    :style="{ width: `calc(100% - 32px)`, maxWidth: `${maxWidth}px` }"
    @dragenter="onDragEnter"
    @dragover="onDragOver"
    @dragleave="onDragLeave"
    @drop="onDrop"
  >
    <!-- Backdrop (visual layer) -->
    <div
      ref="backdropRef"
      class="absolute inset-0 whitespace-pre-wrap break-words pointer-events-none z-0 overflow-hidden"
      :class="isMobile ? 'pt-[80px]' : 'pt-[80px]'"
      :style="{
        fontFamily: displayFont,
        fontSize: codeMode ? codeModeFontSize : fontSize,
        lineHeight: effectiveLineHeight,
        letterSpacing: unstylizedMode ? '0px' : effectiveLetterSpacing,
        color: unstylizedMode ? '#000000' : theme.text,
        paddingBottom: isMobile ? '50vh' : '120px',
      }"
    >
      <!-- Render segments -->
      <template v-if="unstylizedMode">
        <span :style="{ color: '#000000' }">{{ content }}</span>
      </template>
      <template v-else-if="codeMode">
        <span v-if="backdropSegments[0]?.type === 'code' && backdropSegments[0].tokens" style="white-space: pre-wrap">
          <span
            v-for="(tok, i) in backdropSegments[0].tokens"
            :key="i"
            :style="tok.color ? { color: tok.color } : undefined"
          >{{ tok.content }}</span>
        </span>
        <span v-else style="white-space: pre-wrap">{{ content }}</span>
      </template>
      <template v-else-if="songMode && songData">
        <template v-for="(seg, i) in backdropSegments" :key="i">
          <span
            v-if="seg.type === 'song'"
            style="position: relative; display: inline"
          >
            <span
              :style="{
                backgroundColor: (seg as any).songBg,
                color: theme.text,
                padding: '1px 6px',
                borderRadius: '4px',
                fontWeight: seg.bold ? 700 : 'inherit',
                boxDecorationBreak: 'clone',
                WebkitBoxDecorationBreak: 'clone',
              }"
            >{{ seg.text }}</span>
          </span>
          <span v-else :style="{ color: seg.color }">{{ seg.text }}</span>
        </template>
      </template>
      <template v-else>
        <!-- Syntax / markdown-aware mode -->
        <template v-for="(seg, i) in backdropSegments" :key="i">
          <span
            v-if="seg.type === 'heading'"
            :data-testid="`heading-${seg.headingLevel ?? 1}`"
            :style="{
              fontSize: seg.headingLevel === 1 ? '1.8em' : seg.headingLevel === 2 ? '1.5em' : seg.headingLevel === 3 ? '1.25em' : '1.1em',
              fontWeight: (seg.headingLevel ?? 1) <= 2 ? 700 : 600,
              color: theme.text,
              opacity: 0.5,
            }"
          ># {{ seg.text }}</span>
          <span
            v-else-if="seg.type === 'todo'"
            style="display: inline"
          >
            <span
              role="checkbox"
              :aria-checked="seg.checked"
              :style="{
                display: 'inline-flex',
                width: '14px',
                height: '14px',
                borderRadius: '3px',
                border: `2px solid ${theme.accent}`,
                backgroundColor: seg.checked ? theme.accent : 'transparent',
                verticalAlign: 'middle',
                cursor: 'pointer',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: '4px',
                position: 'relative',
                top: '-1px',
              }"
            >
              <svg
                v-if="seg.checked"
                width="10" height="10" viewBox="0 0 10 10" fill="none"
                :stroke="isDarkBackground(theme.accent) ? '#fff' : '#000'"
                stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"
              >
                <polyline points="2,5 4,7.5 8,2.5" />
              </svg>
            </span>
            <span
              :style="seg.checked ? {
                opacity: 0.5,
                textDecoration: 'line-through',
                textDecorationColor: theme.text,
                textDecorationThickness: '2px',
              } : undefined"
            >{{ seg.text }}</span>
          </span>
          <span
            v-else-if="seg.type === 'code'"
            style="display: block; font-family: ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, monospace; font-size: 0.9em; line-height: 1.5; background-color: rgba(0,0,0,0.04); border-radius: 8px; padding: 12px 16px; margin: 8px 0; overflow-x: auto; white-space: pre;"
          >
            <span v-if="seg.lang && seg.lang !== 'text'" style="display: block; font-size: 10px; text-transform: uppercase; letter-spacing: 0.1em; opacity: 0.4; margin-bottom: 8px; font-weight: 500">{{ seg.lang }}</span>
            <template v-if="seg.tokens && seg.tokens.length">
              <span
                v-for="(tok, ti) in seg.tokens"
                :key="ti"
                :style="tok.color ? { color: tok.color } : undefined"
              >{{ tok.content }}</span>
            </template>
            <span v-else style="opacity: 0.4">…</span>
          </span>
          <span
            v-else
            :style="{
              color: seg.color,
              fontWeight: seg.bold ? 700 : 'inherit',
              textDecoration: seg.strike ? 'line-through' : undefined,
              opacity: seg.strike ? 0.5 : seg.dim ? 0.1 : 1,
              textDecorationThickness: seg.strike ? '2px' : undefined,
              textDecorationColor: seg.strike ? theme.strikethrough : undefined,
            }"
          >{{ seg.text }}</span>
        </template>
      </template>

      <!-- Empty placeholder -->
      <span
        v-if="content.length === 0"
        data-testid="empty-placeholder"
        aria-hidden="true"
        style="display: inline-block; white-space: nowrap; pointer-events: none; opacity: 0.32; font-weight: 400;"
        :style="{ color: theme.text }"
      >Type here…</span>

      <!-- Cursor dot (Garfield) -->
      <span
        v-if="cursorAtFrontier && content.length > 0 && !unstylizedMode"
        data-testid="cursor-dot"
        style="display: inline-block; width: 6px; height: 6px; border-radius: 50%; vertical-align: baseline; margin-left: 2px; margin-bottom: 2px;"
        :style="{ backgroundColor: lastWordColor, boxShadow: `0 0 6px 1px ${lastWordColor}55` }"
      />
    </div>

    <!-- Actual input (logic layer) -->
    <textarea
      ref="textareaRef"
      :value="content"
      @input="onInput"
      @keydown="onKeyDown"
      @paste="onPaste"
      @compositionstart="onCompositionStart"
      @compositionend="onCompositionEnd"
      @click="onClick"
      @focus="isTextareaFocused = true"
      @blur="isTextareaFocused = false"
      @scroll="syncBackdropScroll"
      @select="checkFrontier"
      @keyup="checkFrontier"
      spellcheck="false"
      autocapitalize="off"
      autocomplete="off"
      autocorrect="off"
      enterkeyhint="enter"
      class="absolute inset-0 w-full h-full bg-transparent resize-none border-none outline-none z-10 whitespace-pre-wrap break-words overflow-y-auto no-scrollbar selection:text-transparent"
      :style="{
        fontFamily: displayFont,
        fontSize: codeMode ? codeModeFontSize : fontSize,
        lineHeight: effectiveLineHeight,
        letterSpacing: unstylizedMode ? '0px' : effectiveLetterSpacing,
        color: 'transparent',
        caretColor: content.length === 0 ? theme.cursor : lastWordColor,
        paddingTop: '80px',
        paddingBottom: isMobile ? '50vh' : '120px',
      }"
    />
  </div>
</template>
