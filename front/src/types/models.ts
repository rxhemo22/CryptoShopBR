export interface HomeFeature {
  title: string
  text: string
  image: string
}

export interface HomeContent {
  announcement: { enabled: boolean; text: string; link: string }
  hero: { headline: string; subline: string; image: string; buttonLabel: string }
  features: HomeFeature[]
  story: { title: string; text: string; image: string }
  instagram: string
}

export interface Product {
  id: string
  slug: string
  name: string
  description: string
  priceCents: number
  stock: number
  image: string
  category: string
  visible: boolean
  createdAt: number
}

export type ProductInput = Omit<Product, 'id' | 'slug' | 'createdAt' | 'category'> & { category?: string }

export interface SiteSettings {
  storeName: string
  tagline: string
  currency: string
  contact: string
  shippingCents: number
  paymentInstructions: string
  ageGateEnabled: boolean
  home: HomeContent
}

export type OrderStatus = 'awaiting_payment' | 'paid' | 'shipped' | 'cancelled'

export interface OrderLine {
  productId: string
  name: string
  priceCents: number
  qty: number
}

export interface Order {
  orderNumber: string
  status: OrderStatus
  items: OrderLine[]
  subtotalCents: number
  shippingCents: number
  totalCents: number
  currency: string
  customer: { name: string; email: string; phone: string }
  address: { line1: string; city: string; postalCode: string; country: string }
  createdAt: number
  expiresAt: number
}

export interface AdminOrder extends Order {
  id: string
  note: string
  txReference: string
  cancelReason: string
  paidAt: number | null
}

export interface NewOrder {
  items: { productId: string; qty: number }[]
  customer: Order['customer']
  address: Order['address']
  note: string
  acceptedTerms: boolean
}
