import { defineEventHandler, readBody, createError } from "h3"
import { requireSession } from "../../utils/session"
import { setExperimentStatus } from "../../experiments/store"

export default defineEventHandler(async (event) => {
  requireSession(event)
  const id = event.context.params?.id
  if (!id) throw createError({ statusCode: 400, statusMessage: "Missing experiment id" })

  const body = await readBody(event)
  const status = typeof body.status === "string" ? body.status : ""

  if (!["draft", "running", "ended"].includes(status)) {
    throw createError({ statusCode: 400, statusMessage: "status must be draft | running | ended" })
  }

  const updated = setExperimentStatus(id, status as "draft" | "running" | "ended")
  if (!updated) throw createError({ statusCode: 404, statusMessage: "Experiment not found" })
  return updated
})
