import { Router } from "express";
import multer from "multer";
import sharp from "sharp";
import { validateBody } from "../middleware/validate.js";
import { Image } from "../models/Image.js";
import { Product, toDto } from "../models/Product.js";
import { imageExists, removeImage } from "../services/images.js";
import { created, error, success } from "../utils/response.js";
import { slugify, uniqueSlug } from "../utils/slugify.js";
import { isObjectId } from "../utils/text.js";
import {
  productSchema,
  visibleSchema,
  type ProductInput,
} from "../validators/product.js";

// Mounted behind the admin guard in app.ts (401 anonymous, 403 customer).
const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024, files: 1 },
});

// GET /api/admin/products  (includes hidden ones; paginated in Stage 3/5)
router.get("/products", async (_req, res) => {
  const list = await Product.find().sort({ createdAt: -1 });
  success(res, list.map(toDto));
});

// POST /api/admin/products  (no limit on how many products you can add)
router.post("/products", validateBody(productSchema), async (req, res) => {
  const input = req.body as ProductInput;
  if (input.image && !(await imageExists(input.image))) {
    error(res, "That image no longer exists. Please upload it again.", 400);
    return;
  }
  const slug = await uniqueSlug(slugify(input.name) || "item", Product);
  const product = await Product.create({ ...input, slug });
  created(res, toDto(product));
});

// PUT /api/admin/products/:id   (slug stays stable so links keep working)
router.put("/products/:id", validateBody(productSchema), async (req, res) => {
  const id = String(req.params.id);
  const product = isObjectId(id) ? await Product.findById(id) : null;
  if (!product) {
    error(res, "Product not found", 404);
    return;
  }
  const input = req.body as ProductInput;
  const oldImage = product.image;
  if (
    input.image &&
    input.image !== oldImage &&
    !(await imageExists(input.image))
  ) {
    error(res, "That image no longer exists. Please upload it again.", 400);
    return;
  }
  product.set(input);
  await product.save();
  if (oldImage && oldImage !== product.image) await removeImage(oldImage);
  success(res, toDto(product));
});

// PATCH /api/admin/products/:id/visible  { visible: boolean }
router.patch(
  "/products/:id/visible",
  validateBody(visibleSchema),
  async (req, res) => {
    const id = String(req.params.id);
    const product = isObjectId(id) ? await Product.findById(id) : null;
    if (!product) {
      error(res, "Product not found", 404);
      return;
    }
    product.visible = (req.body as { visible: boolean }).visible;
    await product.save();
    success(res, toDto(product));
  },
);

// DELETE /api/admin/products/:id
router.delete("/products/:id", async (req, res) => {
  const id = String(req.params.id);
  const product = isObjectId(id) ? await Product.findByIdAndDelete(id) : null;
  if (!product) {
    error(res, "Product not found", 404);
    return;
  }
  if (product.image) await removeImage(product.image);
  success(res, { id });
});

// POST /api/admin/images  (multipart, field name "image")  ->  { id, url }
router.post("/images", upload.single("image"), async (req, res) => {
  if (!req.file) {
    error(res, 'No image received (field name must be "image").', 400);
    return;
  }
  let output: Buffer;
  try {
    const img = sharp(req.file.buffer, { limitInputPixels: 40_000_000 });
    const meta = await img.metadata();
    if (!meta.format || !["jpeg", "png", "webp", "gif"].includes(meta.format)) {
      error(res, "Please upload a JPEG, PNG, WebP or GIF image.", 400);
      return;
    }
    output = await img
      .rotate()
      .resize({
        width: 1200,
        height: 1200,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 80 })
      .toBuffer();
  } catch {
    error(res, "That file is not a valid image.", 400);
    return;
  }
  const doc = await Image.create({ data: output, contentType: "image/webp" });
  created(res, { id: doc.id as string, url: `/api/images/${doc.id}` });
});

export default router;
