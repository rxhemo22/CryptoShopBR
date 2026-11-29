import { computed, ref } from 'vue'
import { catalog } from '@/data/catalogStore'
import type { Product } from '@/types/models'

/** '' means "all products". Shared by the header menu, the category tiles and the shop section. */
export const activeCategory = ref('')

export const categories = computed(() => {
  const seen = new Map<string, { name: string; count: number }>()
  for (const p of catalog.products) {
    const name = (p.category ?? '').trim()
    if (!p.visible || !name) continue
    const key = name.toLowerCase()
    const hit = seen.get(key)
    if (hit) hit.count++
    else seen.set(key, { name, count: 1 })
  }
  return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name))
})

/** The newest product photo in a category: tiles show the real product, never a stock image. */
export function coverFor(name: string): Product | undefined {
  const key = name.toLowerCase()
  return catalog.products
    .filter((p) => p.visible && p.image && (p.category ?? '').trim().toLowerCase() === key)
    .sort((a, b) => b.createdAt - a.createdAt)[0]
}
