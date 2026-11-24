import { Router } from "express";
import { Product, toDto } from "../models/Product.js";
import { normalize } from "../utils/text.js";
import { error, success } from "../utils/response.js";

const router = Router();

// GET /api/products?q=word  ->  visible products, newest first
router.get("/", async (req, res) => {
  const q = typeof req.query.q === "string" ? req.query.q : "";
  const tokens = normalize(q).split(/\s+/).filter(Boolean);
  const list = await Product.find({ visible: true }).sort({ createdAt: -1 });
  const matches = list.filter((p) => {
    const haystack = normalize(`${p.name} ${p.description}`);
    return tokens.every((t) => haystack.includes(t));
  });
  success(res, matches.map(toDto));
});

// GET /api/products/:slug
router.get("/:slug", async (req, res) => {
  const product = await Product.findOne({
    slug: String(req.params.slug),
    visible: true,
  });
  if (!product) {
    error(res, "Product not found", 404);
    return;
  }
  success(res, toDto(product));
});

export default router;
