import { createRequire } from "node:module"
import { fileURLToPath } from "node:url"
import { dirname, resolve } from "node:path"
import { mkdirSync } from "node:fs"

// better-sqlite3 is a native module — load it via CommonJS require at runtime
// so Nitro's bundler never touches it (bundling breaks the native binding).
const require = createRequire(import.meta.url)
const Database = require("better-sqlite3")

let _db: InstanceType<typeof Database> | null = null

function dbPath(): string {
  const here = dirname(fileURLToPath(import.meta.url))
  const dataDir = resolve(here, "..", "data")
  mkdirSync(dataDir, { recursive: true })
  return resolve(dataDir, "clean-writer.db")
}

export function getDb(): InstanceType<typeof Database> {
  if (_db) return _db

  const db = new Database(dbPath())
  db.pragma("journal_mode = WAL")
  db.pragma("foreign_keys = ON")
  migrate(db)
  _db = db
  return db
}

function migrate(db: InstanceType<typeof Database>): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id           TEXT PRIMARY KEY,
      username     TEXT NOT NULL UNIQUE,
      passwordHash TEXT NOT NULL,
      createdAt    TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token      TEXT PRIMARY KEY,
      userId     TEXT NOT NULL,
      createdAt  TEXT NOT NULL,
      expiresAt  TEXT NOT NULL,
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS user_settings (
      userId          TEXT PRIMARY KEY,
      themeId         TEXT,
      fontId          TEXT,
      fontSizeOffset  INTEGER NOT NULL DEFAULT 0,
      lineHeight      REAL,
      letterSpacing   REAL,
      paragraphSpacing REAL,
      highlightConfig TEXT,
      countingConfig  TEXT,
      languageMode    TEXT NOT NULL DEFAULT 'per-char',
      modeSettings    TEXT,
      customThemes    TEXT,
      themeOverrides  TEXT,
      updatedAt       TEXT NOT NULL,
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS projects (
      id          TEXT PRIMARY KEY,
      userId      TEXT NOT NULL,
      title       TEXT NOT NULL,
      description TEXT,
      position    INTEGER NOT NULL DEFAULT 0,
      createdAt   TEXT NOT NULL,
      updatedAt   TEXT NOT NULL,
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS documents (
      id        TEXT PRIMARY KEY,
      userId    TEXT NOT NULL,
      projectId TEXT,
      title     TEXT NOT NULL,
      content   TEXT NOT NULL DEFAULT '',
      docType   TEXT NOT NULL DEFAULT 'standalone',
      position  INTEGER NOT NULL DEFAULT 0,
      wordCount INTEGER NOT NULL DEFAULT 0,
      charCount INTEGER NOT NULL DEFAULT 0,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS journal_entries (
      id                   TEXT PRIMARY KEY,
      userId               TEXT NOT NULL,
      entryDate            TEXT NOT NULL,
      content              TEXT NOT NULL DEFAULT '',
      mood                 TEXT,
      wordCount            INTEGER NOT NULL DEFAULT 0,
      charCount            INTEGER NOT NULL DEFAULT 0,
      writingDurationSeconds INTEGER NOT NULL DEFAULT 0,
      createdAt            TEXT NOT NULL,
      updatedAt            TEXT NOT NULL,
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_documents_user ON documents(userId);
    CREATE INDEX IF NOT EXISTS idx_documents_project ON documents(projectId);
    CREATE INDEX IF NOT EXISTS idx_journal_user_date ON journal_entries(userId, entryDate);
    CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(userId);

    CREATE TABLE IF NOT EXISTS experiments (
      id           TEXT PRIMARY KEY,
      slug         TEXT NOT NULL UNIQUE,
      name         TEXT NOT NULL,
      status       TEXT NOT NULL DEFAULT 'draft',
      variants     TEXT NOT NULL,
      targetMetric TEXT,
      createdAt    TEXT NOT NULL,
      endedAt      TEXT
    );

    CREATE TABLE IF NOT EXISTS experiment_assignments (
      experimentId TEXT NOT NULL,
      userId       TEXT NOT NULL,
      variant      TEXT NOT NULL,
      assignedAt   TEXT NOT NULL,
      PRIMARY KEY (experimentId, userId),
      FOREIGN KEY (experimentId) REFERENCES experiments(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS experiment_events (
      id           TEXT PRIMARY KEY,
      experimentId TEXT NOT NULL,
      userId       TEXT NOT NULL,
      variant      TEXT NOT NULL,
      eventType    TEXT NOT NULL,
      payload      TEXT,
      createdAt    TEXT NOT NULL,
      FOREIGN KEY (experimentId) REFERENCES experiments(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_exp_events_experiment ON experiment_events(experimentId);
    CREATE INDEX IF NOT EXISTS idx_exp_assignments_experiment ON experiment_assignments(experimentId);

    -- Seed: login page tagline A/B test
    INSERT OR IGNORE INTO experiments (id, slug, name, status, variants, createdAt)
    VALUES (
      'exp_login_tagline',
      'login-tagline',
      'Login page tagline',
      'running',
      '[{"id":"control","weight":50,"config":{"tagline":"A forward-only typewriter."}},{"id":"analytics","weight":50,"config":{"tagline":"Write with insight. Built on DuckDB + SQLite analytics."}}]',
      datetime('now')
    );
  `)
}
