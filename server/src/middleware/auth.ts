import type { NextFunction, Request, RequestHandler, Response } from "express";
import { User, type UserRole } from "../models/User.js";
import { verifyAccessToken } from "../services/auth.js";
import { error } from "../utils/response.js";

export interface AuthContext {
  userId: string;
  role: UserRole;
}

/** Only valid after requireAuth has run. */
export function getAuth(res: Response): AuthContext {
  return res.locals.auth as AuthContext;
}

function bearer(req: Request): string | null {
  const header = req.headers.authorization;
  return header?.startsWith("Bearer ") ? header.slice(7) : null;
}

/**
 * 401 when there is no valid access token. The role is read from the database on every request,
 * so a deleted or demoted user loses access at once instead of when the 15-minute token expires.
 */
export const requireAuth: RequestHandler = async (req, res, next) => {
  const token = bearer(req);
  if (!token) {
    error(res, "Authentication required", 401);
    return;
  }
  let sub: string;
  try {
    sub = verifyAccessToken(token).sub;
  } catch {
    error(res, "Session expired or invalid. Please log in again.", 401);
    return;
  }
  const user = await User.findById(sub).select("role emailVerifiedAt").lean();
  if (!user || !user.emailVerifiedAt) {
    error(res, "Session expired or invalid. Please log in again.", 401);
    return;
  }
  res.locals.auth = { userId: sub, role: user.role } satisfies AuthContext;
  next();
};

function requireRole(role: UserRole): RequestHandler {
  return (_req: Request, res: Response, next: NextFunction) => {
    if (getAuth(res).role !== role) {
      error(res, "Forbidden", 403);
      return;
    }
    next();
  };
}

/** 401 for anonymous, 403 for a logged-in customer. */
export const requireAdmin: RequestHandler[] = [
  requireAuth,
  requireRole("admin"),
];
