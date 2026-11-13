import type { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
import { ZodError } from "zod";
import jwt from "jsonwebtoken";

const { JsonWebTokenError, TokenExpiredError } = jwt;
import { logger } from "../config/logger.js";
import { env } from "../config/env.js";
import { error } from "../utils/response.js";

interface MongoError extends Error {
  code?: number;
  keyValue?: Record<string, unknown>;
}

export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction,
): void {
  logger.error("[ErrorHandler]", {
    message: err.message,
    stack: env.isProduction ? undefined : err.stack,
    path: req.path,
    method: req.method,
  });

  // Mongoose ValidationError
  if (err instanceof mongoose.Error.ValidationError) {
    const errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    error(res, "Validation failed", 400, errors);
    return;
  }

  // Mongoose CastError (bad ObjectId)
  if (err instanceof mongoose.Error.CastError) {
    error(res, `Invalid value for field: ${err.path}`, 400);
    return;
  }

  // MongoDB duplicate key
  const mongoErr = err as MongoError;
  if (mongoErr.code === 11000 && mongoErr.keyValue) {
    const field = Object.keys(mongoErr.keyValue)[0];
    error(res, `${field} already exists`, 409, [
      { field, message: `${field} must be unique` },
    ]);
    return;
  }

  // JWT expired
  if (err instanceof TokenExpiredError) {
    error(res, "Token has expired", 401);
    return;
  }

  // JWT invalid
  if (err instanceof JsonWebTokenError) {
    error(res, "Invalid token", 401);
    return;
  }

  // Zod validation error
  if (err instanceof ZodError) {
    const errors = err.errors.map((e) => ({
      field: e.path.join("."),
      message: e.message,
    }));
    error(res, "Validation failed", 400, errors);
    return;
  }

  // Generic HTTP error (has status code)
  const httpErr = err as Error & { status?: number; statusCode?: number };
  const statusCode = httpErr.status ?? httpErr.statusCode ?? 500;
  const message =
    statusCode === 500 && env.isProduction
      ? "Internal server error"
      : err.message || "Internal server error";

  error(res, message, statusCode);
}
