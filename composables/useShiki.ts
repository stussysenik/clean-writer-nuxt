import type { BundledLanguage, BundledTheme, HighlighterGeneric } from "shiki"

// Common languages bundled upfront for instant highlighting.
const BUNDLED_LANGUAGES: BundledLanguage[] = [
  "javascript", "typescript", "python", "go", "rust",
  "html", "css", "json", "markdown", "bash",
  "yaml", "sql", "jsx", "tsx",
]

type Highlighter = HighlighterGeneric<BundledLanguage, BundledTheme>

let highlighterPromise: Promise<Highlighter> | null = null
let highlighter: Highlighter | null = null

function getHighlighter(): Promise<Highlighter> {
  if (highlighter) return Promise.resolve(highlighter)
  if (!highlighterPromise) {
    highlighterPromise = import("shiki").then((shiki) =>
      shiki.createHighlighter({ themes: ["github-light", "github-dark"], langs: BUNDLED_LANGUAGES }),
    )
  }
  return highlighterPromise.then((h) => {
    highlighter = h
    return h
  })
}

export interface CodeToken {
  content: string
  color: string
}

/**
 * Highlight a code string to styled tokens. Languages load on demand.
 * Returns a flat list of { content, color } tokens (with "\n" separators).
 */
export async function highlightCode(
  code: string,
  lang: string,
  isDark: boolean,
): Promise<CodeToken[]> {
  let h: Highlighter
  try {
    h = await getHighlighter()
  } catch {
    return [{ content: code, color: "" }]
  }

  const wanted = lang as BundledLanguage
  if (!h.getLoadedLanguages().includes(wanted)) {
    try {
      await h.loadLanguage(wanted)
    } catch {
      return [{ content: code, color: "" }]
    }
  }

  const theme: BundledTheme = isDark ? "github-dark" : "github-light"
  const result = h.codeToTokens(code, { lang: wanted, theme })

  const tokens: CodeToken[] = []
  for (let i = 0; i < result.tokens.length; i++) {
    if (i > 0) tokens.push({ content: "\n", color: "" })
    for (const token of result.tokens[i]) {
      tokens.push({ content: token.content, color: token.color || "" })
    }
  }
  return tokens
}

/** Highlight a fenced code block (used in writing mode for ``` blocks). */
export async function highlightCodeBlock(
  code: string,
  lang: string,
  isDark: boolean,
): Promise<CodeToken[]> {
  return highlightCode(code, lang || "text", isDark)
}
