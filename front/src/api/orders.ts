import axios from "axios";
import apiClient from "./client";
import { mockProducts } from "@/data/mockProducts";
import type { Order, OrderItem, OrderStatus, Return } from "@/types/models";
import type { CreateReturnRequest } from "@/types/api";

// Mock data is the default. Set VITE_USE_MOCKS=false to use the real API.
// NOTE: the real endpoint paths below are assumptions. Match them to your server.
const USE_MOCKS = import.meta.env.VITE_USE_MOCKS !== "false";

const delay = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms));

// ⚠️ DEMO DATA ONLY. Delete this block when the real API is connected.
function demoItem(
  orderNo: number,
  n: number,
  productIndex: number,
  quantity: number,
): OrderItem {
  const p = mockProducts[productIndex];
  const v = p.variants.find((x) => x.stock > 0) ?? p.variants[0];
  return {
    id: `oi-${orderNo}-${n}`,
    productId: p.id,
    variantSku: v.sku,
    name: p.name,
    image: p.images[0]?.url,
    size: v.size,
    color: v.color,
    price: v.price,
    quantity,
  };
}

function demoOrder(
  no: number,
  status: OrderStatus,
  daysAgo: number,
  items: OrderItem[],
  tracking?: { number: string; carrier: string },
): Order {
  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const shippingCost = subtotal >= 10000 ? 0 : 590;
  const tax = Math.round(subtotal * 0.08);
  const created = new Date(Date.now() - daysAgo * 86_400_000).toISOString();
  return {
    id: `o${no}`,
    orderNumber: `DEMO-${1000 + no}`,
    status,
    items,
    subtotal,
    shippingCost,
    tax,
    total: subtotal + shippingCost + tax,
    shippingAddress: {
      firstName: "Demo",
      lastName: "Customer",
      line1: "12 Sample Street",
      city: "Sampleville",
      state: "CA",
      postalCode: "90000",
      country: "US",
    },
    trackingNumber: tracking?.number,
    carrier: tracking?.carrier,
    createdAt: created,
    updatedAt: created,
  };
}

const demoOrders: Order[] = [
  demoOrder(1, "payment_pending", 0, [demoItem(1, 1, 0, 2)]),
  demoOrder(2, "shipped", 4, [demoItem(2, 1, 3, 1), demoItem(2, 2, 10, 1)], {
    number: "DEMO123456789",
    carrier: "Demo Post",
  }),
  demoOrder(3, "delivered", 21, [demoItem(3, 1, 7, 1), demoItem(3, 2, 5, 1)], {
    number: "DEMO987654321",
    carrier: "Demo Post",
  }),
];

const demoReturns: Return[] = [];

// ─── Orders ───────────────────────────────────────────────────────────────────

export async function listMyOrders(): Promise<Order[]> {
  if (!USE_MOCKS) {
    const res = await apiClient.get<{ success: boolean; data: Order[] }>(
      "/api/orders",
    );
    return res.data.data ?? [];
  }
  await delay();
  return [...demoOrders].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** Returns null when the order does not exist. */
export async function getMyOrder(id: string): Promise<Order | null> {
  if (!USE_MOCKS) {
    try {
      const res = await apiClient.get<{ success: boolean; data: Order }>(
        `/api/orders/${encodeURIComponent(id)}`,
      );
      return res.data.data ?? null;
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 404) return null;
      throw err;
    }
  }
  await delay();
  return demoOrders.find((o) => o.id === id) ?? null;
}

// ─── Returns ──────────────────────────────────────────────────────────────────

export async function listReturnsForOrder(orderId: string): Promise<Return[]> {
  if (!USE_MOCKS) {
    const res = await apiClient.get<{ success: boolean; data: Return[] }>(
      "/api/returns",
      {
        params: { orderId },
      },
    );
    return res.data.data ?? [];
  }
  await delay(100);
  return demoReturns.filter((r) => r.orderId === orderId);
}

export async function createReturn(
  request: CreateReturnRequest,
): Promise<Return> {
  if (!USE_MOCKS) {
    const res = await apiClient.post<{ success: boolean; data: Return }>(
      "/api/returns",
      request,
    );
    return res.data.data;
  }

  await delay();
  const order = demoOrders.find((o) => o.id === request.orderId);
  if (!order) throw new Error("Order not found.");
  if (order.status !== "delivered")
    throw new Error("Only delivered orders can be returned.");

  const now = new Date().toISOString();
  const created: Return = {
    id: `r-${Date.now()}`,
    orderId: request.orderId,
    status: "requested",
    reason: request.reason,
    items: request.items,
    createdAt: now,
    updatedAt: now,
  };
  demoReturns.push(created);
  return created;
}
