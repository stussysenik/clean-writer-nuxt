import { defineEventHandler, getQuery } from "h3"
import { getDb } from "../../db"
import { requireSession } from "../../utils/session"

export default defineEventHandler(async (event) => {
  const { userId } = requireSession(event)
  const q = getQuery(event)
  const projectId = typeof q.projectId === "string" ? q.projectId : null

  if (projectId) {
    return getDb()
      .prepare("SELECT * FROM documents WHERE userId = ? AND projectId = ? ORDER BY position ASC, createdAt ASC")
      .all(userId, projectId)
  }
  return getDb()
    .prepare("SELECT * FROM documents WHERE userId = ? ORDER BY position ASC, createdAt ASC")
    .all(userId)
})
