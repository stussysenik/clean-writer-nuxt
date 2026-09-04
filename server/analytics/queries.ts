import { query } from "./duckdb"

export interface DailyCount {
  date: string
  words: number
}

export interface AnalyticsOverview {
  dailyWordCounts: DailyCount[]
  streak: number
  velocity: number
}

/**
 * Words written per day over the last `days` days, from journal entries
 * (the closest thing to a daily writing signal). Buckets by entryDate.
 */
export async function dailyWordCounts(userId: string, days: number): Promise<DailyCount[]> {
  return (await query(
    `SELECT entryDate AS date, SUM(wordCount) AS words
     FROM journal
     WHERE userId = ? AND entryDate::DATE >= (today() - (? || ' DAY')::INTERVAL)
     GROUP BY entryDate
     ORDER BY entryDate ASC`,
    userId,
    days,
  )) as DailyCount[]
}

/** Consecutive days (ending today or yesterday) with at least one journal entry. */
export async function writingStreak(userId: string): Promise<number> {
  const rows = (await query(
    `WITH days AS (
       SELECT DISTINCT entryDate::DATE AS d FROM journal WHERE userId = ?
     ),
     numbered AS (
       SELECT d, d - (ROW_NUMBER() OVER (ORDER BY d DESC)) * INTERVAL 1 DAY AS grp FROM days
     )
     SELECT COUNT(*) AS streak FROM numbered
     WHERE grp = (SELECT grp FROM numbered LIMIT 1)
     AND d >= today() - INTERVAL 1 DAY`,
    userId,
  )) as Array<{ streak: number }>
  return rows[0]?.streak ?? 0
}

/** Average words per day across all journal entries. */
export async function writingVelocity(userId: string): Promise<number> {
  const rows = (await query(
    `SELECT CASE WHEN COUNT(DISTINCT entryDate) > 0
              THEN CAST(SUM(wordCount) AS REAL) / COUNT(DISTINCT entryDate)
              ELSE 0 END AS velocity
     FROM journal WHERE userId = ?`,
    userId,
  )) as Array<{ velocity: number }>
  return Math.round(rows[0]?.velocity ?? 0)
}

export async function getOverview(userId: string, days = 30): Promise<AnalyticsOverview> {
  const [counts, streak, velocity] = await Promise.all([
    dailyWordCounts(userId, days),
    writingStreak(userId),
    writingVelocity(userId),
  ])
  return { dailyWordCounts: counts, streak, velocity }
}
