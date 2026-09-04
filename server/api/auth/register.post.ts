import { defineEventHandler, readBody, createError, setCookie } from "h3"
import { getDb } from "../../db"
import { hashPassword, generateToken, newId } from "../../utils/auth"

const SESSION_COOKIE = "cw_session"
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 30 // 30 days

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const username = typeof body.username === "string" ? body.username.trim() : ""
  const password = typeof body.password === "string" ? body.password : ""

  if (username.length < 2) {
    throw createError({ statusCode: 400, statusMessage: "Username must be at least 2 characters" })
  }
  if (password.length < 1) {
    throw createError({ statusCode: 400, statusMessage: "Password is required" })
  }

  const db = getDb()

  const existing = db.prepare("SELECT id FROM users WHERE username = ?").get(username)
  if (existing) {
    throw createError({ statusCode: 409, statusMessage: "Username already taken" })
  }

  const id = newId("user")
  const now = new Date().toISOString()
  db.prepare("INSERT INTO users (id, username, passwordHash, createdAt) VALUES (?, ?, ?, ?)").run(
    id,
    username,
    hashPassword(password),
    now,
  )

  // Create default settings row
  db.prepare("INSERT INTO user_settings (userId, updatedAt) VALUES (?, ?)").run(id, now)

  const token = generateToken()
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString()
  db.prepare("INSERT INTO sessions (token, userId, createdAt, expiresAt) VALUES (?, ?, ?, ?)").run(
    token,
    id,
    now,
    expiresAt,
  )

  setCookie(event, SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  })

  return { id, username }
})
