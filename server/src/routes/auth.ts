import { createHash, timingSafeEqual } from "crypto";
import { Router } from "express";
import jwt, { type SignOptions } from "jsonwebtoken";
import { env } from "../config/env.js";
import { requireAdmin } from "../middleware/auth.js";
import { loginLimiter } from "../middleware/rateLimiter.js";
import { error, success } from "../utils/response.js";

const router = Router();

function safeEqual(a: string, b: string): boolean {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

// POST /api/auth/login  { password }  ->  { success, data: { token } }
router.post("/login", loginLimiter, (req, res) => {
  const password =
    typeof req.body?.password === "string" ? req.body.password : "";
  if (!password || !safeEqual(password, env.ADMIN_PASSWORD)) {
    error(res, "Wrong password.", 401);
    return;
  }
  const token = jwt.sign({ role: "admin" }, env.JWT_SECRET, {
    algorithm: "HS256",
    expiresIn: env.TOKEN_EXPIRES_IN as SignOptions["expiresIn"],
  });
  success(res, { token });
});

// GET /api/auth/me  -> 200 if the token is still valid (used to restore a session)
router.get("/me", requireAdmin, (_req, res) => {
  success(res, { role: "admin" });
});

export default router;
