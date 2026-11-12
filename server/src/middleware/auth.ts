import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { error } from '../utils/response.js';

interface JwtPayload {
  id: string;
  role: 'customer' | 'admin';
  email: string;
  emailVerified?: boolean;
  iat: number;
  exp: number;
}

function extractToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith('Bearer ')) {
    return authHeader.slice(7);
  }
  return null;
}

/**
 * Middleware: require a valid JWT access token.
 * Populates req.user = { id, role, email }.
 */
export function authenticateToken(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const token = extractToken(req);

  if (!token) {
    error(res, 'Authentication required', 401);
    return;
  }

  try {
    const payload = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
    req.user = {
      id: payload.id,
      role: payload.role,
      email: payload.email,
    };
    next();
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      error(res, 'Token has expired', 401);
      return;
    }
    if (err instanceof jwt.JsonWebTokenError) {
      error(res, 'Invalid token', 401);
      return;
    }
    next(err);
  }
}

/**
 * Middleware: optionally populate req.user if a valid token is present.
 * Does NOT block the request if no token is provided.
 */
export function optionalAuth(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  const token = extractToken(req);

  if (!token) {
    next();
    return;
  }

  try {
    const payload = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
    req.user = {
      id: payload.id,
      role: payload.role,
      email: payload.email,
    };
  } catch {
    // ignore invalid/expired token for optional auth
  }

  next();
}

/**
 * Middleware: require that the authenticated user has verified their email.
 * Must be used after authenticateToken.
 */
export function requireEmailVerified(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (!req.user) {
    error(res, 'Authentication required', 401);
    return;
  }

  // The emailVerified flag is embedded in the JWT payload
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    error(res, 'Authentication required', 401);
    return;
  }

  const token = authHeader.slice(7);
  try {
    const payload = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
    if (!payload.emailVerified) {
      error(res, 'Email verification required', 403, [
        { message: 'Please verify your email address before proceeding.' },
      ]);
      return;
    }
    next();
  } catch (err) {
    next(err);
  }
}
