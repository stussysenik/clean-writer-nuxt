import { defineEventHandler, readBody, createError } from "h3"
import { requireSession } from "../../utils/session"
import { createExperiment } from "../../experiments/store"

export default defineEventHandler(async (event) => {
  requireSession(event)
  const body = await readBody(event)

  const slug = typeof body.slug === "string" ? body.slug.trim() : ""
  const name = typeof body.name === "string" ? body.name.trim() : ""
  const variants = Array.isArray(body.variants) ? body.variants : []

  if (!slug || !name || variants.length < 2) {
    throw createError({
      statusCode: 400,
      statusMessage: "slug, name, and at least 2 variants are required",
    })
  }

  return createExperiment({
    slug,
    name,
    variants,
    targetMetric: typeof body.targetMetric === "string" ? body.targetMetric : undefined,
  })
})
