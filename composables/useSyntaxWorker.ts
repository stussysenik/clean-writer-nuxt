import type { SyntaxAnalysis, SongAnalysis, SyntaxSets } from "~/types"
import { toSyntaxSets } from "~/types"

type Pending = {
  resolve: (value: unknown) => void
  reject: (reason?: unknown) => void
  timer: ReturnType<typeof setTimeout>
}

const TIMEOUT_MS = 8000

export function useSyntaxWorker() {
  let worker: Worker | null = null
  let nextId = 1
  const pending = new Map<number, Pending>()

  function ensureWorker(): Worker {
    if (worker) return worker
    worker = new Worker(new URL("../workers/syntaxWorker.ts", import.meta.url), { type: "module" })
    worker.onmessage = (e: MessageEvent) => {
      const data = e.data as { type: string; id: number; result: unknown }
      const req = pending.get(data.id)
      if (!req) return
      clearTimeout(req.timer)
      pending.delete(data.id)
      req.resolve(data.result)
    }
    worker.onerror = () => {
      for (const [, req] of pending) {
        clearTimeout(req.timer)
        req.reject(new Error("Worker error"))
      }
      pending.clear()
    }
    return worker
  }

  function request<T>(payload: Record<string, unknown>): Promise<T> {
    const w = ensureWorker()
    const id = nextId++
    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.delete(id)
        reject(new Error("Worker request timed out"))
      }, TIMEOUT_MS)
      pending.set(id, { resolve: resolve as (v: unknown) => void, reject, timer })
      w.postMessage({ ...payload, id })
    })
  }

  async function analyze(text: string): Promise<SyntaxAnalysis> {
    return request<SyntaxAnalysis>({ type: "syntax", text })
  }

  async function analyzeSong(text: string): Promise<SongAnalysis> {
    return request<SongAnalysis>({ type: "song", text })
  }

  async function analyzeToSets(text: string): Promise<SyntaxSets> {
    const analysis = await analyze(text)
    return toSyntaxSets(analysis)
  }

  function dispose() {
    if (worker) {
      worker.terminate()
      worker = null
    }
    for (const [, req] of pending) {
      clearTimeout(req.timer)
      req.reject(new Error("Worker disposed"))
    }
    pending.clear()
  }

  return { analyze, analyzeSong, analyzeToSets, dispose }
}
