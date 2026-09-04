import { defineEventHandler, createError } from "h3"
import { getDb } from "../../db"
import { getSession } from "../../utils/session"

export default defineEventHandler(async (event) => {
  const session = getSession(event)
  if (!session) {
    throw createError({ statusCode: 401, statusMessage: "Not authenticated" })
  }
  const row = getDb()
    .prepare("SELECT id, username, createdAt FROM users WHERE id = ?")
    .get(session.userId) as { id: string; username: string; createdAt: string } | undefined
  if (!row) {
    throw createError({ statusCode: 401, statusMessage: "User not found" })
  }
  return row
})
