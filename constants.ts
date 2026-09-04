import type { RisoTheme, WorkstationMode } from "~/types"
import { generateThemeHighlights, generateThemeRhymeColors } from "~/utils/themeColorGenerator"

export const UI_FONT_STACK = '"Space Mono", "Noto Sans TC", "Noto Sans SC", monospace'

export const FONT_CATEGORIES = ["Mono", "Sans-serif", "Serif", "Handwriting"] as const
export type FontCategory = (typeof FONT_CATEGORIES)[number]

export const FONT_OPTIONS = [
  { id: "courier-prime", name: "Courier Prime", family: '"Courier Prime", "Noto Sans TC", "Noto Sans SC", monospace', category: "Mono" as FontCategory },
  { id: "space-mono", name: "Space Mono", family: '"Space Mono", "Noto Sans TC", "Noto Sans SC", monospace', category: "Mono" as FontCategory },
  { id: "jetbrains", name: "JetBrains Mono", family: '"JetBrains Mono", "Noto Sans TC", "Noto Sans SC", monospace', category: "Mono" as FontCategory },
  { id: "fira-code", name: "Fira Code", family: '"Fira Code", "Noto Sans TC", "Noto Sans SC", monospace', category: "Mono" as FontCategory },
  { id: "ibm-plex-mono", name: "IBM Plex Mono", family: '"IBM Plex Mono", "Noto Sans TC", "Noto Sans SC", monospace', category: "Mono" as FontCategory },
  { id: "inter", name: "Inter", family: '"Inter", "Noto Sans TC", "Noto Sans SC", sans-serif', category: "Sans-serif" as FontCategory },
  { id: "dm-sans", name: "DM Sans", family: '"DM Sans", "Noto Sans TC", "Noto Sans SC", sans-serif', category: "Sans-serif" as FontCategory },
  { id: "plus-jakarta", name: "Plus Jakarta Sans", family: '"Plus Jakarta Sans", "Noto Sans TC", "Noto Sans SC", sans-serif', category: "Sans-serif" as FontCategory },
  { id: "helvetica", name: "Helvetica", family: 'Helvetica, "Helvetica Neue", Arial, sans-serif', category: "Sans-serif" as FontCategory },
  { id: "rubik", name: "Rubik", family: '"Rubik", "Noto Sans TC", "Noto Sans SC", sans-serif', category: "Sans-serif" as FontCategory },
  { id: "system", name: "System", family: "system-ui, -apple-system, sans-serif", category: "Sans-serif" as FontCategory },
  { id: "lora", name: "Lora", family: '"Lora", "Noto Sans TC", "Noto Sans SC", serif', category: "Serif" as FontCategory },
  { id: "merriweather", name: "Merriweather", family: '"Merriweather", "Noto Sans TC", "Noto Sans SC", serif', category: "Serif" as FontCategory },
  { id: "playfair", name: "Playfair Display", family: '"Playfair Display", "Noto Sans TC", "Noto Sans SC", serif', category: "Serif" as FontCategory },
  { id: "eb-garamond", name: "EB Garamond", family: '"EB Garamond", "Noto Sans TC", "Noto Sans SC", serif', category: "Serif" as FontCategory },
  { id: "caveat", name: "Caveat", family: '"Caveat", "Noto Sans TC", "Noto Sans SC", cursive', category: "Handwriting" as FontCategory },
] as const

export type FontId = (typeof FONT_OPTIONS)[number]["id"]

export function getFont(id: string): { id: string; name: string; family: string; category: FontCategory } {
  return (FONT_OPTIONS as readonly { id: string; name: string; family: string; category: FontCategory }[])
    .find((f) => f.id === id) ?? FONT_OPTIONS[1]
}

export const MODE_CONFIG: Record<
  WorkstationMode,
  { letter: string; label: string; shortcut?: string; maxWidth: number | null; lineHeight: number | null; defaultColor: string | null }
> = {
  write: { letter: "W", label: "Write", maxWidth: null, lineHeight: null, defaultColor: null },
  journal: { letter: "J", label: "Journal", shortcut: "⌘8", maxWidth: 640, lineHeight: 1.7, defaultColor: "#8A8175" },
  novel: { letter: "N", label: "Novel", shortcut: "⌘7", maxWidth: 720, lineHeight: 1.8, defaultColor: "#5B6470" },
}

function buildTheme(base: Omit<RisoTheme, "highlight" | "rhymeColors">): RisoTheme {
  return {
    ...base,
    highlight: generateThemeHighlights(base.accent, base.background),
    rhymeColors: generateThemeRhymeColors(base.accent, base.background),
  }
}

