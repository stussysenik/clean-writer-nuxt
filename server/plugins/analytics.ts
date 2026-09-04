import { defineNitroPlugin } from "nitropack/runtime/plugin"
import { syncWritingData } from "../analytics/sync"
import { isDuckDBAvailable } from "../analytics/duckdb"

/**
 * Periodically sync SQLite writing data → Parquet → DuckDB so analytical
 * queries stay fresh. No-op (and interval never set) when DuckDB is
 * unavailable — analytics is a progressive enhancement.
 */
export default defineNitroPlugin(() => {
  if (!isDuckDBAvailable()) return

  // Initial sync, then every 60s. Interval is GC'd on server shutdown.
  syncWritingData()
  setInterval(() => {
    try {
      syncWritingData()
    } catch {
      // Swallow transient sync errors — never crash the server over analytics.
    }
  }, 60_000)
})
