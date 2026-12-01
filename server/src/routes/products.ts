import { Router } from "express";
import { Product, toDto } from "../models/Product.js";
import { normalize } from "../utils/text.js";
import { error, success } from "../utils/response.js";

const router = Router();

// GET /api/products?q=word&page=1&limit=24  ->  visible products, newest first
router.get("/", async (req, res) => {
  const q = typeof req.query.q === "string" ? req.query.q.slice(0, 120) : "";
  const tokens = normalize(q).split(/\s+/).filter(Boolean).slice(0, 12);
  const list = await Product.find({ visible: true }).sort({ createdAt: -1 });
  const matches = list.filter((p) => {
    const haystack = normalize(`${p.name} ${p.description}`);
    return tokens.every((t) => haystack.includes(t));
  });
  const rawPage = typeof req.query.page === "string" ? Number.parseInt(req.query.page, 10) : NaN;
  if (Number.isInteger(rawPage) && rawPage > 0) {
    const rawLimit = typeof req.query.limit === "string" ? Number.parseInt(req.query.limit, 10) : 24;
    const limit = Number.isInteger(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 100) : 24;
    const start = (rawPage - 1) * limit;
    success(res, matches.slice(start, start + limit).map(toDto));
    return;
  }
  success(res, matches.map(toDto));
});

// GET /api/products/:slug
router.get("/:slug", async (req, res) => {
  const slug = String(req.params.slug).slice(0, 120);
  const product = await Product.findOne({
    slug,
    visible: true,
  });
  if (!product) {
    error(res, "Product not found", 404);
    return;
  }
  success(res, toDto(product));
});

export default router;
