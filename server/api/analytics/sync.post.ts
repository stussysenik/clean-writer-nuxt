import { defineEventHandler } from "h3"
import { requireSession } from "../../utils/session"
import { syncWritingData } from "../../analytics/sync"

export default defineEventHandler(async (event) => {
  requireSession(event)
  return syncWritingData()
})
