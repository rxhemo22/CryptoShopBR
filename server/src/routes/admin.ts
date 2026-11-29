import { Router } from "express";
import multer from "multer";
import sharp from "sharp";
import { requireAdmin } from "../middleware/auth.js";
import { Image } from "../models/Image.js";
import { Product, toDto } from "../models/Product.js";
import { getSettings, saveSettings } from "../models/Settings.js";
import { parseHome, type HomeContent } from "../utils/homeContent.js";
import { created, error, success } from "../utils/response.js";
import { slugify, uniqueSlug } from "../utils/slugify.js";
import { imageIdFromUrl, isObjectId } from "../utils/text.js";

const router = Router();
router.use(requireAdmin);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024, files: 1 },
});

// ---- helpers --------------------------------------------------------------

interface ProductFields {
  name: string;
  description: string;
  category: string;
  priceCents: number;
  stock: number;
  image: string;
  visible: boolean;
}

type Parsed = { ok: true; value: ProductFields } | { ok: false; error: string };

/** Whitelists fields, so nothing unexpected can be written to the database. */
function parseProduct(input: unknown): Parsed {
  const b = (input ?? {}) as Record<string, unknown>;

  const name = typeof b.name === "string" ? b.name.trim() : "";
  if (!name || name.length > 80) {
    return { ok: false, error: "Name is required (max 80 characters)." };
  }

  const description = b.description === undefined ? "" : b.description;
  if (typeof description !== "string" || description.length > 2000) {
    return {
      ok: false,
      error: "Description must be text up to 2000 characters.",
    };
  }

  const category = b.category === undefined ? "" : b.category;
  if (typeof category !== "string" || category.trim().length > 40) {
    return { ok: false, error: "Category must be text up to 40 characters." };
  }

  const { priceCents, stock } = b;
  if (
    typeof priceCents !== "number" ||
    !Number.isInteger(priceCents) ||
    priceCents < 0 ||
    priceCents > 100_000_000
  ) {
    return { ok: false, error: "Price must be a whole number of cents." };
  }
  if (
    typeof stock !== "number" ||
    !Number.isInteger(stock) ||
    stock < 0 ||
    stock > 1_000_000
  ) {
    return { ok: false, error: "Stock must be a whole number, 0 or more." };
  }

  const image = b.image === undefined ? "" : b.image;
  if (typeof image !== "string" || (image !== "" && !imageIdFromUrl(image))) {
    return {
      ok: false,
      error: "Image must be one uploaded through /api/admin/images.",
    };
  }

  const visible = b.visible === undefined ? true : b.visible;
  if (typeof visible !== "boolean") {
    return { ok: false, error: "Visible must be true or false." };
  }

  return {
    ok: true,
    value: {
      name,
      description: description.trim(),
      category: category.trim(),
      priceCents,
      stock,
      image,
      visible,
    },
  };
}

async function imageExists(url: string): Promise<boolean> {
  const id = imageIdFromUrl(url);
  return id ? (await Image.exists({ _id: id })) !== null : false;
}

async function removeImage(url: string): Promise<void> {
  const id = imageIdFromUrl(url);
  if (id) await Image.deleteOne({ _id: id });
}

/** A saved homepage image that no longer exists is cleared instead of blocking the save. */
async function dropMissingImages(home: HomeContent): Promise<HomeContent> {
  const keep = async (url: string): Promise<string> =>
    url && (await imageExists(url)) ? url : "";
  return {
    ...home,
    hero: { ...home.hero, image: await keep(home.hero.image) },
    story: { ...home.story, image: await keep(home.story.image) },
    features: await Promise.all(
      home.features.map(async (f) => ({ ...f, image: await keep(f.image) })),
    ),
  };
}

// ---- products -------------------------------------------------------------

// GET /api/admin/products  (includes hidden ones)
router.get("/products", async (_req, res) => {
  const list = await Product.find().sort({ createdAt: -1 });
  success(res, list.map(toDto));
});

// POST /api/admin/products  (no limit on how many products you can add)
router.post("/products", async (req, res) => {
  const parsed = parseProduct(req.body);
  if (!parsed.ok) {
    error(res, parsed.error, 400);
    return;
  }
  if (parsed.value.image && !(await imageExists(parsed.value.image))) {
    error(res, "That image no longer exists. Please upload it again.", 400);
    return;
  }
  const slug = await uniqueSlug(slugify(parsed.value.name) || "item", Product);
  const product = await Product.create({ ...parsed.value, slug });
  created(res, toDto(product));
});

// PUT /api/admin/products/:id   (slug stays stable so links keep working)
router.put("/products/:id", async (req, res) => {
  const id = String(req.params.id);
  const product = isObjectId(id) ? await Product.findById(id) : null;
  if (!product) {
    error(res, "Product not found", 404);
    return;
  }
  const parsed = parseProduct(req.body);
  if (!parsed.ok) {
    error(res, parsed.error, 400);
    return;
  }
  const oldImage = product.image;
  if (
    parsed.value.image &&
    parsed.value.image !== oldImage &&
    !(await imageExists(parsed.value.image))
  ) {
    error(res, "That image no longer exists. Please upload it again.", 400);
    return;
  }
  product.set(parsed.value);
  await product.save();
  if (oldImage && oldImage !== product.image) await removeImage(oldImage);
  success(res, toDto(product));
});

// PATCH /api/admin/products/:id/visible  { visible: boolean }
router.patch("/products/:id/visible", async (req, res) => {
  const id = String(req.params.id);
  const visible = req.body?.visible;
  if (typeof visible !== "boolean") {
    error(res, "Visible must be true or false.", 400);
    return;
  }
  const product = isObjectId(id) ? await Product.findById(id) : null;
  if (!product) {
    error(res, "Product not found", 404);
    return;
  }
  product.visible = visible;
  await product.save();
  success(res, toDto(product));
});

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

// ---- images ---------------------------------------------------------------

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

// ---- settings -------------------------------------------------------------

// PUT /api/admin/settings
router.put("/settings", async (req, res) => {
  const b = (req.body ?? {}) as Record<string, unknown>;
  const text = (v: unknown): string => (typeof v === "string" ? v.trim() : "");
  const storeName = text(b.storeName);
  const tagline = text(b.tagline);
  const currency = text(b.currency).toUpperCase();
  const contact = text(b.contact);
  const paymentInstructions = text(b.paymentInstructions);
  const shippingCents = b.shippingCents === undefined ? 0 : b.shippingCents;

  if (
    storeName.length > 40 ||
    tagline.length > 100 ||
    contact.length > 120 ||
    paymentInstructions.length > 1000
  ) {
    error(res, "One of the fields is too long.", 400);
    return;
  }
  if (!/^[A-Z]{3}$/.test(currency)) {
    error(res, "Currency must be a 3-letter code, like GBP or EUR.", 400);
    return;
  }
  if (
    typeof shippingCents !== "number" ||
    !Number.isInteger(shippingCents) ||
    shippingCents < 0 ||
    shippingCents > 10_000_000
  ) {
    error(res, "Shipping fee must be a whole number of cents.", 400);
    return;
  }

  // The homepage content is optional in this request: when it is missing, the stored content is kept.
  let home = (await getSettings()).home;
  if (b.home !== undefined) {
    const parsed = parseHome(b.home);
    if (!parsed.ok) {
      error(res, parsed.error, 400);
      return;
    }
    home = await dropMissingImages(parsed.value);
  }

  success(
    res,
    await saveSettings({
      storeName: storeName || "TCA Store",
      tagline,
      currency,
      contact,
      shippingCents,
      paymentInstructions,
      home,
    }),
  );
});

export default router;
