import { describe, it, expect, beforeEach, afterEach, vi } from "vitest"
import type { H3Event } from "h3"

// Mock the DB module before importing the unit under test.
const mockGet = vi.fn()
const mockPrepare = vi.fn(() => ({ get: mockGet, run: vi.fn() }))
vi.mock("../db", () => ({
  getDb: () => ({ prepare: mockPrepare }),
}))

// Mock h3's getCookie so we control the session token.
const mockGetCookie = vi.fn()
vi.mock("h3", async (importOriginal) => {
  const actual = await importOriginal<typeof import("h3")>()
  return { ...actual, getCookie: (...args: unknown[]) => mockGetCookie(...args) }
})

const { getSession, requireSession } = await import("./session")

function makeEvent(): H3Event {
  return { node: { req: {}, res: {} } } as unknown as H3Event
}

describe("session guard", () => {
  beforeEach(() => {
    mockGetCookie.mockReset()
    mockGet.mockReset()
  })

  describe("getSession", () => {
    it("returns null when no session cookie is present", () => {
      mockGetCookie.mockReturnValue(undefined)
      expect(getSession(makeEvent())).toBeNull()
      expect(mockPrepare).not.toHaveBeenCalled()
    })

    it("returns null when token is not in the DB", () => {
      mockGetCookie.mockReturnValue("unknown-token")
      mockGet.mockReturnValue(undefined)
      expect(getSession(makeEvent())).toBeNull()
    })

    it("returns null and cleans up when the session is expired", () => {
      mockGetCookie.mockReturnValue("expired-token")
      mockGet.mockReturnValue({
        token: "expired-token",
        userId: "user_1",
        expiresAt: new Date(Date.now() - 1000).toISOString(),
      })
      expect(getSession(makeEvent())).toBeNull()
    })

    it("returns the session when token is valid and not expired", () => {
      mockGetCookie.mockReturnValue("valid-token")
      mockGet.mockReturnValue({
        token: "valid-token",
        userId: "user_1",
        expiresAt: new Date(Date.now() + 60_000).toISOString(),
      })
      expect(getSession(makeEvent())).toEqual({ token: "valid-token", userId: "user_1" })
    })
  })

  describe("requireSession", () => {
    it("throws a 401 (NOT a null-destructure TypeError) when unauthenticated", () => {
      mockGetCookie.mockReturnValue(undefined)
      // The original bug: `const { userId } = getSession(event)!` threw
      // "Cannot destructure property 'userId' of ... null". requireSession must
      // instead throw a well-formed 401 error.
      expect(() => requireSession(makeEvent())).toThrow(/Not authenticated/)
      try {
        requireSession(makeEvent())
      } catch (e: any) {
        expect(e.statusCode).toBe(401)
      }
    })

    it("returns the session when authenticated", () => {
      mockGetCookie.mockReturnValue("valid-token")
      mockGet.mockReturnValue({
        token: "valid-token",
        userId: "user_1",
        expiresAt: new Date(Date.now() + 60_000).toISOString(),
      })
      expect(requireSession(makeEvent())).toEqual({ token: "valid-token", userId: "user_1" })
    })
  })
})
