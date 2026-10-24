import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { requireSessionSecret } from "@/lib/env";

export function createOtp() {
  return randomInt(0, 1_000_000).toString().padStart(6, "0");
}

export function hashOtp(email: string, code: string) {
  return createHmac("sha256", requireSessionSecret()).update(`${email}:${code}`).digest("hex");
}

export function otpMatches(storedHash: string, email: string, code: string) {
  const expected = Buffer.from(storedHash, "hex");
  const actual = Buffer.from(hashOtp(email, code), "hex");
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export function createSessionToken() {
  return randomBytes(32).toString("base64url");
}

export function hashSessionToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}
