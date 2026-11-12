import type { Model } from 'mongoose';

/**
 * Convert a string to a URL-safe slug.
 * e.g. "Hello World! 123" → "hello-world-123"
 */
export function slugify(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .normalize('NFD')                    // decompose accented chars
    .replace(/[\u0300-\u036f]/g, '')    // strip accent diacritics
    .replace(/[^a-z0-9\s-]/g, '')      // remove non-alphanumeric (except spaces and hyphens)
    .replace(/\s+/g, '-')              // spaces → hyphens
    .replace(/-+/g, '-')               // collapse multiple hyphens
    .replace(/^-|-$/g, '');            // trim leading/trailing hyphens
}

/**
 * Generate a unique slug for a Mongoose model by appending a numeric suffix
 * when a collision is detected.
 *
 * @param base - Base text to slugify
 * @param Model - Mongoose model with a `slug` field
 * @param excludeId - Optional document ID to exclude from collision check (for updates)
 */
export async function uniqueSlug(
  base: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  Model: Model<any>,
  excludeId?: string,
): Promise<string> {
  const baseSlug = slugify(base);
  let candidate = baseSlug;
  let suffix = 1;

  while (true) {
    const query: Record<string, unknown> = { slug: candidate };
    if (excludeId) {
      query._id = { $ne: excludeId };
    }

    const existing = await Model.findOne(query).select('_id').lean();

    if (!existing) {
      return candidate;
    }

    candidate = `${baseSlug}-${suffix}`;
    suffix++;
  }
}
