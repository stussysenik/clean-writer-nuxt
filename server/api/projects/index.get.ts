import { defineEventHandler } from "h3"
import { getDb } from "../../db"
import { requireSession } from "../../utils/session"

export default defineEventHandler(async (event) => {
  const { userId } = requireSession(event)
  const rows = getDb()
    .prepare("SELECT * FROM projects WHERE userId = ? ORDER BY position ASC, createdAt ASC")
    .all(userId)
  return rows
})
