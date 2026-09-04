import { defineEventHandler, readBody } from "h3"
import { getDb } from "../../db"
import { requireSession } from "../../utils/session"
import { newId } from "../../utils/auth"

export default defineEventHandler(async (event) => {
  const { userId } = requireSession(event)
  const body = await readBody(event)
  const id = newId("proj")
  const now = new Date().toISOString()
  const title = typeof body.title === "string" ? body.title.trim() : "Untitled Project"
  const description = typeof body.description === "string" ? body.description : null

  const maxPos = getDb()
    .prepare("SELECT MAX(position) as m FROM projects WHERE userId = ?")
    .get(userId) as { m: number | null }

  getDb()
    .prepare(
      "INSERT INTO projects (id, userId, title, description, position, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?)",
    )
    .run(id, userId, title, description, (maxPos.m ?? -1) + 1, now, now)

  return { id, userId, title, description, position: (maxPos.m ?? -1) + 1, createdAt: now, updatedAt: now }
})
