import type { Request, Response, NextFunction } from 'express';
import type { ZodSchema } from 'zod';
import { ZodError } from 'zod';
import { error } from '../utils/response.js';

/**
 * Express middleware factory that validates req.body against a Zod schema.
 * Returns 400 with field-level error details on failure.
 *
 * @param schema - A Zod schema to validate against
 */
export function validate<T>(schema: ZodSchema<T>) {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      const parsed = schema.parse(req.body);
      // Replace body with parsed/coerced values
      req.body = parsed;
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        const errors = err.errors.map((e) => ({
          field: e.path.join('.'),
          message: e.message,
        }));
        error(res, 'Validation failed', 400, errors);
        return;
      }
      next(err);
    }
  };
}

/**
 * Express middleware factory that validates req.query against a Zod schema.
 */
export function validateQuery<T>(schema: ZodSchema<T>) {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      const parsed = schema.parse(req.query);
      req.query = parsed as typeof req.query;
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        const errors = err.errors.map((e) => ({
          field: e.path.join('.'),
          message: e.message,
        }));
        error(res, 'Invalid query parameters', 400, errors);
        return;
      }
      next(err);
    }
  };
}
