// ─────────────────────────────────────────────────────────────────────────────
// Domain Model Interfaces
// ─────────────────────────────────────────────────────────────────────────────

export type UserRole = 'customer' | 'admin'

export interface Address {
  firstName: string
  lastName: string
  line1: string
  line2?: string
  city: string
  state: string
  postalCode: string
  country: string
  phone?: string
}

export interface User {
  id: string
  email: string
  firstName: string
  lastName: string
  role: UserRole
  isEmailVerified: boolean
  addresses: Address[]
  createdAt: string
  updatedAt: string
}

// ─── Product ──────────────────────────────────────────────────────────────────

export interface ProductImage {
  url: string
  publicId?: string
  alt?: string
}

export interface ProductVariant {
  sku: string
  size?: string
  color?: string
  price: number // cents
  stock: number
  weight?: number
}

export interface Product {
  id: string
  slug: string
  name: string
  description: string
  richDescription?: string
  category: Category | string
  tags: string[]
  images: ProductImage[]
  variants: ProductVariant[]
  basePrice: number // cents
  compareAtPrice?: number // cents
  isActive: boolean
  isFeatured: boolean
  createdAt: string
  updatedAt: string
}

// ─── Category ─────────────────────────────────────────────────────────────────

export interface Category {
  id: string
  slug: string
  name: string
  description?: string
  image?: string
  parent?: Category | string
  isActive: boolean
  sortOrder: number
}

// ─── Cart ─────────────────────────────────────────────────────────────────────

export interface CartItem {
  id: string
  productId: string
  variantSku: string
  name: string
  image?: string
  price: number // cents
  quantity: number
}

export interface Cart {
  id: string
  userId?: string
  items: CartItem[]
  subtotal: number // cents
  expiresAt?: string
}

// ─── Order ────────────────────────────────────────────────────────────────────

export type OrderStatus =
  | 'pending'
  | 'payment_pending'
  | 'paid'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'refunded'

export interface OrderItem {
  id: string
  productId: string
  variantSku: string
  name: string
  image?: string
  price: number // cents
  quantity: number
}

export interface Order {
  id: string
  orderNumber: string
  userId?: string
  guestEmail?: string
  status: OrderStatus
  items: OrderItem[]
  subtotal: number // cents
  shippingCost: number // cents
  tax: number // cents
  total: number // cents
  shippingAddress: Address
  billingAddress?: Address
  trackingNumber?: string
  carrier?: string
  paymentId?: string
  notes?: string
  createdAt: string
  updatedAt: string
}

// ─── Payment ──────────────────────────────────────────────────────────────────

export type PaymentStatus =
  | 'new'
  | 'pending'
  | 'confirmed'
  | 'failed'
  | 'expired'
  | 'cancelled'
  | 'resolved'

export interface Payment {
  id: string
  orderId: string
  chargeId?: string
  hostedUrl?: string
  expiresAt?: string
  status: PaymentStatus
  currency: string
  amount: number // cents
  cryptoAmount?: string
  cryptoCurrency?: string
  createdAt: string
  updatedAt: string
}

// ─── Return ───────────────────────────────────────────────────────────────────

export type ReturnStatus = 'requested' | 'approved' | 'rejected' | 'completed'

export interface ReturnItem {
  orderItemId: string
  quantity: number
  reason: string
}

export interface Return {
  id: string
  orderId: string
  userId: string
  status: ReturnStatus
  reason: string
  items: ReturnItem[]
  refundAmount?: number // cents
  adminNote?: string
  processedAt?: string
  createdAt: string
  updatedAt: string
}

// ─── Analytics ────────────────────────────────────────────────────────────────

export interface AnalyticsEvent {
  event: string
  properties?: Record<string, unknown>
  sessionId?: string
}
