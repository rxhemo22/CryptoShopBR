import { Image } from "../models/Image.js";
import { Product } from "../models/Product.js";
import { getSettings } from "../models/Settings.js";
import { homeImages, type HomeContent } from "../utils/homeContent.js";
import { imageIdFromUrl } from "../utils/text.js";

export async function imageExists(url: string): Promise<boolean> {
  const id = imageIdFromUrl(url);
  return id ? (await Image.exists({ _id: id })) !== null : false;
}

export async function removeImage(url: string): Promise<void> {
  const id = imageIdFromUrl(url);
  if (id) await Image.deleteOne({ _id: id });
}

/** A saved homepage image that no longer exists is cleared instead of blocking the save. */
export async function dropMissingImages(
  home: HomeContent,
): Promise<HomeContent> {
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
