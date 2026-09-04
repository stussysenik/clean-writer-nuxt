import { defineEventHandler, readBody, createError, setCookie } from "h3"
import { getDb } from "../../db"
import { verifyPassword, generateToken } from "../../utils/auth"

const SESSION_COOKIE = "cw_session"
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 30

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const username = typeof body.username === "string" ? body.username.trim() : ""
  const password = typeof body.password === "string" ? body.password : ""

  const db = getDb()
  const row = db
    .prepare("SELECT id, username, passwordHash FROM users WHERE username = ?")
    .get(username) as { id: string; username: string; passwordHash: string } | undefined

  if (!row || !verifyPassword(password, row.passwordHash)) {
    throw createError({ statusCode: 401, statusMessage: "Invalid username or password" })
  }

  const token = generateToken()
  const now = new Date().toISOString()
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString()
  db.prepare("INSERT INTO sessions (token, userId, createdAt, expiresAt) VALUES (?, ?, ?, ?)").run(
    token,
    row.id,
    now,
    expiresAt,
  )

  setCookie(event, SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  })

  return { id: row.id, username: row.username }
})
