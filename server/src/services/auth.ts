import jwt, { type SignOptions } from "jsonwebtoken";
import { env } from "../config/env.js";

export function signToken(payload: object, expiresIn?: string): string {
  return jwt.sign(payload, env.JWT_SECRET, {
    algorithm: "HS256",
    expiresIn: (expiresIn ?? env.TOKEN_EXPIRES_IN) as SignOptions["expiresIn"],
  });
}

export function verifyToken(token: string): jwt.JwtPayload {
  const result = jwt.verify(token, env.JWT_SECRET, { algorithms: ["HS256"] });
  if (typeof result === "string") throw new Error("Invalid token payload");
  return result;
}
