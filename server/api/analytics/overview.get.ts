import { defineEventHandler } from "h3"
import { requireSession } from "../../utils/session"
import { isDuckDBAvailable } from "../../analytics/duckdb"
import { syncWritingData } from "../../analytics/sync"
import { getOverview } from "../../analytics/queries"

export default defineEventHandler(async (event) => {
  const { userId } = requireSession(event)

  if (!isDuckDBAvailable()) {
    return { available: false, dailyWordCounts: [], streak: 0, velocity: 0 }
  }

  syncWritingData()
  return { available: true, ...getOverview(userId) }
})
