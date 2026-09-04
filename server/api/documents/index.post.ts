import { defineEventHandler, readBody } from "h3"
import { getDb } from "../../db"
import { requireSession } from "../../utils/session"
import { newId } from "../../utils/auth"

export default defineEventHandler(async (event) => {
  const { userId } = requireSession(event)
  const body = await readBody(event)
  const id = newId("doc")
  const now = new Date().toISOString()
  const title = typeof body.title === "string" ? body.title.trim() : "Untitled"
  const content = typeof body.content === "string" ? body.content : ""
  const docType = typeof body.docType === "string" ? body.docType : "standalone"
  const projectId = typeof body.projectId === "string" ? body.projectId : null

  const maxPos = getDb()
    .prepare("SELECT MAX(position) as m FROM documents WHERE userId = ?")
    .get(userId) as { m: number | null }

  const position = (maxPos.m ?? -1) + 1
  const wordCount = countWords(content)
  const charCount = [...content].length

  getDb()
    .prepare(
      "INSERT INTO documents (id, userId, projectId, title, content, docType, position, wordCount, charCount, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    )
    .run(id, userId, projectId, title, content, docType, position, wordCount, charCount, now, now)

  return { id, userId, projectId, title, content, docType, position, wordCount, charCount, createdAt: now, updatedAt: now }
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
