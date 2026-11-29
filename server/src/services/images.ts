import { Image } from "../models/Image.js";
import { Product } from "../models/Product.js";
import { getSettings } from "../models/Settings.js";
import { homeImages } from "../utils/homeContent.js";
import { imageIdFromUrl } from "../utils/text.js";

/** Deletes uploaded photos that nothing uses (older than 1 hour, so a photo being uploaded is never touched). */
export async function deleteOrphanImages(): Promise<number> {
  const cutoff = new Date(Date.now() - 60 * 60 * 1000);
  const used = new Set<string>();

  for (const url of (await Product.distinct("image")) as string[]) {
    const id = imageIdFromUrl(url);
    if (id) used.add(id);
  }
  const { home } = await getSettings();
  for (const url of homeImages(home)) {
    const id = imageIdFromUrl(url);
    if (id) used.add(id);
  }

  const old = await Image.find({ createdAt: { $lt: cutoff } })
    .select("_id")
    .lean();
  const orphans = old.filter((i) => !used.has(String(i._id))).map((i) => i._id);
  if (orphans.length > 0) await Image.deleteMany({ _id: { $in: orphans } });
  return orphans.length;
}
