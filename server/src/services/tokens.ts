import {
  createHash,
  createHmac,
  randomBytes,
  randomInt,
  timingSafeEqual,
} from "crypto";
import { env } from "../config/env.js";

export const sha256 = (value: string): string =>
  createHash("sha256").update(value).digest("hex");

/** Random, URL-safe, unguessable. */
export const newOpaqueToken = (bytes = 32): string =>
  randomBytes(bytes).toString("base64url");

export const newSixDigitCode = (): string =>
  randomInt(0, 1_000_000).toString().padStart(6, "0");

/** A 6-digit code has little entropy, so it is hashed with a server secret and limited to 5 tries. */
export const hashCode = (code: string): string =>
  createHmac("sha256", env.JWT_SECRET).update(code).digest("hex");

export function safeEqualHex(a: string, b: string): boolean {
  const x = Buffer.from(a, "hex");
  const y = Buffer.from(b, "hex");
  return x.length === y.length && timingSafeEqual(x, y);
}
