import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto"

/**
 * Password hashing with scrypt. "Easy passwords" is a deliberate UX choice
 * (low complexity requirements), but we still hash properly — weak input
 * doesn't justify weak storage.
 */
export function hashPassword(password: string): string {
  const salt = randomBytes(16)
  const derived = scryptSync(password, salt, 64)
  return `${salt.toString("hex")}:${derived.toString("hex")}`
}

export function verifyPassword(password: string, stored: string): boolean {
  const [saltHex, hashHex] = stored.split(":")
  if (!saltHex || !hashHex) return false
  const salt = Buffer.from(saltHex, "hex")
  const expected = Buffer.from(hashHex, "hex")
  const derived = scryptSync(password, salt, expected.length)
  return expected.length === derived.length && timingSafeEqual(expected, derived)
}

export function generateToken(): string {
  return randomBytes(32).toString("hex")
}

/** Lightweight unique id (timestamp + random suffix) */
export function newId(prefix = ""): string {
  const time = Date.now().toString(36)
  const rand = randomBytes(4).toString("hex")
  return prefix ? `${prefix}_${time}_${rand}` : `${time}_${rand}`
}
