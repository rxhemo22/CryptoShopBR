import { Router } from "express";
import { Image } from "../models/Image.js";
import { isObjectId } from "../utils/text.js";
import { error } from "../utils/response.js";

const router = Router();

// GET /api/images/:id  (public, cached for a year because ids never change)
router.get("/:id", async (req, res) => {
  const id = String(req.params.id);
  const image = isObjectId(id) ? await Image.findById(id) : null;
  if (!image) {
    error(res, "Image not found", 404);
    return;
  }
  res.set({
    "Content-Type": image.contentType,
    "Cache-Control": "public, max-age=31536000, immutable",
  });
  res.send(image.data);
});

export default router;
