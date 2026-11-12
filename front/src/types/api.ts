import type { PaginationMeta } from './models'

// Re-export for convenience
export type { PaginationMeta }

// ─── API Response Envelopes ──────────────────────────────────────────────────

export interface ApiError {
  field?: string
  message: string
}

export interface ApiResponse<T = unknown> {
  success: boolean
  data?: T
  message?: string
  errors?: ApiError[]
}

export interface PaginatedResponse<T = unknown> {
  success: boolean
  data: T[]
  meta: {
    page: number
    limit: number
    total: number
    totalPages: number
    hasNext: boolean
    hasPrev: boolean
  }
  message?: string
}

// ─── Auth ─────────────────────────────────────────────────────────────────────

export interface LoginRequest {
  email: string
  password: string
}

export interface RegisterRequest {
  email: string
  password: string
  firstName: string
  lastName: string
}

export interface AuthResponse {
  user: import('./models').User
  accessToken: string
}

export interface ForgotPasswordRequest {
  email: string
}

export interface ResetPasswordRequest {
  token: string
  password: string
}

// ─── Products ─────────────────────────────────────────────────────────────────

export interface ProductListQuery {
  page?: number
  limit?: number
  category?: string
  search?: string
  minPrice?: number
  maxPrice?: number
  size?: string
  color?: string
  featured?: boolean
  sort?: 'price_asc' | 'price_desc' | 'newest' | 'popular'
}

// ─── Cart ─────────────────────────────────────────────────────────────────────

export interface AddToCartRequest {
  productId: string
  variantSku: string
  quantity: number
}

export interface UpdateCartItemRequest {
  quantity: number
}

// ─── Orders ───────────────────────────────────────────────────────────────────

export interface CreateOrderRequest {
  shippingAddress: import('./models').Address
  billingAddress?: import('./models').Address
  notes?: string
}

// ─── Payments ─────────────────────────────────────────────────────────────────

export interface CreatePaymentRequest {
  orderId: string
}

export interface CreatePaymentResponse {
  paymentId: string
  hostedUrl: string
  expiresAt: string
}

// ─── Returns ──────────────────────────────────────────────────────────────────

export interface CreateReturnRequest {
  orderId: string
  reason: string
  items: Array<{
    orderItemId: string
    quantity: number
    reason: string
  }>
}

// Pagination meta type
declare module './models' {
  interface PaginationMeta {
    page: number
    limit: number
    total: number
    totalPages: number
    hasNext: boolean
    hasPrev: boolean
  }
}
