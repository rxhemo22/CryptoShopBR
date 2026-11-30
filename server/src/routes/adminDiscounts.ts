import { Router } from "express";
import { validateBody } from "../middleware/validate.js";
import { Discount, type DiscountDoc } from "../models/Discount.js";
import { created, error, success } from "../utils/response.js";
import { isObjectId } from "../utils/text.js";
import {
  discountCreateSchema,
  discountPatchSchema,
} from "../validators/admin.js";

const router = Router(); // mounted behind the admin guard in app.ts

const dto = (d: DiscountDoc) => ({
  id: d.id as string,
  code: d.code,
  type: d.type,
  value: d.value,
  active: d.active,
  usageCount: d.usageCount,
});

router.get("/", async (_req, res) => {
  const list = await Discount.find().sort({ createdAt: -1 });
  success(res, list.map(dto));
});

router.post("/", validateBody(discountCreateSchema), async (req, res) => {
  const b = req.body as {
    code: string;
    type: "percent" | "fixed";
    value: number;
  };
  const doc = await Discount.create({ ...b, active: true, usageCount: 0 });
  created(res, dto(doc));
});

router.patch("/:id", validateBody(discountPatchSchema), async (req, res) => {
  const id = String(req.params.id);
  const doc = isObjectId(id) ? await Discount.findById(id) : null;
  if (!doc) {
    error(res, "Discount not found", 404);
    return;
  }
  const { active } = req.body as { active?: boolean };
  if (active !== undefined) doc.active = active;
  await doc.save();
  success(res, dto(doc));
});

router.delete("/:id", async (req, res) => {
  const id = String(req.params.id);
  const doc = isObjectId(id) ? await Discount.findByIdAndDelete(id) : null;
  if (!doc) {
    error(res, "Discount not found", 404);
    return;
  }
  success(res, { id });
});

export default router;
