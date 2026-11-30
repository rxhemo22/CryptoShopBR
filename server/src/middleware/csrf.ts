import type { NextFunction, Request, Response } from "express";
import { env } from "../config/env.js";
import { error } from "../utils/response.js";

/**
 * CSRF protection for the cookie-based refresh token. Two independent checks:
 *  1. Origin (or Referer) must be our own site, when the browser sends one.
 *  2. A custom header that a cross-site form or image cannot add. Cross-origin
 *     fetch with a custom header needs a CORS preflight, which we do not allow.
 * The refresh cookie is also SameSite=Strict, a third layer.
 */
export const CSRF_HEADER = "x-requested-with";
export const CSRF_VALUE = "tca-web";

const UNSAFE = new Set(["POST", "PUT", "PATCH", "DELETE"]);
// The test-only payment page posts a plain HTML form and carries no login.
const EXEMPT = new Set(["/api/payments/mock-webhook"]);

function originOf(value: string | undefined): string | null {
  if (!value) return null;
  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}

function sameSite(origin: string, host: string | undefined): boolean {
  if (env.ALLOWED_ORIGINS.includes(origin)) return true;
  try {
    // Same host as this server: always fine, even if FRONTEND_URL is misconfigured.
    return host !== undefined && new URL(origin).host === host;
  } catch {
    return false;
  }
}

export function csrfProtection(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (!UNSAFE.has(req.method)) {
    next();
    return;
  }
  const path = req.originalUrl.split("?")[0] ?? "";
  if (EXEMPT.has(path)) {
    next();
    return;
  }
  const rawOrigin = req.get("origin");
  const origin = rawOrigin
    ? (originOf(rawOrigin) ?? "invalid")
    : originOf(req.get("referer"));
  if (origin !== null && !sameSite(origin, req.get("host"))) {
    error(res, "Request blocked.", 403);
    return;
  }
  if (req.get(CSRF_HEADER) !== CSRF_VALUE) {
    error(res, "Request blocked.", 403);
    return;
  }
  next();
}
