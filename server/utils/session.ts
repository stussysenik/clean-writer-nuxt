import { H3Event, createError } from "h3"
import { getCookie } from "h3"
import { getDb } from "../db"

export interface Session {
  token: string
  userId: string
}

export function getSession(event: H3Event): Session | null {
  const token = getCookie(event, "cw_session")
  if (!token) return null

  const row = getDb()
    .prepare("SELECT token, userId, expiresAt FROM sessions WHERE token = ?")
    .get(token) as { token: string; userId: string; expiresAt: string } | undefined

  if (!row) return null

  // Expired? Clean it up.
  if (new Date(row.expiresAt).getTime() < Date.now()) {
    getDb().prepare("DELETE FROM sessions WHERE token = ?").run(token)
    return null
  }

  return { token: row.token, userId: row.userId }
}

/** Require a session or throw 401 */
export function requireSession(event: H3Event): Session {
  const session = getSession(event)
  if (!session) {
    throw createError({ statusCode: 401, statusMessage: "Not authenticated" })
  }
  return session
}
