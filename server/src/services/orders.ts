import { randomBytes } from "crypto";
import { logger } from "../config/logger.js";
import {
  Order,
  ORDER_HOLD_HOURS,
  type OrderDoc,
  type OrderStatus,
} from "../models/Order.js";
import { Product } from "../models/Product.js";
import { getSettings } from "../models/Settings.js";
import { notifyNewOrder } from "./notifications.js";

export interface NewOrderInput {
  items: { productId: string; qty: number }[];
  customer: { name: string; email: string; phone: string };
  address: { line1: string; city: string; postalCode: string; country: string };
  note: string;
}

type Fail = { ok: false; status: number; error: string };
export type CreateResult = { ok: true; order: OrderDoc } | Fail;
export type ChangeResult = { ok: true; order: OrderDoc } | Fail;

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no 0/O/1/I
function newOrderNumber(): string {
  let s = "";
  for (const byte of randomBytes(8)) s += ALPHABET[byte % ALPHABET.length];
  return `ORD-${s}`;
}

type Reserved = { productId: string; qty: number }[];

export async function restoreStock(items: Reserved): Promise<void> {
  await Promise.all(
    items.map((i) =>
      Product.updateOne({ _id: i.productId }, { $inc: { stock: i.qty } }),
    ),
  );
}

/**
 * Prices come from the database, never from the browser.
 * The idempotency key makes a double click or a network retry return the same order instead of a second one.
 */
export async function createOrder(
  input: NewOrderInput,
  idempotencyKey?: string,
): Promise<CreateResult> {
  if (idempotencyKey) {
    const existing = await Order.findOne({ idempotencyKey });
    if (existing) return { ok: true, order: existing };
  }

  const settings = await getSettings();
  const products = await Product.find({
    _id: { $in: input.items.map((i) => i.productId) },
    visible: true,
  });
  const byId = new Map(products.map((p) => [p.id as string, p]));

  const lines: {
    productId: string;
    name: string;
    priceCents: number;
    qty: number;
  }[] = [];
  for (const it of input.items) {
    const p = byId.get(it.productId);
    if (!p)
      return {
        ok: false,
        status: 400,
        error: "One of the products is no longer available.",
      };
    if (p.stock < it.qty)
      return {
        ok: false,
        status: 409,
        error: `Not enough stock for "${p.name}".`,
      };
    lines.push({
      productId: it.productId,
      name: p.name,
      priceCents: p.priceCents,
      qty: it.qty,
    });
  }

  // Reserve stock atomically (the $gte check prevents overselling).
  const reserved: Reserved = [];
  for (const l of lines) {
    const r = await Product.updateOne(
      { _id: l.productId, stock: { $gte: l.qty } },
      { $inc: { stock: -l.qty } },
    );
    if (r.modifiedCount !== 1) {
      await restoreStock(reserved);
      return {
        ok: false,
        status: 409,
        error: `Not enough stock for "${l.name}".`,
      };
    }
    reserved.push({ productId: l.productId, qty: l.qty });
  }

  const subtotalCents = lines.reduce((n, l) => n + l.priceCents * l.qty, 0);
  const shippingCents = settings.shippingCents;
  const totalCents = subtotalCents + shippingCents;

  let order: OrderDoc | undefined;
  try {
    for (let attempt = 0; attempt < 3 && !order; attempt++) {
      try {
        order = await Order.create({
          orderNumber: newOrderNumber(),
          items: lines,
          subtotalCents,
          shippingCents,
          totalCents,
          currency: settings.currency,
          customer: input.customer,
          address: input.address,
          note: input.note,
          termsAcceptedAt: new Date(),
          expiresAt: new Date(Date.now() + ORDER_HOLD_HOURS * 60 * 60 * 1000),
          ...(idempotencyKey ? { idempotencyKey } : {}),
        });
      } catch (e) {
        const err = e as {
          code?: number;
          keyPattern?: Record<string, unknown>;
        };
        if (err.code !== 11000) throw e;
        if (err.keyPattern?.idempotencyKey) {
          // Two requests with the same key raced: keep the first order and give back this one's stock.
          const existing = idempotencyKey
            ? await Order.findOne({ idempotencyKey })
            : null;
          if (existing) {
            await restoreStock(reserved);
            return { ok: true, order: existing };
          }
          throw e;
        }
        // duplicate order number: loop and try another
      }
    }
    if (!order) throw new Error("Could not create an order number.");
  } catch (e) {
    await restoreStock(reserved);
    throw e;
  }
  return { ok: true, order };
}

