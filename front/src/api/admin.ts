import axios from "axios";
import apiClient from "./client";
import { mockProducts } from "@/data/mockProducts";
import type {
  Order,
  OrderItem,
  OrderStatus,
  Payment,
  PaymentStatus,
  Product,
  ProductImage,
  ProductVariant,
  Return,
  ReturnStatus,
  User,
} from "@/types/models";

// Mock data is the default. Set VITE_USE_MOCKS=false to use the real API.
// NOTE: every real endpoint path below (/api/admin/...) is an assumption.
// Match them to your server when the backend exists.
const USE_MOCKS = import.meta.env.VITE_USE_MOCKS !== "false";

const delay = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms));
const DAY = 86_400_000;

type Envelope<T> = { success: boolean; data: T };

async function apiGet<T>(
  url: string,
  params?: Record<string, unknown>,
): Promise<T> {
  const res = await apiClient.get<Envelope<T>>(url, { params });
  return res.data.data;
}

async function apiSend<T>(
  method: "post" | "put" | "patch" | "delete",
  url: string,
  data?: unknown,
): Promise<T> {
  const res = await apiClient.request<Envelope<T>>({ method, url, data });
  return res.data.data;
}

// ─── Types ────────────────────────────────────────────────────────────────────

export interface AdminOrder extends Order {
  customerEmail: string;
}

export interface AdminPayment extends Payment {
  orderNumber: string;
}

export interface AdminReturn extends Return {
  orderNumber: string;
  customerEmail: string;
}

export interface AdminCustomer extends User {
  orderCount: number;
  totalSpent: number; // cents
}

export interface StoreSettings {
  storeName: string;
  supportEmail: string;
  currency: string;
  flatShippingCents: number;
  freeShippingThresholdCents: number; // 0 = no free shipping
  taxRatePercent: number;
  lowStockThreshold: number;
  guestCheckout: boolean;
}

export interface DashboardData {
  revenue: number; // cents, paid orders only
  orderCount: number;
  awaitingFulfilment: number;
  openReturns: number;
  customerCount: number;
  lowStockCount: number;
  revenueByDay: Array<{ label: string; cents: number }>;
  recentOrders: AdminOrder[];
}

export interface ProductInput {
  name: string;
  slug: string;
  description: string;
  category: string; // category slug
  basePrice: number; // cents
  compareAtPrice?: number; // cents
  tags: string[];
  images: ProductImage[];
  variants: ProductVariant[];
  isActive: boolean;
  isFeatured: boolean;
}

