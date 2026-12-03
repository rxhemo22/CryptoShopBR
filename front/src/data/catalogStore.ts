import { reactive } from 'vue'
import { api, ApiError, errorMessage } from '@/api/client'
import { isAdmin } from '@/data/adminSession'
import { DEFAULT_HOME } from '@/data/homeDefaults'
import { pushToast } from '@/data/toast'
import type { Product, ProductInput, SiteSettings } from '@/types/models'
import { normalize } from '@/utils/format'

const DEFAULT_SETTINGS: SiteSettings = {
  storeName: 'TCA Store',
  tagline: '',
  currency: 'GBP',
  contact: '',
  shippingCents: 0,
  paymentInstructions: '',
  ageGateEnabled: true,
  home: DEFAULT_HOME,
}

const CACHE_KEY = 'catalog-cache.v2'
const UNDO_MS = 6000

interface Cache {
  products: Product[]
  settings: SiteSettings
}

function readCache(): Cache | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const v = JSON.parse(raw) as Partial<Cache>
    return Array.isArray(v.products) && v.settings && typeof v.settings === 'object' ? (v as Cache) : null
  } catch {
    return null
  }
}

/** Only visible products are ever cached, so hidden ones never sit in a visitor's browser. */
function writeCache(products: Product[], settings: SiteSettings): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ products: products.filter((p) => p.visible), settings }))
  } catch {
    /* storage full or blocked: the site just loads without the cache */
  }
}

// Stale-while-revalidate: show the last known catalogue instantly, then refresh it in the background.
const cached = readCache()

export const catalog = reactive({
  products: (cached?.products ?? []) as Product[],
  settings: { ...DEFAULT_SETTINGS, ...(cached?.settings ?? {}) } as SiteSettings,
  status: (cached ? 'ready' : 'loading') as 'loading' | 'ready' | 'error',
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
    catalog.settings = { ...DEFAULT_SETTINGS, ...settings }
    catalog.status = 'ready'
    catalog.error = ''
    writeCache(products, catalog.settings)
  } catch (e) {
    if (id !== latest) return
    if (admin && e instanceof ApiError && e.status === 401) return load(false) // session expired
    catalog.error = errorMessage(e, 'Could not load products.')
    // With cached products we keep showing them; only an empty catalogue becomes an error screen.
    if (catalog.products.length === 0) catalog.status = 'error'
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

/**
 * Removes the product from the list at once and shows an Undo toast.
 * The server delete only happens after the undo window closes.
 */
export function deleteWithUndo(id: string): void {
  const index = catalog.products.findIndex((p) => p.id === id)
  if (index < 0) return
  const [product] = catalog.products.splice(index, 1)
  if (!product) return
  const restore = () => catalog.products.splice(Math.min(index, catalog.products.length), 0, product)

  const timer = setTimeout(async () => {
    const res = await removeProduct(id)
    if (!res.ok) {
      restore()
      pushToast(res.error, 'err')
    }
  }, UNDO_MS)

  pushToast(
    `Deleted "${product.name}"`,
    'ok',
    {
      label: 'Undo',
      run: () => {
        clearTimeout(timer)
        restore()
      },
    },
    UNDO_MS,
  )
}

/** Optimistic: the switch flips immediately and rolls back if the server refuses. */
export async function setVisible(id: string, visible: boolean): Promise<Result> {
  const item = catalog.products.find((p) => p.id === id)
  if (!item) return { ok: false, error: 'Product not found.' }
  const previous = item.visible
  item.visible = visible
  try {
    const saved = await api<Product>('PATCH', `/admin/products/${id}/visible`, { visible })
    catalog.products = catalog.products.map((p) => (p.id === id ? saved : p))
    return { ok: true }
  } catch (e) {
    item.visible = previous
    return { ok: false, error: errorMessage(e) }
  }
}

export async function saveSettings(next: SiteSettings): Promise<Result> {
  try {
    const saved = await api<SiteSettings>('PUT', '/admin/settings', next)
    catalog.settings = { ...DEFAULT_SETTINGS, ...saved }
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
