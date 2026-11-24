import { Router } from "express";
import { getSettings } from "../models/Settings.js";
import { success } from "../utils/response.js";

const router = Router();

// GET /api/settings  (public)
router.get("/", async (_req, res) => {
  success(res, await getSettings());
});

export default router;
