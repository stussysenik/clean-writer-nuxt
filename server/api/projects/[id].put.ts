import { defineEventHandler, readBody, getRouterParam } from "h3"
import { getDb } from "../../db"
import { requireSession } from "../../utils/session"

export default defineEventHandler(async (event) => {
  const { userId } = requireSession(event)
  const id = getRouterParam(event, "id")!
  const body = await readBody(event)
  const now = new Date().toISOString()

  const existing = getDb().prepare("SELECT id FROM projects WHERE id = ? AND userId = ?").get(id, userId)
  if (!existing) return { ok: false }

  const fields: string[] = []
  const values: unknown[] = []
  if (typeof body.title === "string") { fields.push("title = ?"); values.push(body.title) }
  if ("description" in body) { fields.push("description = ?"); values.push(body.description) }
  if (typeof body.position === "number") { fields.push("position = ?"); values.push(body.position) }
  if (fields.length === 0) return { ok: true }

  fields.push("updatedAt = ?")
  values.push(now, id, userId)
  getDb().prepare(`UPDATE projects SET ${fields.join(", ")} WHERE id = ? AND userId = ?`).run(...values)
  return { ok: true }
})