const ALLOWED: Record<OrderStatus, OrderStatus[]> = {
  awaiting_payment: ["paid", "cancelled"],
  paid: ["shipped", "cancelled"],
  shipped: [],
  cancelled: [],
};

export async function changeStatus(
  id: string,
  to: OrderStatus,
  txReference: string,
  cancelReason = "Cancelled by admin",
): Promise<ChangeResult> {
  const order = await Order.findById(id);
  if (!order) return { ok: false, status: 404, error: "Order not found" };
  if (!ALLOWED[order.status].includes(to)) {
    return {
      ok: false,
      status: 409,
      error: `An order that is "${order.status}" cannot become "${to}".`,
    };
  }

  const set: Record<string, unknown> = { status: to };
  if (to === "paid") {
    set.paidAt = new Date();
    if (txReference) set.txReference = txReference;
  }
  if (to === "cancelled") set.cancelReason = cancelReason;

  // Only succeeds if nobody changed the status in the meantime.
  const updated = await Order.findOneAndUpdate(
    { _id: id, status: order.status },
    { $set: set },
    { returnDocument: "after" },
  );
  if (!updated)
    return {
      ok: false,
      status: 409,
      error: "The order was changed meanwhile. Refresh and try again.",
    };

  if (to === "cancelled") await restoreStock(updated.items);
  if (to === "paid") void notifyNewOrder(updated); // emails never block or fail the payment
  return { ok: true, order: updated };
}

/**
 * Called when a payment provider reports a result. Safe to call twice (idempotent).
 * A failed payment leaves the order open until it expires, so the customer can try again.
 */
export async function applyPaymentResult(
  paymentRef: string,
  status: "paid" | "failed" | "pending",
  verified?: { amountCents?: number; currency?: string },
): Promise<"updated" | "ignored" | "not_found" | "mismatch"> {
  const order = await Order.findOne({ paymentRef });
  if (!order) return "not_found";
  if (status !== "paid") return "ignored";
  if (
    verified?.amountCents !== undefined &&
    verified.amountCents !== order.totalCents
  ) {
    logger.warn("[payments] amount mismatch in webhook, refusing to mark paid", {
      orderNumber: order.orderNumber,
      expectedCents: order.totalCents,
      receivedCents: verified.amountCents,
    });
    return "mismatch";
  }
  if (
    verified?.currency !== undefined &&
    verified.currency.toUpperCase() !== order.currency.toUpperCase()
  ) {
    logger.warn("[payments] currency mismatch in webhook, refusing to mark paid", {
      orderNumber: order.orderNumber,
      expectedCurrency: order.currency,
      receivedCurrency: verified.currency,
    });
    return "mismatch";
  }
  if (order.status !== "awaiting_payment") {
    if (order.status === "cancelled") {
      logger.warn(
        "[payments] payment received for a cancelled order: refund needed",
        { orderNumber: order.orderNumber, paymentRef },
      );
    }
    return "ignored";
  }
  const result = await changeStatus(order.id as string, "paid", paymentRef);
  return result.ok ? "updated" : "ignored";
}

/** Cancels unpaid orders whose time ran out and returns their stock. */
export async function expireStale(): Promise<number> {
  const stale = await Order.find({
    status: "awaiting_payment",
    expiresAt: { $lt: new Date() },
  }).limit(50);
  let count = 0;
  for (const o of stale) {
    const updated = await Order.findOneAndUpdate(
      { _id: o._id, status: "awaiting_payment" },
      { $set: { status: "cancelled", cancelReason: "Payment time expired" } },
      { returnDocument: "after" },
    );
    if (updated) {
      await restoreStock(updated.items);
      count++;
    }
  }
  return count;
}