export const THEMES: RisoTheme[] = [
  {
    id: "syntax", name: "Syntax",
    text: "#1A1A1A", background: "#FDFDFD", accent: "#004E94",
    cursor: "#004E94", strikethrough: "#E6007A", selection: "rgba(0,78,148,0.15)",
    highlight: {
      noun: "#140A1A", pronoun: "#FF00FF", verb: "#3EAD00", adjective: "#FF6600",
      adverb: "#1414FF", preposition: "#E6D300", conjunction: "#004E94",
      article: "#22B14C", interjection: "#FF6EFF", url: "#5C0000",
      number: "#E6007A", hashtag: "#00E1D9",
    },
    rhymeColors: ["#E53030", "#238BE6", "#40A040", "#FD8A05", "#8B22A0", "#00A3C4", "#D61A5C", "#FCD116"],
  },
  buildTheme({
    id: "paper", name: "Paper",
    text: "#1A1A1A", background: "#FFFFFF", accent: "#2563EB",
    cursor: "#2563EB", strikethrough: "#DC2626", selection: "rgba(37,99,235,0.2)",
  }),
]

export const ARCHIVED_THEMES: RisoTheme[] = [
  buildTheme({ id: "classic", name: "Classic", text: "#333333", background: "#FDFBF7", accent: "#F15060", cursor: "#F15060", strikethrough: "#F15060", selection: "rgba(241,80,96,0.2)" }),
  buildTheme({ id: "blueprint", name: "Blueprint", text: "#FDFBF7", background: "#0078BF", accent: "#FFE800", cursor: "#FFE800", strikethrough: "#FFFFFF", selection: "rgba(255,232,0,0.3)" }),
  buildTheme({ id: "midnight", name: "Midnight", text: "#e8e8e8", background: "#1a1a2e", accent: "#00d9ff", cursor: "#00d9ff", strikethrough: "#ff79c6", selection: "rgba(0,217,255,0.2)" }),
  buildTheme({ id: "sepia", name: "Sepia", text: "#5c4b37", background: "#f4ecd8", accent: "#8b6914", cursor: "#8b6914", strikethrough: "#a65d3f", selection: "rgba(139,105,20,0.2)" }),
  buildTheme({ id: "terminal", name: "Terminal", text: "#00FF00", background: "#0C0C0C", accent: "#00FF00", cursor: "#00FF00", strikethrough: "#FF6600", selection: "rgba(0,255,0,0.2)" }),
  buildTheme({ id: "warmth", name: "Warmth", text: "#4A3728", background: "#FFF8F0", accent: "#D97706", cursor: "#D97706", strikethrough: "#DC2626", selection: "rgba(217,119,6,0.2)" }),
  buildTheme({ id: "ocean", name: "Ocean", text: "#E2E8F0", background: "#0F172A", accent: "#38BDF8", cursor: "#38BDF8", strikethrough: "#F472B6", selection: "rgba(56,189,248,0.2)" }),
  buildTheme({ id: "forest", name: "Forest", text: "#D4E5D4", background: "#1A2F1A", accent: "#4ADE80", cursor: "#4ADE80", strikethrough: "#FCA5A5", selection: "rgba(74,222,128,0.2)" }),
  buildTheme({ id: "flexoki-light", name: "Flexoki Light", text: "#100F0F", background: "#FFFCF0", accent: "#205EA6", cursor: "#100F0F", strikethrough: "#AF3029", selection: "rgba(32,94,166,0.2)" }),
  buildTheme({ id: "flexoki-dark", name: "Flexoki Dark", text: "#FFFCF0", background: "#100F0F", accent: "#4385BE", cursor: "#FFFCF0", strikethrough: "#D14D41", selection: "rgba(67,133,190,0.3)" }),
  buildTheme({ id: "apple-music", name: "Apple Music", text: "#1D1D1F", background: "#FFFFFF", accent: "#FC3C44", cursor: "#FC3C44", strikethrough: "#86868B", selection: "rgba(252, 60, 68, 0.15)" }),
  buildTheme({ id: "spotify", name: "Spotify", text: "#FFFFFF", background: "#121212", accent: "#1DB954", cursor: "#1DB954", strikethrough: "#535353", selection: "rgba(29, 185, 84, 0.25)" }),
  buildTheme({ id: "soundcloud", name: "SoundCloud", text: "#333333", background: "#FFFFFF", accent: "#FF5500", cursor: "#FF5500", strikethrough: "#999999", selection: "rgba(255, 85, 0, 0.12)" }),
  buildTheme({ id: "deezer", name: "Deezer", text: "#F5F5F5", background: "#121216", accent: "#A238FF", cursor: "#A238FF", strikethrough: "#555555", selection: "rgba(162, 56, 255, 0.25)" }),
]

export const ALL_THEMES: RisoTheme[] = [...THEMES, ...ARCHIVED_THEMES]

export function getTheme(id: string): RisoTheme {
  return ALL_THEMES.find((t) => t.id === id) ?? THEMES[0]
}

export const RHYME_COLORS = [
  "#D85B73", "#F3DD3E", "#34C6E3", "#B08D3B",
  "#4C7BE8", "#2EEA2B", "#E3952E", "#64BCEC",
] as const

// Default fresh-load text (Little Prince quote)
export const FRESH_LOAD_TEXT = `It is only with the heart that one can see rightly;
what is essential is invisible to the eye.`
