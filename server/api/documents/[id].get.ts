import { defineEventHandler, getRouterParam } from "h3"
import { getDb } from "../../db"
import { requireSession } from "../../utils/session"

export default defineEventHandler(async (event) => {
  const { userId } = requireSession(event)
  const id = getRouterParam(event, "id")!
  const row = getDb().prepare("SELECT * FROM documents WHERE id = ? AND userId = ?").get(id, userId)
  return row ?? null
})
