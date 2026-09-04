import { analyzeSyntax } from "~/services/localSyntaxService"
import { analyzeSong } from "~/services/songAnalysisService"
import cmuDefault from "cmu-pronouncing-dictionary"
import type { SyntaxAnalysis, SongAnalysis } from "~/types"
import type { CmuDict } from "~/services/songAnalysisService"

// cmu-pronouncing-dictionary ships as a JSON module — the default export is the dict itself.
const cmuDict: CmuDict = cmuDefault as unknown as CmuDict

type WorkerRequest =
  | { type: "syntax"; text: string; id: number }
  | { type: "song"; text: string; id: number }
  | { text: string; id: number } // legacy format (no type = syntax)

type WorkerResponse =
  | { type: "syntax"; result: SyntaxAnalysis; id: number }
  | { type: "song"; result: SongAnalysis; id: number }

self.onmessage = (e: MessageEvent<WorkerRequest>) => {
  const data = e.data
  if (!("type" in data) || data.type === "syntax") {
    const result = analyzeSyntax(data.text)
    self.postMessage({ type: "syntax", result, id: data.id } satisfies WorkerResponse)
  } else if (data.type === "song") {
    const result = analyzeSong(data.text, cmuDict)
    self.postMessage({ type: "song", result, id: data.id } satisfies WorkerResponse)
  }
}
