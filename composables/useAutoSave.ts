import { ref } from "vue"

type SaveState = "idle" | "pending" | "saving" | "saved" | "error"

/**
 * Debounced auto-save. Call `request()` whenever content changes;
 * it flushes after `delay` ms of quiet. `flush()` forces an immediate save.
 */
export function useAutoSave(saveFn: () => Promise<void>, delay = 1500) {
  const saveState = ref<SaveState>("idle")
  let timer: ReturnType<typeof setTimeout> | null = null
  let pending = false
  let inflight = false

  async function run() {
    if (inflight) { pending = true; return }
    inflight = true
    saveState.value = "saving"
    try {
      await saveFn()
      saveState.value = "saved"
    } catch {
      saveState.value = "error"
    } finally {
      inflight = false
      if (pending) {
        pending = false
        void run()
      }
    }
  }

  function request() {
    saveState.value = "pending"
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => { void run() }, delay)
  }

  async function flush() {
    if (timer) { clearTimeout(timer); timer = null }
    await run()
  }

  function dispose() {
    if (timer) clearTimeout(timer)
  }

  return { saveState, request, flush, dispose }
}
