import { describe, it, expect, beforeEach, vi } from "vitest"

const mockGet = vi.fn()
const mockAll = vi.fn()
const mockPrepare = vi.fn(() => ({ get: mockGet, all: mockAll, run: vi.fn() }))
vi.mock("../db", () => ({
  getDb: () => ({ prepare: mockPrepare }),
}))

const { assignVariant, getVariantConfig, logEvent, getActiveExperiments } = await import("./engine")

function experimentRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "exp_1",
    slug: "login-tagline",
    name: "Login page tagline",
    status: "running",
    variants: '[{"id":"control","weight":50,"config":{"tagline":"A"}},{"id":"analytics","weight":50,"config":{"tagline":"B"}}]',
    targetMetric: null,
    createdAt: new Date().toISOString(),
    endedAt: null,
    ...overrides,
  }
}

describe("experiment engine", () => {
  beforeEach(() => {
    mockGet.mockReset()
    mockAll.mockReset()
  })

  describe("assignVariant", () => {
    it("returns existing assignment if already present (sticky)", () => {
      mockGet.mockReturnValueOnce({ variant: "control" }) // assignment lookup
      expect(assignVariant("exp_1", "user_1")).toBe("control")
      // Should not have queried the experiment row
      expect(mockGet).toHaveBeenCalledTimes(1)
    })

    it("assigns a new variant deterministically when none exists", () => {
      mockGet
        .mockReturnValueOnce(undefined) // no existing assignment
        .mockReturnValueOnce(experimentRow()) // experiment row
      const v1 = assignVariant("exp_1", "user_1")
      expect(["control", "analytics"]).toContain(v1)

      // Same user+experiment → same variant (deterministic)
      mockGet.mockReturnValueOnce({ variant: v1 })
      expect(assignVariant("exp_1", "user_1")).toBe(v1)
    })

    it("returns null for a non-running experiment", () => {
      mockGet
        .mockReturnValueOnce(undefined) // no assignment
        .mockReturnValueOnce(experimentRow({ status: "draft" }))
      expect(assignVariant("exp_1", "user_1")).toBeNull()
    })

    it("returns null for a missing experiment", () => {
      mockGet
        .mockReturnValueOnce(undefined) // no assignment
        .mockReturnValueOnce(undefined) // experiment not found
      expect(assignVariant("exp_ghost", "user_1")).toBeNull()
    })
  })

  describe("getVariantConfig", () => {
    it("returns the config blob for the assigned variant", () => {
      mockGet
        .mockReturnValueOnce(experimentRow()) // experiment row
        .mockReturnValueOnce({ variant: "analytics" }) // assignment
      expect(getVariantConfig("exp_1", "user_1")).toEqual({ tagline: "B" })
    })

    it("returns null when experiment is not running", () => {
      mockGet.mockReturnValueOnce(experimentRow({ status: "ended" }))
      expect(getVariantConfig("exp_1", "user_1")).toBeNull()
    })
  })

  describe("logEvent", () => {
    it("inserts a row with JSON payload", () => {
      const run = vi.fn()
      mockPrepare.mockReturnValueOnce({ get: vi.fn(), all: vi.fn(), run })
      logEvent("exp_1", "user_1", "control", "exposure", { source: "login" })
      expect(run).toHaveBeenCalledTimes(1)
      const args = run.mock.calls[0]
      expect(args[1]).toBe("exp_1") // experimentId
      expect(args[3]).toBe("control") // variant
      expect(args[4]).toBe("exposure") // eventType
      expect(args[5]).toBe('{"source":"login"}') // payload
    })
  })

  describe("getActiveExperiments", () => {
    it("returns only running experiments", () => {
      mockAll.mockReturnValueOnce([experimentRow()])
      const active = getActiveExperiments()
      expect(active).toHaveLength(1)
      expect(active[0].status).toBe("running")
    })
  })
})
