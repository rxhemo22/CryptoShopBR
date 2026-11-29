import { getSettings, saveSettings } from "../models/Settings.js";
import { requireAdmin } from "../middleware/auth.js";
import { error, success } from "../utils/response.js";
import { Router } from "express";

const router = Router();

// This route is also mounted in admin.ts; keeping a separate file for settings that
// is imported by adminSettings route mounting in app.ts.
router.get("/", requireAdmin, async (_req, res) => {
  success(res, await getSettings());
});

export default router;
