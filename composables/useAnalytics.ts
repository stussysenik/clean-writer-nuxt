import { ref } from "vue"

export interface DailyCount {
  date: string
  words: number
}

export interface AnalyticsOverview {
  available: boolean
  dailyWordCounts: DailyCount[]
  streak: number
  velocity: number
}

const overview = ref<AnalyticsOverview>({ available: false, dailyWordCounts: [], streak: 0, velocity: 0 })
const loading = ref(false)

/**
 * Writing analytics client. Surfaces the SQLite → DuckDB analytical overview
 * (daily word counts, streak, velocity). When DuckDB is unavailable the
 * server reports `available: false` and the UI can hide the analytics surface.
 */
export function useAnalytics() {
  async function refresh() {
    loading.value = true
    try {
      overview.value = await $fetch<AnalyticsOverview>("/api/analytics/overview")
    } catch {
      overview.value = { available: false, dailyWordCounts: [], streak: 0, velocity: 0 }
    } finally {
      loading.value = false
    }
  }

  return { overview, loading, refresh }
}
