import { getDb } from "../db"
import { newId } from "../utils/auth"
import type { Experiment } from "./engine"

export interface CreateExperimentInput {
  slug: string
  name: string
  variants: Array<{ id: string; weight: number; config: Record<string, unknown> }>
  targetMetric?: string
}

export function createExperiment(input: CreateExperimentInput): Experiment {
  const db = getDb()
  const id = newId("exp")
  const now = new Date().toISOString()
  db.prepare(
    "INSERT INTO experiments (id, slug, name, status, variants, targetMetric, createdAt) VALUES (?, ?, ?, 'draft', ?, ?, ?)",
  ).run(id, input.slug, input.name, JSON.stringify(input.variants), input.targetMetric ?? null, now)
  return db.prepare("SELECT * FROM experiments WHERE id = ?").get(id) as Experiment
}

export function setExperimentStatus(
  id: string,
  status: "draft" | "running" | "ended",
): Experiment | null {
  const db = getDb()
  const endedAt = status === "ended" ? new Date().toISOString() : null
  db.prepare("UPDATE experiments SET status = ?, endedAt = ? WHERE id = ?").run(status, endedAt, id)
  return db.prepare("SELECT * FROM experiments WHERE id = ?").get(id) as Experiment | null
}

export function listExperiments(): Experiment[] {
  return getDb().prepare("SELECT * FROM experiments ORDER BY createdAt ASC").all() as Experiment[]
}

export function getExperimentBySlug(slug: string): Experiment | null {
  return getDb().prepare("SELECT * FROM experiments WHERE slug = ?").get(slug) as Experiment | null
}
