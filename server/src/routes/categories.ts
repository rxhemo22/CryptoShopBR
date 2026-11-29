import { Router } from "express";
import { Category, toCategoryDto } from "../models/Category.js";
import { requireAdmin } from "../middleware/auth.js";
import { slugify, uniqueSlug } from "../utils/slugify.js";
import { error, success, created } from "../utils/response.js";
import { isObjectId } from "../utils/text.js";

const router = Router();

// GET /api/categories  (public)
router.get("/", async (_req, res) => {
  const list = await Category.find().sort({ sortOrder: 1, name: 1 });
  success(res, list.map(toCategoryDto));
});

// POST /api/admin/categories  (admin only)
router.post("/", requireAdmin, async (req, res) => {
  const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
  if (!name || name.length > 60) { error(res, "Name is required (max 60 characters).", 400); return; }
  const sortOrder = typeof req.body?.sortOrder === "number" ? req.body.sortOrder : 0;
  const slug = await uniqueSlug(slugify(name) || "category", Category);
  const doc = await Category.create({ name, slug, sortOrder });
  created(res, toCategoryDto(doc));
});

// PUT /api/admin/categories/:id  (admin only)
router.put("/:id", requireAdmin, async (req, res) => {
  const id = String(req.params.id);
  const doc = isObjectId(id) ? await Category.findById(id) : null;
  if (!doc) { error(res, "Category not found", 404); return; }
  const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
  if (!name || name.length > 60) { error(res, "Name is required (max 60 characters).", 400); return; }
  const sortOrder = typeof req.body?.sortOrder === "number" ? req.body.sortOrder : doc.sortOrder;
  doc.name = name;
  doc.sortOrder = sortOrder;
  await doc.save();
  success(res, toCategoryDto(doc));
});

// DELETE /api/admin/categories/:id  (admin only)
router.delete("/:id", requireAdmin, async (req, res) => {
  const id = String(req.params.id);
  const doc = isObjectId(id) ? await Category.findByIdAndDelete(id) : null;
  if (!doc) { error(res, "Category not found", 404); return; }
  success(res, { id });
});

export default router;
