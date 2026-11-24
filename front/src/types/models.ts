export interface Product {
  id: string
  slug: string
  name: string
  description: string
  priceCents: number
  stock: number
  image: string
  visible: boolean
  createdAt: number
}

export type ProductInput = Omit<Product, 'id' | 'slug' | 'createdAt'>

export interface SiteSettings {
  storeName: string
  tagline: string
  currency: string
  contact: string
}
