import { Router } from "express";
import { requireAdmin } from "../middleware/auth.js";
import { error, success } from "../utils/response.js";

const router = Router();

// Minimal stub — account routes can be expanded when user auth is added
router.get("/me", requireAdmin, (_req, res) => {
  success(res, { role: "admin" });
});

export default router;
