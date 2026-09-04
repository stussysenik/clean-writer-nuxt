import { defineEventHandler, readBody } from "h3"
import { getDb } from "../../db"
import { requireSession } from "../../utils/session"
import { newId } from "../../utils/auth"

export default defineEventHandler(async (event) => {
  const { userId } = requireSession(event)
  const body = await readBody(event)
  const entryDate = typeof body.entryDate === "string" ? body.entryDate : new Date().toISOString().slice(0, 10)
  const content = typeof body.content === "string" ? body.content : ""
  const mood = typeof body.mood === "string" ? body.mood : null
  const writingDurationSeconds =
    typeof body.writingDurationSeconds === "number" ? body.writingDurationSeconds : 0

  const wordCount = countWords(content)
  const charCount = [...content].length

  const existing = getDb()
    .prepare("SELECT id FROM journal_entries WHERE userId = ? AND entryDate = ?")
    .get(userId, entryDate)

  if (existing) {
    const now = new Date().toISOString()
    getDb()
      .prepare(
        "UPDATE journal_entries SET content = ?, mood = ?, wordCount = ?, charCount = ?, writingDurationSeconds = ?, updatedAt = ? WHERE userId = ? AND entryDate = ?",
      )
      .run(content, mood, wordCount, charCount, writingDurationSeconds, now, userId, entryDate)
    return { id: (existing as { id: string }).id, userId, entryDate, updated: true }
  }

  const id = newId("journal")
  const now = new Date().toISOString()
  getDb()
    .prepare(
      "INSERT INTO journal_entries (id, userId, entryDate, content, mood, wordCount, charCount, writingDurationSeconds, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    )
    .run(id, userId, entryDate, content, mood, wordCount, charCount, writingDurationSeconds, now, now)

  return { id, userId, entryDate, updated: false }
})

function countWords(text: string): number {
  const trimmed = text.trim()
  if (!trimmed) return 0
  const seg = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter("en", { granularity: "word" }) : null
  if (seg) {
    let n = 0
    for (const s of seg.segment(trimmed)) {
      if (s.isWordLike) n++
    }
    return n
  }
  return trimmed.split(/\s+/).filter(Boolean).length
}
