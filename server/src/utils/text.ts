/** Lowercase and strip accents, so "Café" matches "cafe". */
export function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function isObjectId(value: string): boolean {
  return /^[a-f0-9]{24}$/i.test(value);
}

/** "/api/images/<id>" -> "<id>", anything else -> null. */
export function imageIdFromUrl(url: string): string | null {
  const match = /^\/api\/images\/([a-f0-9]{24})$/i.exec(url);
  return match ? match[1] : null;
}
