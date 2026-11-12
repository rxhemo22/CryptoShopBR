import type { Request, Response, NextFunction } from 'express';
import { error } from '../utils/response.js';

/**
 * Middleware: require that the authenticated user has the 'admin' role.
 * Must be used after authenticateToken.
 */
export function requireAdmin(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (!req.user) {
    error(res, 'Authentication required', 401);
    return;
  }

  if (req.user.role !== 'admin') {
    error(res, 'Forbidden: admin access required', 403);
    return;
  }

  next();
}
