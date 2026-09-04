import { defineEventHandler, getRouterParam } from "h3"
import { getDb } from "../../db"
import { requireSession } from "../../utils/session"

export default defineEventHandler(async (event) => {
  const { userId } = requireSession(event)
  const id = getRouterParam(event, "id")!
  // Cascade: documents in this project are deleted (FK CASCADE)
  getDb().prepare("DELETE FROM projects WHERE id = ? AND userId = ?").run(id, userId)
  return { ok: true }
})
