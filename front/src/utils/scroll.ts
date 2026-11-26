/** Smooth-scrolls to the shop section, unless the visitor prefers reduced motion. */
export function scrollToShop(): void {
  const el = document.getElementById('shop')
  if (!el) return
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
}