/** Which statuses an order may move to next. */
export const NEXT_STATUSES: Record<OrderStatus, OrderStatus[]> = {
  pending: ["payment_pending", "cancelled"],
  payment_pending: ["paid", "cancelled"],
  paid: ["processing", "cancelled", "refunded"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: ["refunded"],
  cancelled: [],
  refunded: [],
};

const REVENUE_STATUSES: OrderStatus[] = [
  "paid",
  "processing",
  "shipped",
  "delivered",
];

// ─── ⚠️ DEMO DATA ONLY. Delete this block when the real API is connected. ────

// Admin edits mutate the shared mock list, so the storefront sees them too.
const products: Product[] = mockProducts;

const demoCustomers: User[] = [
  ["Ava", "Miller"],
  ["Liam", "Johnson"],
  ["Noah", "Garcia"],
  ["Mia", "Brown"],
  ["Ethan", "Davis"],
  ["Zoe", "Wilson"],
].map(([first, last], i) => {
  const created = new Date(Date.now() - (90 - i * 10) * DAY).toISOString();
  return {
    id: `u${i + 1}`,
    email: `${first.toLowerCase()}@example.com`,
    firstName: first,
    lastName: last,
    role: "customer" as const,
    isEmailVerified: i !== 4,
    addresses: [],
    createdAt: created,
    updatedAt: created,
  };
});

const STATUS_CYCLE: OrderStatus[] = [
  "paid",
  "processing",
  "shipped",
  "delivered",
  "payment_pending",
  "delivered",
  "cancelled",
  "paid",
  "delivered",
  "refunded",
  "processing",
  "delivered",
  "pending",
  "shipped",
];

function makeOrder(n: number): AdminOrder {
  const guest = n % 5 === 0;
  const customer = demoCustomers[n % demoCustomers.length];
  const status = STATUS_CYCLE[n % STATUS_CYCLE.length];

  const items: OrderItem[] = [0, 1].slice(0, 1 + (n % 2)).map((k) => {
    const p = mockProducts[(n * 3 + k * 5) % mockProducts.length];
    const v = p.variants.find((x) => x.stock > 0) ?? p.variants[0];
    return {
      id: `oi-${n}-${k}`,
      productId: p.id,
      variantSku: v.sku,
      name: p.name,
      image: p.images[0]?.url,
      size: v.size,
      color: v.color,
      price: v.price,
      quantity: 1 + ((n + k) % 2),
    };
  });

  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const shippingCost = subtotal >= 10000 ? 0 : 590;
  const tax = Math.round(subtotal * 0.08);
  const created = new Date(
    Date.now() - (n % 14) * DAY - n * 3_600_000,
  ).toISOString();
  const hasTracking = status === "shipped" || status === "delivered";

  return {
    id: `o${n}`,
    orderNumber: `DEMO-${2000 + n}`,
    userId: guest ? undefined : customer.id,
    guestEmail: guest ? "guest@example.com" : undefined,
    customerEmail: guest ? "guest@example.com" : customer.email,
    status,
    items,
    subtotal,
    shippingCost,
    tax,
    total: subtotal + shippingCost + tax,
    shippingAddress: {
      firstName: guest ? "Guest" : customer.firstName,
      lastName: guest ? "Buyer" : customer.lastName,
      line1: `${10 + n} Sample Street`,
      city: "Sampleville",
      state: "CA",
      postalCode: "90000",
      country: "US",
    },
    trackingNumber: hasTracking ? `DEMO${100000 + n}` : undefined,
    carrier: hasTracking ? "Demo Post" : undefined,
    createdAt: created,
    updatedAt: created,
  };
}

const orders: AdminOrder[] = Array.from({ length: 14 }, (_, i) =>
  makeOrder(i + 1),
);

const RETURN_STATUSES: ReturnStatus[] = ["requested", "approved", "completed"];
const RETURN_REASONS = ["Too small", "Not as described", "Changed my mind"];

const returns: AdminReturn[] = orders
  .filter((o) => o.status === "delivered")
  .slice(0, 3)
  .map((o, i) => ({
    id: `r${i + 1}`,
    orderId: o.id,
    orderNumber: o.orderNumber,
    customerEmail: o.customerEmail,
    userId: o.userId,
    status: RETURN_STATUSES[i],
    reason: RETURN_REASONS[i],
    items: [
      { orderItemId: o.items[0].id, quantity: 1, reason: RETURN_REASONS[i] },
    ],
    refundAmount:
      RETURN_STATUSES[i] === "completed" ? o.items[0].price : undefined,
    processedAt: RETURN_STATUSES[i] === "completed" ? o.createdAt : undefined,
    createdAt: o.createdAt,
    updatedAt: o.createdAt,
  }));

let settings: StoreSettings = {
  storeName: "Your Store",
  supportEmail: "support@example.com",
  currency: "USD",
  flatShippingCents: 590,
  freeShippingThresholdCents: 10000,
  taxRatePercent: 8,
  lowStockThreshold: 3,
  guestCheckout: true,
};

const PAYMENT_FOR_ORDER: Record<OrderStatus, PaymentStatus> = {
  pending: "created",
  payment_pending: "pending",
  paid: "paid",
  processing: "paid",
  shipped: "paid",
  delivered: "paid",
  cancelled: "cancelled",
  refunded: "refunded",
};

function paymentFor(o: AdminOrder): AdminPayment {
  return {
    id: `pay-${o.id}`,
    orderId: o.id,
    orderNumber: o.orderNumber,
    status: PAYMENT_FOR_ORDER[o.status],
    provider: "demo",
    providerReference: `demo_${o.id}`,
    currency: "USD",
    amount: o.total,
    expiresAt:
      o.status === "payment_pending"
        ? new Date(Date.now() + 3_600_000).toISOString()
        : undefined,
    createdAt: o.createdAt,
    updatedAt: o.updatedAt,
  };
}

const newestFirst = <T extends { createdAt: string }>(list: T[]): T[] =>
  [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

// ─── Dashboard ────────────────────────────────────────────────────────────────

export async function getDashboard(): Promise<DashboardData> {
  if (!USE_MOCKS) return apiGet<DashboardData>("/api/admin/dashboard");

  await delay();
  const paid = orders.filter((o) => REVENUE_STATUSES.includes(o.status));

  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - (6 - i));
    return d;
  });

  const revenueByDay = days.map((d) => {
    const start = d.getTime();
    const cents = paid
      .filter((o) => {
        const t = new Date(o.createdAt).getTime();
        return t >= start && t < start + DAY;
      })
      .reduce((sum, o) => sum + o.total, 0);
    return {
      label: d.toLocaleDateString("en-US", { weekday: "short" }),
      cents,
    };
  });

  return {
    revenue: paid.reduce((sum, o) => sum + o.total, 0),
    orderCount: orders.length,
    awaitingFulfilment: orders.filter(
      (o) => o.status === "paid" || o.status === "processing",
    ).length,
    openReturns: returns.filter((r) => r.status === "requested").length,
    customerCount: demoCustomers.length,
    lowStockCount: products
      .filter((p) => p.isActive)
      .flatMap((p) => p.variants)
      .filter((v) => v.stock <= settings.lowStockThreshold).length,
    revenueByDay,
    recentOrders: newestFirst(orders).slice(0, 5),
  };
}

