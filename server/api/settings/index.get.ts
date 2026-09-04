import { defineEventHandler } from "h3"
import { getDb } from "../../db"
import { requireSession } from "../../utils/session"

export default defineEventHandler(async (event) => {
  const { userId } = requireSession(event)
  const row = getDb().prepare("SELECT * FROM user_settings WHERE userId = ?").get(userId) as
    | Record<string, unknown>
    | undefined

  if (!row) return null

  return {
    userId: row.userId,
    themeId: row.themeId ?? null,
    fontId: row.fontId ?? null,
    fontSizeOffset: row.fontSizeOffset ?? 0,
    lineHeight: row.lineHeight ?? null,
    letterSpacing: row.letterSpacing ?? null,
    paragraphSpacing: row.paragraphSpacing ?? null,
    highlightConfig: row.highlightConfig ? JSON.parse(row.highlightConfig as string) : null,
    countingConfig: row.countingConfig ? JSON.parse(row.countingConfig as string) : null,
    languageMode: row.languageMode ?? "per-char",
    modeSettings: row.modeSettings ? JSON.parse(row.modeSettings as string) : null,
    customThemes: row.customThemes ? JSON.parse(row.customThemes as string) : null,
    themeOverrides: row.themeOverrides ? JSON.parse(row.themeOverrides as string) : null,
    updatedAt: row.updatedAt,
  }
})
