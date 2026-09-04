import { defineEventHandler, getRouterParam } from "h3"
import { getDb } from "../../db"
import { requireSession } from "../../utils/session"

export default defineEventHandler(async (event) => {
  const { userId } = requireSession(event)
  const id = getRouterParam(event, "id")!
  getDb().prepare("DELETE FROM journal_entries WHERE id = ? AND userId = ?").run(id, userId)
  return { ok: true }
})
