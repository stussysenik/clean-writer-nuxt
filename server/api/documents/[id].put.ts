import { defineEventHandler, readBody, getRouterParam } from "h3"
import { getDb } from "../../db"
import { requireSession } from "../../utils/session"

export default defineEventHandler(async (event) => {
  const { userId } = requireSession(event)
  const id = getRouterParam(event, "id")!
  const body = await readBody(event)
  const now = new Date().toISOString()

  const existing = getDb().prepare("SELECT id FROM documents WHERE id = ? AND userId = ?").get(id, userId)
  if (!existing) return { ok: false }

  const fields: string[] = []
  const values: unknown[] = []
  if (typeof body.title === "string") { fields.push("title = ?"); values.push(body.title) }
  if (typeof body.docType === "string") { fields.push("docType = ?"); values.push(body.docType) }
  if (typeof body.position === "number") { fields.push("position = ?"); values.push(body.position) }
  if ("projectId" in body) { fields.push("projectId = ?"); values.push(body.projectId) }

  if (typeof body.content === "string") {
    fields.push("content = ?")
    values.push(body.content)
    fields.push("wordCount = ?")
    fields.push("charCount = ?")
    values.push(countWords(body.content))
    values.push([...body.content].length)
  }

  if (fields.length === 0) return { ok: true }
  fields.push("updatedAt = ?")
  values.push(now, id, userId)
  getDb().prepare(`UPDATE documents SET ${fields.join(", ")} WHERE id = ? AND userId = ?`).run(...values)
  return { ok: true }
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
