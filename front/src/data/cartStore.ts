import { computed, reactive, watch } from 'vue'
import { catalog } from '@/data/catalogStore'
import type { Product } from '@/types/models'

const KEY = 'cart.v1'
const MAX_QTY = 99

interface Line {
  productId: string
  qty: number
}

function load(): Line[] {
  try {
    const raw = localStorage.getItem(KEY)
    const list: unknown = raw ? JSON.parse(raw) : []
    if (!Array.isArray(list)) return []
    return list.filter((l): l is Line => !!l && typeof l.productId === 'string' && Number.isInteger(l.qty) && l.qty > 0)
  } catch {
    return []
  }
}

export const cart = reactive({ lines: load() })

watch(
  () => cart.lines,
  (v) => {
    try {
      localStorage.setItem(KEY, JSON.stringify(v))
    } catch {
      /* storage blocked: the cart still works until the page closes */
    }
  },
  { deep: true },
)

/** Cart lines joined with live product data. Hidden or sold-out products drop out. */
export const cartItems = computed(() =>
  cart.lines.flatMap((l) => {
    const product = catalog.products.find((p) => p.id === l.productId && p.visible)
    if (!product || product.stock <= 0) return []
    return [{ product, qty: Math.min(l.qty, product.stock, MAX_QTY) }]
  }),
)

export const cartCount = computed(() => cartItems.value.reduce((n, i) => n + i.qty, 0))
export const subtotalCents = computed(() => cartItems.value.reduce((n, i) => n + i.product.priceCents * i.qty, 0))

export function maxQty(product: Product): number {
  return Math.min(product.stock, MAX_QTY)
}

/** Returns false when the cart already holds the maximum available. */
export function addToCart(product: Product, qty = 1): boolean {
  const line = cart.lines.find((l) => l.productId === product.id)
  const current = line?.qty ?? 0
  const next = Math.min(current + qty, maxQty(product))
  if (next <= current) return false
  if (line) line.qty = next
  else cart.lines.push({ productId: product.id, qty: next })
  return true
}

export function setQty(product: Product, qty: number): void {
  if (qty <= 0) return removeLine(product.id)
  const line = cart.lines.find((l) => l.productId === product.id)
  if (line) line.qty = Math.min(qty, maxQty(product))
}

export function removeLine(productId: string): void {
  cart.lines = cart.lines.filter((l) => l.productId !== productId)
}

export function clearCart(): void {
  cart.lines = []
}
