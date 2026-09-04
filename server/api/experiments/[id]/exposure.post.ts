import { defineEventHandler, readBody, createError } from "h3"
import { requireSession } from "../../../utils/session"
import { assignVariant, logEvent } from "../../../experiments/engine"

export default defineEventHandler(async (event) => {
  const { userId } = requireSession(event)
  const id = event.context.params?.id
  if (!id) throw createError({ statusCode: 400, statusMessage: "Missing experiment id" })

  const body = await readBody(event)
  const eventType = typeof body.eventType === "string" ? body.eventType : "exposure"
  const payload = typeof body.payload === "object" ? body.payload : undefined

  const variantId = assignVariant(id, userId)
  if (!variantId) throw createError({ statusCode: 404, statusMessage: "Experiment not found or not running" })

  logEvent(id, userId, variantId, eventType, payload)
  return { ok: true, variant: variantId }
})
