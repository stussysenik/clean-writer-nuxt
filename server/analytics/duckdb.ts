import { createRequire } from "node:module"

/**
 * DuckDB is an optional native module. Load it the same way as better-sqlite3
 * (via createRequire so Nitro's bundler never touches the native binding) and
 * degrade gracefully if it's unavailable — analytics is a progressive
 * enhancement, not a hard dependency.
 *
 * Note: the npm `duckdb` package is callback-based and requires db.connect().
 * It is NOT synchronous like better-sqlite3, so we promisify the Connection.
 */
let DuckDB: any = null
try {
  const require = createRequire(import.meta.url)
  DuckDB = require("duckdb")
} catch {
  DuckDB = null
}

export function isDuckDBAvailable(): boolean {
  return DuckDB !== null
}

let _conn: any = null

export function getConnection(): any {
  if (!DuckDB) return null
  if (_conn) return _conn
  try {
    const db = new DuckDB.Database(":memory:")
    _conn = db.connect()
  } catch {
    _conn = null
  }
  return _conn
}

function promisify(fn: (cb: (err: any, result: any) => void) => void): Promise<any> {
  return new Promise((resolve, reject) => {
    fn((err: any, result: any) => {
      if (err) reject(err)
      else resolve(result)
    })
  })
}

/**
 * DuckDB returns BIGINT for aggregates (SUM, COUNT, CAST-as-BIGINT), which
 * JSON.stringify cannot serialize. Walk the rows and coerce BigInt → Number
 * so the results are safe to return from an API.
 */
function sanitize(rows: any[]): any[] {
  return rows.map((row) =>
    Object.fromEntries(
      Object.entries(row).map(([k, v]) => [k, typeof v === "bigint" ? Number(v) : v]),
    ),
  )
}

/** Run a query that returns rows. Params passed as positional varargs. */
export function query(sql: string, ...params: any[]): Promise<any[]> {
  const conn = getConnection()
  if (!conn) throw new Error("DuckDB is not available")
  return (promisify((cb) =>
    params.length ? conn.all(sql, ...params, cb) : conn.all(sql, cb),
  ) as Promise<any[]>).then(sanitize)
}

/** Run a statement that returns no rows. */
export function run(sql: string): Promise<void> {
  const conn = getConnection()
  if (!conn) throw new Error("DuckDB is not available")
  return promisify((cb) => conn.run(sql, cb)) as Promise<void>
}

/** Register a Parquet file as a queryable view. */
export function registerParquet(viewName: string, filePath: string): Promise<void> {
  const conn = getConnection()
  if (!conn) return Promise.resolve()
  return promisify((cb) =>
    conn.run(`CREATE OR REPLACE VIEW "${viewName}" AS SELECT * FROM read_parquet('${filePath}')`, cb),
  ) as Promise<void>
}