// ─── Products ─────────────────────────────────────────────────────────────────

export async function adminListProducts(): Promise<Product[]> {
  if (!USE_MOCKS) return apiGet<Product[]>("/api/admin/products");
  await delay();
  return [...products];
}

/** Returns null when the product does not exist. */
export async function adminGetProduct(id: string): Promise<Product | null> {
  if (!USE_MOCKS) {
    try {
      return await apiGet<Product>(
        `/api/admin/products/${encodeURIComponent(id)}`,
      );
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 404) return null;
      throw err;
    }
  }
  await delay();
  return products.find((p) => p.id === id) ?? null;
}

export async function adminSaveProduct(
  input: ProductInput,
  id?: string,
): Promise<Product> {
  if (!USE_MOCKS) {
    return id
      ? apiSend<Product>(
          "put",
          `/api/admin/products/${encodeURIComponent(id)}`,
          input,
        )
      : apiSend<Product>("post", "/api/admin/products", input);
  }

  await delay();
  if (products.some((p) => p.slug === input.slug && p.id !== id)) {
    throw new Error("That URL slug is already used by another product.");
  }
  const now = new Date().toISOString();

  if (id) {
    const index = products.findIndex((p) => p.id === id);
    if (index === -1) throw new Error("Product not found.");
    const updated: Product = { ...products[index], ...input, updatedAt: now };
    products[index] = updated;
    return updated;
  }

  const created: Product = {
    ...input,
    id: `p-${Date.now()}`,
    createdAt: now,
    updatedAt: now,
  };
  products.unshift(created);
  return created;
}

export async function adminSetProductActive(
  id: string,
  isActive: boolean,
): Promise<Product> {
  if (!USE_MOCKS) {
    return apiSend<Product>(
      "patch",
      `/api/admin/products/${encodeURIComponent(id)}`,
      { isActive },
    );
  }
  await delay(150);
  const product = products.find((p) => p.id === id);
  if (!product) throw new Error("Product not found.");
  product.isActive = isActive;
  product.updatedAt = new Date().toISOString();
  return { ...product };
}

export async function adminDeleteProduct(id: string): Promise<void> {
  if (!USE_MOCKS) {
    await apiSend<unknown>(
      "delete",
      `/api/admin/products/${encodeURIComponent(id)}`,
    );
    return;
  }
  await delay();
  const index = products.findIndex((p) => p.id === id);
  if (index !== -1) products.splice(index, 1);
}

export async function adminUpdateStock(
  productId: string,
  sku: string,
  stock: number,
): Promise<void> {
  if (!USE_MOCKS) {
    await apiSend<unknown>(
      "patch",
      `/api/admin/products/${encodeURIComponent(productId)}/variants/${encodeURIComponent(sku)}`,
      { stock },
    );
    return;
  }
  await delay(150);
  const variant = products
    .find((p) => p.id === productId)
    ?.variants.find((v) => v.sku === sku);
  if (!variant) throw new Error("Variant not found.");
  variant.stock = stock;
}

// ─── Orders ───────────────────────────────────────────────────────────────────

