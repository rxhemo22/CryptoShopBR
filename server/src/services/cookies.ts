import type { Response } from "express";
import { env } from "../config/env.js";

export const REFRESH_COOKIE = "tca_rt";

// Path is limited to /api/auth, so the cookie is not sent with any other request.
const base = {
  httpOnly: true,
  secure: env.isProduction,
  sameSite: "strict" as const,
  path: "/api/auth",
};

export function setRefreshCookie(
  res: Response,
  value: string,
  expires: Date,
): void {
  res.cookie(REFRESH_COOKIE, value, { ...base, expires });
}

export function clearRefreshCookie(res: Response): void {
  res.clearCookie(REFRESH_COOKIE, base);
}

/** Tiny cookie reader, so no extra package is needed. */
export function readCookie(
  header: string | undefined,
  name: string,
): string | null {
  if (!header) return null;
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i < 0 || part.slice(0, i).trim() !== name) continue;
    try {
      return decodeURIComponent(part.slice(i + 1).trim());
    } catch {
      return null;
    }
  }
  return null;
}
