import { defineEventHandler, deleteCookie } from "h3"
import { getDb } from "../../db"
import { getSession } from "../../utils/session"

const SESSION_COOKIE = "cw_session"

export default defineEventHandler(async (event) => {
  const session = getSession(event)
  if (session) {
    getDb().prepare("DELETE FROM sessions WHERE token = ?").run(session.token)
  }
  deleteCookie(event, SESSION_COOKIE)
  return { ok: true }
})
