import { describe, it, expect, vi } from "vitest"

// Mock better-sqlite3 so we control the "source of truth" without a real file.
let mockRows: { documents: Array<Record<string, unknown>>; journal: Array<Record<string, unknown>> } = {
  documents: [],
  journal: [],
}
// better-sqlite3 passes SQL to prepare(); .all() is called with no args.
// Capture the SQL in prepare so .all() can route to the right mock rows.
const mockPrepare = vi.fn((sql: string) => ({
  get: vi.fn(),
  all: vi.fn(() => (sql.includes("journal_entries") ? mockRows.journal : mockRows.documents)),
  run: vi.fn(),
}))
vi.mock("../db", () => ({
  getDb: () => ({ prepare: mockPrepare }),
}))

const { syncWritingData } = await import("./sync")
const { getOverview } = await import("./queries")
const { isDuckDBAvailable } = await import("./duckdb")

describe("analytics pipeline", () => {
  it("is a no-op when DuckDB is unavailable", async () => {
    if (!isDuckDBAvailable()) {
      const result = await syncWritingData()
      expect(result.available).toBe(false)
    }
  })

  it("syncs SQLite rows to Parquet and queries them back through DuckDB", async () => {
    if (!isDuckDBAvailable()) return // skip gracefully in envs without duckdb

    const today = new Date().toISOString().slice(0, 10)
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10)
    mockRows = {
      documents: [
        { id: "d1", userId: "u1", wordCount: 100, charCount: 500, createdAt: today, updatedAt: today },
      ],
      journal: [
        { id: "j1", userId: "u1", entryDate: today, wordCount: 100, charCount: 500, mood: "happy", writingDurationSeconds: 600 },
        { id: "j2", userId: "u1", entryDate: yesterday, wordCount: 200, charCount: 900, mood: "focused", writingDurationSeconds: 1200 },
      ],
    }

    const result = await syncWritingData()
    expect(result.available).toBe(true)
    expect(result.documents).toBe(1)
    expect(result.journal).toBe(2)

    const overview = await getOverview("u1", 30)
    // velocity = total words / distinct days = 300 / 2 = 150
    expect(overview.velocity).toBe(150)
    expect(overview.dailyWordCounts).toHaveLength(2)
    // BigInt aggregates must be serialized as numbers, not 100n
    expect(typeof overview.dailyWordCounts[0].words).toBe("number")
  })
})
