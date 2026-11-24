export function formatPrice(cents: number, currency = 'USD'): string {
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(cents / 100)
  } catch {
    return `${(cents / 100).toFixed(2)} ${currency}`
  }
}

/** Accepts "12,50", "12.5", "$12" (be liberal in what you accept). */
export function parsePriceToCents(input: string): number | null {
  const cleaned = input.replace(/,/g, '.').replace(/[^0-9.]/g, '')
  if (!cleaned) return null
  const n = Number(cleaned)
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : null
}

export function centsToInput(cents: number): string {
  return (cents / 100).toFixed(2)
}

export function slugify(text: string): string {
  return normalize(text)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

/** Only allow our own data URLs, https images or same-site paths. */
export function safeImageSrc(src: string): string {
  return /^(data:image\/(jpeg|png|webp|gif);base64,|https:\/\/|\/)/.test(src) ? src : ''
}

export function contactHref(contact: string, productName: string): string {
  const c = contact.trim()
  if (!c) return ''
  if (/^https?:\/\//i.test(c)) return c
  if (c.includes('@')) return `mailto:${c}?subject=${encodeURIComponent('Question about ' + productName)}`
  return `tel:${c.replace(/[^+\d]/g, '')}`
}
