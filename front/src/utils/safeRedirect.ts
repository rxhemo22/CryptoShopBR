/** Only same-site paths are allowed as a post-login destination (stops open-redirect phishing links). */
export function safeRedirect(raw: unknown, fallback = '/'): string {
  const value = Array.isArray(raw) ? raw[0] : raw
  if (typeof value !== 'string') return fallback
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return fallback
  for (const ch of value) {
    if (ch.charCodeAt(0) < 32) return fallback // control characters, e.g. a newline trick
  }
  try {
    const u = new URL(value, 'http://same-site.invalid')
    if (u.origin !== 'http://same-site.invalid') return fallback
    return u.pathname + u.search + u.hash
  } catch {
    return fallback
  }
}
