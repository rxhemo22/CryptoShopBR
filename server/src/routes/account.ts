import { Router } from "express";
import { getAuth, requireAuth } from "../middleware/auth.js";
import { accountLimiter, loginLimiter } from "../middleware/rateLimiter.js";
import { validateBody } from "../middleware/validate.js";
import { User } from "../models/User.js";
import {
  eraseCustomerData,
  exportAccountData,
  verifyPassword,
} from "../services/accounts.js";
import { clearRefreshCookie } from "../services/cookies.js";
import { error, success } from "../utils/response.js";
import { deleteAccountSchema } from "../validators/auth.js";

const router = Router();
router.use(requireAuth);

// GET /api/account/export  -- everything we hold about the logged-in person
router.get("/export", accountLimiter, async (_req, res) => {
  const user = await User.findById(getAuth(res).userId);
  if (!user) {
    error(res, "Authentication required", 401);
    return;
  }
  success(res, await exportAccountData(user));
});

// POST /api/account/delete  { password }
router.post(
  "/delete",
  loginLimiter,
  validateBody(deleteAccountSchema),
  async (req, res) => {
    const user = await User.findById(getAuth(res).userId);
    if (!user) {
      error(res, "Authentication required", 401);
      return;
    }
    // Re-asking for the password stops a stolen session from deleting the account.
    if (
      !(await verifyPassword(
        (req.body as { password: string }).password,
        user.passwordHash,
      ))
    ) {
      error(res, "Incorrect password.", 403);
      return;
    }
    const result = await eraseCustomerData(user.email);
    if (!result.ok) {
      error(
        res,
        result.reason === "admin"
          ? "Admin accounts cannot be deleted here."
          : "You have open orders. Please wait until they are shipped or cancelled, or contact us.",
        result.reason === "admin" ? 403 : 409,
      );
      return;
    }
    clearRefreshCookie(res);
    success(res, { deleted: true, ordersAnonymised: result.ordersAnonymised });
  },
);

export default router;
