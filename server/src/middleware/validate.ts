import type { RequestHandler, Response } from "express";
import { error } from "../utils/response.js";
import type { Issue, Schema } from "../validators/common.js";

export function sendIssues(res: Response, issues: readonly Issue[]): void {
  error(
    res,
    issues[0]?.message ?? "Invalid request.",
    400,
    issues.map((i) => ({ field: i.path.map(String).join("."), message: i.message })),
  );
}

/** Replaces req.body with the parsed value. Handlers read it with a cast to the schema's type. */
export function validateBody<T>(schema: Schema<T>): RequestHandler {
  return (req, res, next) => {
    const result = schema.safeParse(req.body ?? {});
    if (!result.success) {
      sendIssues(res, result.error.issues);
      return;
    }
    req.body = result.data;
    next();
  };
}