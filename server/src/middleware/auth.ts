import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { error } from "../utils/response.js";

/** Requires "Authorization: Bearer <token>" with an admin token. */
export function requireAdmin(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    error(res, "Authentication required", 401);
    return;
  }
  try {
    const payload = jwt.verify(header.slice(7), env.JWT_SECRET, {
      algorithms: ["HS256"],
    });
    if (typeof payload !== "object" || payload.role !== "admin") {
      error(res, "Forbidden", 403);
      return;
    }
    next();
  } catch {
    error(res, "Session expired or invalid. Please log in again.", 401);
  }
}
