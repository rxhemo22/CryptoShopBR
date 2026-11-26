import { reactive } from 'vue'
import { api, ApiError, errorMessage } from '@/api/client'
import { isAdmin } from '@/data/adminSession'
import type { Product, ProductInput, SiteSettings } from '@/types/models'
import { normalize } from '@/utils/format'

export const MAX_PRODUCTS = 20
const DEFAULT_SETTINGS: SiteSettings = {
  storeName: 'TCA Store', tagline: '', currency: 'GBP', contact: '', shippingCents: 0, paymentInstructions: '',
}

export const catalog = reactive({
  products: [] as Product[],
  settings: { ...DEFAULT_SETTINGS } as SiteSettings,
  status: 'loading' as 'loading' | 'ready' | 'error',
  error: '',
})

let latest = 0 // only the newest request may update the state

async function load(admin: boolean): Promise<void> {
  const id = ++latest
  if (catalog.status !== 'ready') catalog.status = 'loading'
  try {
    const [products, settings] = await Promise.all([
      api<Product[]>('GET', admin ? '/admin/products' : '/products'),
      api<SiteSettings>('GET', '/settings'),
    ])
    if (id !== latest) return
    catalog.products = products
    catalog.settings = settings
    catalog.status = 'ready'
    catalog.error = ''
  } catch (e) {
    if (id !== latest) return
    if (admin && e instanceof ApiError && e.status === 401) return load(false) // session expired
    catalog.status = 'error'
    catalog.error = errorMessage(e, 'Could not load products.')
  }
}

/** Admin sees every product, visitors only the visible ones. */
export function refresh(): Promise<void> {
  return load(isAdmin.value)
}

type Result = { ok: true } | { ok: false; error: string }

export async function saveProduct(input: ProductInput, id?: string): Promise<Result> {
  try {
    if (id) {
      const saved = await api<Product>('PUT', `/admin/products/${id}`, input)
      catalog.products = catalog.products.map((p) => (p.id === id ? saved : p))
    } else {
      const saved = await api<Product>('POST', '/admin/products', input)
      catalog.products = [saved, ...catalog.products]
    }
    return { ok: true }
  } catch (e) {
    return { ok: false, error: errorMessage(e) }
  }
}

export async function removeProduct(id: string): Promise<Result> {
  try {
    await api('DELETE', `/admin/products/${id}`)
    catalog.products = catalog.products.filter((p) => p.id !== id)
    return { ok: true }
  } catch (e) {
    return { ok: false, error: errorMessage(e) }
  }
}

export async function setVisible(id: string, visible: boolean): Promise<Result> {
  try {
    const saved = await api<Product>('PATCH', `/admin/products/${id}/visible`, { visible })
    catalog.products = catalog.products.map((p) => (p.id === id ? saved : p))
    return { ok: true }
  } catch (e) {
    return { ok: false, error: errorMessage(e) }
  }
}

export async function saveSettings(next: SiteSettings): Promise<Result> {
  try {
    catalog.settings = await api<SiteSettings>('PUT', '/admin/settings', next)
    return { ok: true }
  } catch (e) {
    return { ok: false, error: errorMessage(e) }
  }
}

/** Uploads a photo; returns the URL to store on the product. */
export async function uploadImage(file: File): Promise<string> {
  const form = new FormData()
  form.append('image', file)
  const res = await api<{ id: string; url: string }>('POST', '/admin/images', form)
  return res.url
}

export function getBySlug(slug: string): Product | undefined {
  return catalog.products.find((p) => p.slug === slug)
}

/** Every word must match name or description; ignores case and accents. */
export function searchProducts(query: string, includeHidden = false): Product[] {
  const tokens = normalize(query).split(/\s+/).filter(Boolean)
  return catalog.products
    .filter((p) => includeHidden || p.visible)
    .filter((p) => {
      const hay = normalize(`${p.name} ${p.description}`)
      return tokens.every((t) => hay.includes(t))
    })
    .sort((a, b) => b.createdAt - a.createdAt)
}
