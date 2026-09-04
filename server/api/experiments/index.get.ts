import { defineEventHandler } from "h3"
import { requireSession } from "../../utils/session"
import { getActiveExperiments, assignVariant } from "../../experiments/engine"

export default defineEventHandler(async (event) => {
  const { userId } = requireSession(event)
  const experiments = getActiveExperiments()

  return experiments.map((exp) => ({
    id: exp.id,
    slug: exp.slug,
    name: exp.name,
    variantId: assignVariant(exp.id, userId),
  }))
})
