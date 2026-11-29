import { Router } from "express";
import { requireAdmin } from "../middleware/auth.js";
import { error, success, created } from "../utils/response.js";

const router = Router(); // All routes require admin — mounted behind requireAdmin in app.ts

// In-memory discount codes (replace with Discount model when ready)
// For now we use a placeholder; the Discount model/collection is defined in models/Discount.ts
// but we need it to compile without errors even if the model file is empty.

import { Discount } from "../models/Discount.js";
import { isObjectId } from "../utils/text.js";

router.get("/", requireAdmin, async (_req, res) => {
  const list = await Discount.find().sort({ createdAt: -1 });
  success(
    res,
    list.map((d) => ({
      id: d.id,
      code: d.code,
      type: d.type,
      value: d.value,
      active: d.active,
      usageCount: d.usageCount,
    })),
  );
});

router.post("/", requireAdmin, async (req, res) => {
  const code =
    typeof req.body?.code === "string"
      ? req.body.code.trim().toUpperCase()
      : "";
  if (!code || code.length > 30) {
    error(res, "Code is required (max 30 chars).", 400);
    return;
  }
  const type = req.body?.type === "percent" ? "percent" : "fixed";
  const value = Number(req.body?.value);
  if (
    !Number.isFinite(value) ||
    value <= 0 ||
    (type === "percent" && value > 100)
  ) {
    error(
      res,
      "Percent discounts must be 1 to 100; fixed discounts must be above 0.",
      400,
    );
    return;
  }
  const doc = await Discount.create({
    code,
    type,
    value,
    active: true,
    usageCount: 0,
  });
  created(res, {
    id: doc.id,
    code: doc.code,
    type: doc.type,
    value: doc.value,
    active: doc.active,
    usageCount: doc.usageCount,
  });
});

router.patch("/:id", requireAdmin, async (req, res) => {
  const id = String(req.params.id);
  const doc = isObjectId(id) ? await Discount.findById(id) : null;
  if (!doc) {
    error(res, "Discount not found", 404);
    return;
  }
  if (typeof req.body?.active === "boolean") doc.active = req.body.active;
  await doc.save();
  success(res, {
    id: doc.id,
    code: doc.code,
    type: doc.type,
    value: doc.value,
    active: doc.active,
    usageCount: doc.usageCount,
  });
});

router.delete("/:id", requireAdmin, async (req, res) => {
  const id = String(req.params.id);
  const doc = isObjectId(id) ? await Discount.findByIdAndDelete(id) : null;
  if (!doc) {
    error(res, "Discount not found", 404);
    return;
  }
  success(res, { id });
});

export default router;
