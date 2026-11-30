import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import type { UserRole } from "../models/User.js";

export const ACCESS_TOKEN_SECONDS = 15 * 60;

export function signAccessToken(userId: string, role: UserRole): string {
  return jwt.sign({ role, typ: "access" }, env.JWT_SECRET, {
    algorithm: "HS256",
    subject: userId,
    expiresIn: ACCESS_TOKEN_SECONDS,
  });
}

/** Old shared-password admin tokens have no "typ" and are rejected here. */
export function verifyAccessToken(token: string): {
  sub: string;
  role: UserRole;
} {
  const result = jwt.verify(token, env.JWT_SECRET, { algorithms: ["HS256"] });
  if (
    typeof result === "string" ||
    result.typ !== "access" ||
    typeof result.sub !== "string"
  ) {
    throw new Error("Invalid token");
  }
  return {
    sub: result.sub,
    role: result.role === "admin" ? "admin" : "customer",
  };
}
