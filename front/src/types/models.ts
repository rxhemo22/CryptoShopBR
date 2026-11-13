// ─────────────────────────────────────────────────────────────────────────────
// Domain models. Prices are always integer cents.
// ─────────────────────────────────────────────────────────────────────────────

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

// ─── User ─────────────────────────────────────────────────────────────────────

export type UserRole = "customer" | "admin";

export interface Address {
  firstName: string;
  lastName: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  phone?: string;
}

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  isEmailVerified: boolean;
  addresses: Address[];
  createdAt: string;
  updatedAt: string;
}

// ─── Catalog ──────────────────────────────────────────────────────────────────

export interface Category {
  id: string;
  slug: string;
  name: string;
  description?: string;
  image?: string;
  parent?: Category | string;
  isActive: boolean;
  sortOrder: number;
}

export interface ProductImage {
  url: string;
  publicId?: string;
  alt?: string;
}

export interface ProductVariant {
  sku: string;
  size?: string;
  color?: string;
  colorHex?: string;
  price: number; // cents
  stock: number;
  weight?: number;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  description: string;
  richDescription?: string;
  category: Category | string;
  tags: string[];
  images: ProductImage[];
  variants: ProductVariant[];
  basePrice: number; // cents
  compareAtPrice?: number; // cents
  isActive: boolean;
  isFeatured: boolean;
  createdAt: string;
  updatedAt: string;
}

// ─── Cart ─────────────────────────────────────────────────────────────────────

export interface CartItem {
  id: string;
  productId: string;
  variantSku: string;
  name: string;
  image?: string;
  size?: string;
  color?: string;
  price: number; // cents
  quantity: number;
}

export interface Cart {
  id: string;
  userId?: string;
  items: CartItem[];
  subtotal: number; // cents
  expiresAt?: string;
}

// ─── Shipping ─────────────────────────────────────────────────────────────────

export interface ShippingMethod {
  id: string;
  name: string;
  description?: string;
  price: number; // cents
  estimatedDays?: string;
}

// ─── Order ────────────────────────────────────────────────────────────────────

export type OrderStatus =
  | "pending"
  | "payment_pending"
  | "paid"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "refunded";

export interface OrderItem {
  id: string;
  productId: string;
  variantSku: string;
  name: string;
  image?: string;
  size?: string;
  color?: string;
  price: number; // cents
  quantity: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId?: string;
  guestEmail?: string;
  status: OrderStatus;
  items: OrderItem[];
  subtotal: number; // cents
  shippingCost: number; // cents
  tax: number; // cents
  total: number; // cents
  shippingAddress: Address;
  billingAddress?: Address;
  shippingMethodId?: string;
  trackingNumber?: string;
  carrier?: string;
  paymentId?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

// ─── Payment (provider-neutral) ───────────────────────────────────────────────

export type PaymentStatus =
  | "created"
  | "pending"
  | "paid"
  | "failed"
  | "expired"
  | "cancelled"
  | "refunded";

export interface Payment {
  id: string;
  orderId: string;
  status: PaymentStatus;
  provider?: string; // set once a provider is chosen
  providerReference?: string; // provider's own id, opaque to the UI
  redirectUrl?: string; // where to send the customer to pay
  expiresAt?: string;
  currency: string;
  amount: number; // cents (fiat)
  createdAt: string;
  updatedAt: string;
}

// ─── Returns ──────────────────────────────────────────────────────────────────

export type ReturnStatus = "requested" | "approved" | "rejected" | "completed";

export interface ReturnItem {
  orderItemId: string;
  quantity: number;
  reason: string;
}

export interface Return {
  id: string;
  orderId: string;
  userId?: string;
  status: ReturnStatus;
  reason: string;
  items: ReturnItem[];
  refundAmount?: number; // cents
  adminNote?: string;
  processedAt?: string;
  createdAt: string;
  updatedAt: string;
}

// ─── Analytics ────────────────────────────────────────────────────────────────

export interface AnalyticsEvent {
  event: string;
  properties?: Record<string, unknown>;
  sessionId?: string;
}
