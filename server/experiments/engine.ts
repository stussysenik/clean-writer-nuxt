import { createHash } from "node:crypto"
import { getDb } from "../db"
import { newId } from "../utils/auth"

export interface VariantConfig {
  id: string
  weight: number
  config: Record<string, unknown>
}

export interface Experiment {
  id: string
  slug: string
  name: string
  status: "draft" | "running" | "ended"
  variants: string
  targetMetric: string | null
  createdAt: string
  endedAt: string | null
}

/**
 * Deterministic integer in [0, 100) from user + experiment.
 * Same input always yields the same bucket → sticky assignment without
 * needing the DB, though we persist it for analytics joins.
 */
function bucket(userId: string, experimentId: string): number {
  const h = createHash("sha256").update(`${experimentId}:${userId}`).digest()
  // Read first 4 bytes as uint32, mod 100
  return h.readUInt32BE(0) % 100
}

/** Map a bucket [0,100) to a variant using cumulative weight ranges. */
function resolveVariant(variants: VariantConfig[], b: number): VariantConfig {
  const total = variants.reduce((s, v) => s + v.weight, 0)
  let cursor = 0
  for (const v of variants) {
    cursor += (v.weight / total) * 100
    if (b < cursor) return v
  }
  return variants[variants.length - 1]
}

/** Assign (or fetch existing) variant for a user on an experiment. */
export function assignVariant(experimentId: string, userId: string): string | null {
  const db = getDb()
  const existing = db
    .prepare("SELECT variant FROM experiment_assignments WHERE experimentId = ? AND userId = ?")
    .get(experimentId, userId) as { variant: string } | undefined
  if (existing) return existing.variant

  const exp = db.prepare("SELECT * FROM experiments WHERE id = ?").get(experimentId) as Experiment | undefined
  if (!exp || exp.status !== "running") return null

  const variants = JSON.parse(exp.variants) as VariantConfig[]
  const variant = resolveVariant(variants, bucket(userId, experimentId))

  db.prepare(
    "INSERT INTO experiment_assignments (experimentId, userId, variant, assignedAt) VALUES (?, ?, ?, ?)",
  ).run(experimentId, userId, variant.id, new Date().toISOString())

  return variant.id
}

/** Variant config (the `config` blob) for a user's assigned variant, or null. */
export function getVariantConfig(experimentId: string, userId: string): Record<string, unknown> | null {
  const db = getDb()
  const exp = db.prepare("SELECT * FROM experiments WHERE id = ?").get(experimentId) as Experiment | undefined
  if (!exp || exp.status !== "running") return null

  const assignment = db
    .prepare("SELECT variant FROM experiment_assignments WHERE experimentId = ? AND userId = ?")
    .get(experimentId, userId) as { variant: string } | undefined

  const assignedId = assignment?.variant ?? assignVariant(experimentId, userId)
  if (!assignedId) return null

  const variants = JSON.parse(exp.variants) as VariantConfig[]
  return variants.find((v) => v.id === assignedId)?.config ?? null
}

/** Log an exposure / conversion event. */
export function logEvent(
  experimentId: string,
  userId: string,
  variant: string,
  eventType: string,
  payload?: Record<string, unknown>,
): void {
  getDb()
    .prepare(
      "INSERT INTO experiment_events (id, experimentId, userId, variant, eventType, payload, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)",
    )
    .run(
      newId("evt"),
      experimentId,
      userId,
      variant,
      eventType,
      payload ? JSON.stringify(payload) : null,
      new Date().toISOString(),
    )
}

/** All running experiments. */
export function getActiveExperiments(): Experiment[] {
  return getDb()
    .prepare("SELECT * FROM experiments WHERE status = 'running' ORDER BY createdAt ASC")
    .all() as Experiment[]
}
