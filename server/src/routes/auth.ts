import { Router, type RequestHandler } from "express";
import { env } from "../config/env.js";
import { getAuth, requireAuth } from "../middleware/auth.js";
import {
  clearFailures,
  isLocked,
  recordFailure,
  slowDown,
} from "../middleware/failureThrottle.js";
import {
  emailActionLimiter,
  loginLimiter,
  refreshLimiter,
  registerLimiter,
  verifyLimiter,
} from "../middleware/rateLimiter.js";
import { validateBody } from "../middleware/validate.js";
import { User, toUserDto } from "../models/User.js";
import {
  background,
  checkCredentials,
  register,
  requestPasswordReset,
  resendVerification,
  resetPassword,
  revokeSessionByToken,
  rotateRefresh,
  startSession,
  verifyWithCode,
  verifyWithToken,
  type Session,
} from "../services/accounts.js";
import {
  REFRESH_COOKIE,
  clearRefreshCookie,
  readCookie,
  setRefreshCookie,
} from "../services/cookies.js";
import { error, success } from "../utils/response.js";
import {
  emailOnlySchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  verifyEmailSchema,
  type LoginInput,
  type RegisterInput,
  type ResetPasswordInput,
  type VerifyEmailInput,
} from "../validators/auth.js";

const router = Router();

const publicSession = (s: Session) => ({
  accessToken: s.accessToken,
  expiresIn: s.expiresIn,
  user: s.user,
});

type Door = "customer" | "admin";

/**
 * Two separate login doors. An admin account cannot use the customer door and a customer cannot use
 * the admin door; both get the same answer as a wrong password, so neither door reveals who is an admin.
 */
function loginHandler(door: Door): RequestHandler {
  return async (req, res) => {
    const { email, password } = req.body as LoginInput;
    const key = `${door}|${email}|${req.ip ?? ""}`;
    if (isLocked(key)) {
      error(
        res,
        "Too many failed attempts. Please try again in a few minutes.",
        429,
      );
      return;
    }
    await slowDown(key);
    const outcome = await checkCredentials(email, password);
    const wrongDoor =
      outcome.ok && (outcome.user.role === "admin") !== (door === "admin");
    if (!outcome.ok || wrongDoor) {
      if (!outcome.ok && outcome.reason === "unverified") {
        // Only reachable with the right password, so it reveals nothing to a guesser.
        error(res, "Please confirm your email address first.", 403);
        return;
      }
      recordFailure(key);
      error(res, "Incorrect email or password.", 401);
      return;
    }
    clearFailures(key);
    const session = await startSession(
      outcome.user,
      req.get("user-agent") ?? "",
    );
    setRefreshCookie(res, session.refreshToken, session.refreshExpiresAt);
    success(res, publicSession(session));
  };
}

// POST /api/auth/register  -- same answer whether or not the email already has an account
router.post(
  "/register",
  registerLimiter,
  validateBody(registerSchema),
  async (req, res) => {
    if (!env.REGISTRATION_ENABLED) {
      error(res, "Sign-up is not open yet.", 503);
      return;
    }
    await register(req.body as RegisterInput);
    success(
      res,
      {},
      "If this email can be used, we have sent you a message to confirm it.",
      202,
    );
  },
);

// POST /api/auth/verify-email  { token } or { email, code }
router.post(
  "/verify-email",
  verifyLimiter,
  validateBody(verifyEmailSchema),
  async (req, res) => {
    const b = req.body as VerifyEmailInput;
    const ok = b.token
      ? await verifyWithToken(b.token)
      : b.email && b.code
        ? await verifyWithCode(b.email, b.code)
        : false;
    if (!ok) {
      error(res, "That link or code is invalid or has expired.", 400);
      return;
    }
    success(res, { verified: true });
  },
);

// POST /api/auth/resend-verification  { email }  -- generic answer
router.post(
  "/resend-verification",
  emailActionLimiter,
  validateBody(emailOnlySchema),
  (req, res) => {
    background(
      resendVerification((req.body as { email: string }).email),
      "resend verification",
    );
    success(
      res,
      {},
      "If that account needs it, a new email is on its way.",
      202,
    );
  },
);

// POST /api/auth/login  { email, password }        -- customers only
router.post(
  "/login",
  loginLimiter,
  validateBody(loginSchema),
  loginHandler("customer"),
);

// POST /api/auth/admin-login  { email, password }  -- admins only
router.post(
  "/admin-login",
  loginLimiter,
  validateBody(loginSchema),
  loginHandler("admin"),
);

// POST /api/auth/refresh  -- uses the httpOnly cookie; rotates it
router.post("/refresh", refreshLimiter, async (req, res) => {
  const raw = readCookie(req.headers.cookie, REFRESH_COOKIE);
  if (!raw) {
    error(res, "Not signed in.", 401);
    return;
  }
  const result = await rotateRefresh(raw, req.get("user-agent") ?? "");
  if (!result.ok) {
    clearRefreshCookie(res);
    error(res, "Session expired. Please log in again.", 401);
    return;
  }
  setRefreshCookie(
    res,
    result.session.refreshToken,
    result.session.refreshExpiresAt,
  );
  success(res, publicSession(result.session));
});

// POST /api/auth/logout  -- always 200; ends this login everywhere it was copied
router.post("/logout", async (req, res) => {
  const raw = readCookie(req.headers.cookie, REFRESH_COOKIE);
  if (raw) await revokeSessionByToken(raw);
  clearRefreshCookie(res);
  success(res, {});
});

// POST /api/auth/forgot-password  { email }  -- generic answer
router.post(
  "/forgot-password",
  emailActionLimiter,
  validateBody(emailOnlySchema),
  (req, res) => {
    background(
      requestPasswordReset((req.body as { email: string }).email),
      "password reset email",
    );
    success(
      res,
      {},
      "If that email has an account, we have sent a reset link.",
      202,
    );
  },
);

// POST /api/auth/reset-password  { token, password }
router.post(
  "/reset-password",
  verifyLimiter,
  validateBody(resetPasswordSchema),
  async (req, res) => {
    const { token, password } = req.body as ResetPasswordInput;
    if (!(await resetPassword(token, password))) {
      error(res, "That link is invalid or has expired.", 400);
      return;
    }
    clearRefreshCookie(res);
    success(res, { reset: true });
  },
);

// GET /api/auth/me
router.get("/me", requireAuth, async (_req, res) => {
  const user = await User.findById(getAuth(res).userId);
  if (!user) {
    error(res, "Authentication required", 401);
    return;
  }
  success(res, toUserDto(user));
});

export default router;
