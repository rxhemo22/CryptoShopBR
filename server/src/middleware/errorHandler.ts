import type { NextFunction, Request, Response } from "express";
import mongoose from "mongoose";
import multer from "multer";
import { env } from "../config/env.js";
import { logger } from "../config/logger.js";
import { error } from "../utils/response.js";

interface HttpLikeError extends Error {
  status?: number;
  statusCode?: number;
  code?: number | string;
}

export function errorHandler(
  err: HttpLikeError,
  req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof SyntaxError && (err.status === 400 || err.statusCode === 400)) {
    error(res, "Invalid JSON payload.", 400);
    return;
  }

  if (err instanceof multer.MulterError) {
    error(
      res,
      err.code === "LIMIT_FILE_SIZE"
        ? "Image is too large (max 8 MB)."
        : "Upload failed.",
      400,
    );
    return;
  }

  if (err instanceof mongoose.Error.ValidationError) {
    const errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    error(res, "Validation failed", 400, errors);
    return;
  }

  if (err instanceof mongoose.Error.CastError) {
    error(res, `Invalid value for field: ${err.path}`, 400);
    return;
  }

  if (err.code === 11000) {
    error(res, "That value already exists.", 409);
    return;
  }

  const status = err.status ?? err.statusCode ?? 500;
  const safeStatus = status >= 400 && status < 600 ? status : 500;

  if (safeStatus >= 500) {
    logger.error("[ErrorHandler]", {
      message: err.message,
      stack: err.stack,
      path: req.path,
      method: req.method,
    });
  }

  const message =
    safeStatus < 500 || !env.isProduction
      ? err.message
      : "Internal server error";
  error(res, message, safeStatus);
}
