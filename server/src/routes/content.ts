import { Router } from "express";
import { success } from "../utils/response.js";

const router = Router();

// Minimal content endpoint (FAQs etc. can be expanded here later)
router.get("/faqs", async (_req, res) => {
  success(res, []);
});

export default router;
