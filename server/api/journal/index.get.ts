import { defineEventHandler, getQuery } from "h3"
import { getDb } from "../../db"
import { requireSession } from "../../utils/session"

export default defineEventHandler(async (event) => {
  const { userId } = requireSession(event)
  const q = getQuery(event)
  const date = typeof q.date === "string" ? q.date : null

  if (date) {
    const row = getDb()
      .prepare("SELECT * FROM journal_entries WHERE userId = ? AND entryDate = ?")
      .get(userId, date)
    return row ? [row] : []
  }

  const from = typeof q.from === "string" ? q.from : null
  const to = typeof q.to === "string" ? q.to : null
  if (from && to) {
    return getDb()
      .prepare("SELECT * FROM journal_entries WHERE userId = ? AND entryDate >= ? AND entryDate <= ? ORDER BY entryDate DESC")
      .all(userId, from, to)
  }

  return getDb()
    .prepare("SELECT * FROM journal_entries WHERE userId = ? ORDER BY entryDate DESC")
    .all(userId)
})
