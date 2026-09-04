import { defineEventHandler, readBody } from "h3"
import { getDb } from "../../db"
import { requireSession } from "../../utils/session"

const JSON_FIELDS = [
  "highlightConfig",
  "countingConfig",
  "modeSettings",
  "customThemes",
  "themeOverrides",
] as const

const NUM_FIELDS = ["fontSizeOffset", "lineHeight", "letterSpacing", "paragraphSpacing"] as const
const STR_FIELDS = ["themeId", "fontId", "languageMode"] as const

export default defineEventHandler(async (event) => {
  const { userId } = requireSession(event)
  const body = await readBody(event)
  const now = new Date().toISOString()

  const existing = getDb().prepare("SELECT userId FROM user_settings WHERE userId = ?").get(userId)

  const fields: string[] = []
  const values: unknown[] = []

  for (const f of STR_FIELDS) {
    if (typeof (body as any)[f] === "string") {
      fields.push(`${f} = ?`)
      values.push((body as any)[f])
    }
  }
  for (const f of NUM_FIELDS) {
    if (typeof (body as any)[f] === "number") {
      fields.push(`${f} = ?`)
      values.push((body as any)[f])
    }
  }
  for (const f of JSON_FIELDS) {
    if ((body as any)[f] !== undefined) {
      fields.push(`${f} = ?`)
      values.push(JSON.stringify((body as any)[f] ?? null))
    }
  }

  if (fields.length === 0) return { ok: true }

  if (existing) {
    fields.push("updatedAt = ?")
    values.push(now, userId)
    getDb().prepare(`UPDATE user_settings SET ${fields.join(", ")} WHERE userId = ?`).run(...values)
  } else {
    const cols = [...fields.map((f) => f.replace(" = ?", "")), "updatedAt"]
    const placeholders = cols.map(() => "?").join(", ")
    values.push(now)
    getDb()
      .prepare(`INSERT INTO user_settings (userId, ${cols.join(", ")}) VALUES (?, ${placeholders})`)
      .run(userId, ...values)
  }

  return { ok: true }
})
