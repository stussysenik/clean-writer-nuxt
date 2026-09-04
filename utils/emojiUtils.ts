// Regex to detect emoji characters (supports Unicode emoji properties)
const EMOJI_REGEX = /(\p{Emoji_Presentation}|\p{Extended_Pictographic})/gu

/** Convert emoji to UTF code (e.g., "😀" → "U+1F600") */
export function emojiToUTF(emoji: string): string {
  const cps: string[] = []
  for (const codePoint of emoji) {
    cps.push(codePoint.codePointAt(0)!.toString(16).toUpperCase())
  }
  return cps.length ? `U+${cps.join(" ")}` : emoji
}

/** Convert UTF code back to emoji (e.g., "U+1F600" → "😀") */
export function utfToEmoji(utfCode: string): string {
  const hex = utfCode.replace(/^U\+/i, "")
  try {
    const codePoints = hex.split(/[\s-]+/).map((h) => parseInt(h, 16))
    return String.fromCodePoint(...codePoints)
  } catch {
    return utfCode
  }
}

export function containsEmoji(text: string): boolean {
  return EMOJI_REGEX.test(text)
}

export function extractEmojis(text: string): Array<{ emoji: string; utf: string; index: number }> {
  const results: Array<{ emoji: string; utf: string; index: number }> = []
  const regex = new RegExp(EMOJI_REGEX)
  let match
  while ((match = regex.exec(text)) !== null) {
    results.push({ emoji: match[0], utf: emojiToUTF(match[0]), index: match.index })
  }
  return results
}

export function replaceEmojisWithUTF(text: string): string {
  return text.replace(EMOJI_REGEX, (emoji) => emojiToUTF(emoji))
}

export function replaceUTFWithEmojis(text: string): string {
  return text.replace(/U\+([0-9A-Fa-f]+(?:[\s-][0-9A-Fa-f]+)*)/gi, (_match, hex) => {
    try {
      const codePoints = hex.split(/[\s-]+/).map((h: string) => parseInt(h, 16))
      return String.fromCodePoint(...codePoints)
    } catch {
      return _match
    }
  })
}

export function countEmojis(text: string): number {
  const matches = text.match(EMOJI_REGEX)
  return matches ? matches.length : 0
}
