/**
 * WCAG Color Contrast Utilities
 * Implements relative luminance and contrast ratio calculations
 */

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const cleanHex = hex.replace(/^#/, "")
  const fullHex =
    cleanHex.length === 3 ? cleanHex.split("").map((c) => c + c).join("") : cleanHex
  if (fullHex.length !== 6) return null
  const result = /^([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(fullHex)
  return result
    ? { r: parseInt(result[1], 16), g: parseInt(result[2], 16), b: parseInt(result[3], 16) }
    : null
}

function getRelativeLuminance(hex: string): number {
  const rgb = hexToRgb(hex)
  if (!rgb) return 0
  const rsRGB = rgb.r / 255
  const gsRGB = rgb.g / 255
  const bsRGB = rgb.b / 255
  const rL = rsRGB <= 0.03928 ? rsRGB / 12.92 : Math.pow((rsRGB + 0.055) / 1.055, 2.4)
  const gL = gsRGB <= 0.03928 ? gsRGB / 12.92 : Math.pow((gsRGB + 0.055) / 1.055, 2.4)
  const bL = bsRGB <= 0.03928 ? bsRGB / 12.92 : Math.pow((bsRGB + 0.055) / 1.055, 2.4)
  return 0.2126 * rL + 0.7152 * gL + 0.0722 * bL
}

export function getContrastRatio(fg: string, bg: string): number {
  const lum1 = getRelativeLuminance(fg)
  const lum2 = getRelativeLuminance(bg)
  const lighter = Math.max(lum1, lum2)
  const darker = Math.min(lum1, lum2)
  return (lighter + 0.05) / (darker + 0.05)
}

export function meetsMinimumContrast(fg: string, bg: string, threshold = 3): boolean {
  return getContrastRatio(fg, bg) >= threshold
}

export function isDarkBackground(hex: string): boolean {
  return getRelativeLuminance(hex) < 0.18
}

export function formatContrastRatio(ratio: number): string {
  return `${ratio.toFixed(2)}:1`
}

function getContrastAwareColor(backgroundColor: string, preferredColor: string, minContrast = 2.08): string {
  const ratio = getContrastRatio(preferredColor, backgroundColor)
  if (ratio >= minContrast) return preferredColor
  return getRelativeLuminance(backgroundColor) > 0.5 ? "#1A1A1A" : "#F5F5F5"
}

/** Optimal icon color for a theme — visible against the background. */
export function getIconColor(bg: string, text: string): string {
  return getContrastAwareColor(bg, text, 3.0)
}

export function averageHighlightColor(highlight: {
  noun: string
  pronoun: string
  verb: string
  adjective: string
  adverb: string
  preposition: string
  conjunction: string
  article: string
  interjection: string
}): string {
  const colors = [
    highlight.noun,
    highlight.pronoun,
    highlight.verb,
    highlight.adjective,
    highlight.adverb,
    highlight.preposition,
    highlight.conjunction,
    highlight.article,
    highlight.interjection,
  ]
  let totalR = 0, totalG = 0, totalB = 0, count = 0
  for (const hex of colors) {
    const rgb = hexToRgb(hex)
    if (rgb) {
      totalR += rgb.r
      totalG += rgb.g
      totalB += rgb.b
      count++
    }
  }
  if (count === 0) return "#888888"
  const avgR = Math.round(totalR / count)
  const avgG = Math.round(totalG / count)
  const avgB = Math.round(totalB / count)
  const h = (n: number) => n.toString(16).padStart(2, "0")
  return `#${h(avgR)}${h(avgG)}${h(avgB)}`
}
