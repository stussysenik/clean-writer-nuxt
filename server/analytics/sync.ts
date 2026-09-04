import { resolve } from "node:path"
import { mkdirSync } from "node:fs"
import { getDb } from "../db"
import { getConnection, isDuckDBAvailable, registerParquet } from "./duckdb"

function analyticsDir(): string {
  const here = resolve(process.cwd(), "data", "analytics")
  mkdirSync(here, { recursive: true })
  return here
}

interface Column {
  name: string
  type: string
}

const promisify = <T>(fn: (cb: (err: any, result: any) => void) => void): Promise<T> =>
  new Promise((resolveP, rejectP) => fn((err, result) => (err ? rejectP(err) : resolveP(result as T))))

/**
 * Robust SQLite → Parquet export. Creates a temp DuckDB table with the given
 * columns, inserts the rows via a prepared statement, then COPYs to Parquet.
 * The duckdb node API is callback-based: conn.prepare(sql, cb) → stmt.run(...args, cb).
 */
async function exportToParquet(rows: Array<Record<string, unknown>>, columns: Column[], filePath: string): Promise<void> {
  const conn = getConnection()
  if (!conn || rows.length === 0) return

  const colDefs = columns.map((c) => `"${c.name}" ${c.type}`).join(", ")
  await promisify((cb) => conn.run(`CREATE OR REPLACE TABLE _sync (${colDefs})`, cb))

  const placeholders = columns.map(() => "?").join(", ")
  const stmt = await promisify<any>((cb) => conn.prepare(`INSERT INTO _sync VALUES (${placeholders})`, cb))
  for (const row of rows) {
    await promisify((cb) => stmt.run(...columns.map((c) => row[c.name] ?? null), cb))
  }

  await promisify((cb) => conn.run(`COPY _sync TO '${filePath}' (FORMAT PARQUET)`, cb))
  await promisify((cb) => conn.run("DROP TABLE _sync", cb))
}

export interface SyncResult {
  available: boolean
  documents: number
  journal: number
}

/**
 * Export SQLite writing data → Parquet, then register as DuckDB views.
 * This is the SQLite (OLTP) → Parquet → DuckDB (OLAP) synergy:
 * SQLite remains the source of truth; DuckDB gets a columnar copy for
 * fast analytical aggregation.
 */
export async function syncWritingData(): Promise<SyncResult> {
  const result: SyncResult = { available: isDuckDBAvailable(), documents: 0, journal: 0 }
  if (!result.available) return result

  const dir = analyticsDir()
  const docsPath = resolve(dir, "documents.parquet")
  const journalPath = resolve(dir, "journal.parquet")

  const docs = getDb()
    .prepare("SELECT id, userId, wordCount, charCount, createdAt, updatedAt FROM documents")
    .all() as Array<Record<string, unknown>>
  const journal = getDb()
    .prepare("SELECT id, userId, entryDate, wordCount, charCount, mood, writingDurationSeconds FROM journal_entries")
    .all() as Array<Record<string, unknown>>

  await exportToParquet(
    docs,
    [
      { name: "id", type: "TEXT" },
      { name: "userId", type: "TEXT" },
      { name: "wordCount", type: "INTEGER" },
      { name: "charCount", type: "INTEGER" },
      { name: "createdAt", type: "TEXT" },
      { name: "updatedAt", type: "TEXT" },
    ],
    docsPath,
  )

  await exportToParquet(
    journal,
    [
      { name: "id", type: "TEXT" },
      { name: "userId", type: "TEXT" },
      { name: "entryDate", type: "TEXT" },
      { name: "wordCount", type: "INTEGER" },
      { name: "charCount", type: "INTEGER" },
      { name: "mood", type: "TEXT" },
      { name: "writingDurationSeconds", type: "INTEGER" },
    ],
    journalPath,
  )

  await registerParquet("documents", docsPath)
  await registerParquet("journal", journalPath)

  result.documents = docs.length
  result.journal = journal.length
  return result
}