export async function adminListOrders(): Promise<AdminOrder[]> {
  if (!USE_MOCKS) return apiGet<AdminOrder[]>("/api/admin/orders");
  await delay();
  return newestFirst(orders);
}

/** Returns null when the order does not exist. */
export async function adminGetOrder(id: string): Promise<AdminOrder | null> {
  if (!USE_MOCKS) {
    try {
      return await apiGet<AdminOrder>(
        `/api/admin/orders/${encodeURIComponent(id)}`,
      );
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 404) return null;
      throw err;
    }
  }
  await delay();
  const order = orders.find((o) => o.id === id);
  return order ? { ...order } : null;
}

export async function adminUpdateOrderStatus(
  id: string,
  status: OrderStatus,
  shipping?: { trackingNumber?: string; carrier?: string },
): Promise<AdminOrder> {
  if (!USE_MOCKS) {
    return apiSend<AdminOrder>(
      "patch",
      `/api/admin/orders/${encodeURIComponent(id)}/status`,
      {
        status,
        ...shipping,
      },
    );
  }
  await delay();
  const order = orders.find((o) => o.id === id);
  if (!order) throw new Error("Order not found.");
  if (!NEXT_STATUSES[order.status].includes(status)) {
    throw new Error(
      `An order cannot move from "${order.status}" to "${status}".`,
    );
  }
  order.status = status;
  if (shipping?.trackingNumber) order.trackingNumber = shipping.trackingNumber;
  if (shipping?.carrier) order.carrier = shipping.carrier;
  order.updatedAt = new Date().toISOString();
  return { ...order };
}

// ─── Payments ─────────────────────────────────────────────────────────────────

export async function adminListPayments(): Promise<AdminPayment[]> {
  if (!USE_MOCKS) return apiGet<AdminPayment[]>("/api/admin/payments");
  await delay();
  return newestFirst(orders.map(paymentFor));
}

// ─── Returns ──────────────────────────────────────────────────────────────────

export async function adminListReturns(): Promise<AdminReturn[]> {
  if (!USE_MOCKS) return apiGet<AdminReturn[]>("/api/admin/returns");
  await delay();
  return newestFirst(returns);
}

export async function adminUpdateReturn(
  id: string,
  patch: { status: ReturnStatus; refundAmount?: number; adminNote?: string },
): Promise<AdminReturn> {
  if (!USE_MOCKS) {
    return apiSend<AdminReturn>(
      "patch",
      `/api/admin/returns/${encodeURIComponent(id)}`,
      patch,
    );
  }
  await delay();
  const entry = returns.find((r) => r.id === id);
  if (!entry) throw new Error("Return not found.");

  const allowed: Record<ReturnStatus, ReturnStatus[]> = {
    requested: ["approved", "rejected"],
    approved: ["completed"],
    rejected: [],
    completed: [],
  };
  if (!allowed[entry.status].includes(patch.status)) {
    throw new Error("This return cannot be changed that way.");
  }

  entry.status = patch.status;
  if (patch.refundAmount !== undefined) entry.refundAmount = patch.refundAmount;
  if (patch.adminNote !== undefined) entry.adminNote = patch.adminNote;
  entry.updatedAt = new Date().toISOString();
  if (patch.status === "rejected" || patch.status === "completed")
    entry.processedAt = entry.updatedAt;
  return { ...entry };
}

// ─── Customers ────────────────────────────────────────────────────────────────

export async function adminListCustomers(): Promise<AdminCustomer[]> {
  if (!USE_MOCKS) return apiGet<AdminCustomer[]>("/api/admin/customers");
  await delay();
  return demoCustomers.map((c) => {
    const mine = orders.filter((o) => o.userId === c.id);
    return {
      ...c,
      orderCount: mine.length,
      totalSpent: mine
        .filter((o) => REVENUE_STATUSES.includes(o.status))
        .reduce((sum, o) => sum + o.total, 0),
    };
  });
}

// ─── Settings ─────────────────────────────────────────────────────────────────

export async function getSettings(): Promise<StoreSettings> {
  if (!USE_MOCKS) return apiGet<StoreSettings>("/api/admin/settings");
  await delay(100);
  return { ...settings };
}

export async function saveSettings(
  next: StoreSettings,
): Promise<StoreSettings> {
  if (!USE_MOCKS)
    return apiSend<StoreSettings>("put", "/api/admin/settings", next);
  await delay();
  settings = { ...next };
  return { ...settings };
}
