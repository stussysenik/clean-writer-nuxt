import { ref } from "vue"

export interface ExperimentAssignment {
  id: string
  slug: string
  name: string
  variantId: string | null
}

const experiments = ref<ExperimentAssignment[]>([])
const loaded = ref(false)

/**
 * Lightweight A/B testing client. Fetches running experiments with the current
 * user's assigned variants, then lets components read a variant and log
 * exposure/conversion events. State is module-level singleton — matches the
 * app's other composables (useAuth, useDocumentsStore).
 */
export function useExperiments() {
  async function load() {
    try {
      experiments.value = await $fetch<ExperimentAssignment[]>("/api/experiments")
    } catch {
      experiments.value = []
    } finally {
      loaded.value = true
    }
  }

  function variantFor(slug: string): string | null {
    return experiments.value.find((e) => e.slug === slug)?.variantId ?? null
  }

  async function track(slug: string, eventType: string, payload?: Record<string, unknown>) {
    const exp = experiments.value.find((e) => e.slug === slug)
    if (!exp) return
    try {
      await $fetch(`/api/experiments/${exp.id}/exposure`, {
        method: "POST",
        body: { eventType, payload },
      })
    } catch {
      // Analytics/tracking failures must never break UX.
    }
  }

  return { experiments, loaded, load, variantFor, track }
}
