import { Router } from "express";
import { lookupLimiter, orderLimiter } from "../middleware/rateLimiter.js";
import { Order, toOrderDto } from "../models/Order.js";
import { createOrder, type NewOrderInput } from "../services/orders.js";
import { created, error, success } from "../utils/response.js";
import { isObjectId } from "../utils/text.js";

const router = Router();

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function str(v: unknown, max: number): string | null {
  if (typeof v !== "string") return null;
  const s = v.trim();
  return s.length >= 1 && s.length <= max ? s : null;
}

type Parsed = { ok: true; value: NewOrderInput } | { ok: false; error: string };
const bad = (message: string): Parsed => ({ ok: false, error: message });

/** Whitelists and checks every field. */
function parseOrder(input: unknown): Parsed {
  const b = (input ?? {}) as Record<string, unknown>;

  if (!Array.isArray(b.items) || b.items.length < 1 || b.items.length > 20)
    return bad("Your cart is empty.");
  const merged = new Map<string, number>();
  for (const raw of b.items) {
    const r = (raw ?? {}) as Record<string, unknown>;
    const id = typeof r.productId === "string" ? r.productId : "";
    const qty = r.qty;
    if (
      !isObjectId(id) ||
      typeof qty !== "number" ||
      !Number.isInteger(qty) ||
      qty < 1 ||
      qty > 99
    ) {
      return bad("Invalid cart item.");
    }
    merged.set(id, Math.min(99, (merged.get(id) ?? 0) + qty));
  }

  const c = (b.customer ?? {}) as Record<string, unknown>;
  const a = (b.address ?? {}) as Record<string, unknown>;

  const name = str(c.name, 80);
  const email = str(c.email, 120)?.toLowerCase() ?? null;
  const phone = str(c.phone, 30);
  const line1 = str(a.line1, 120);
  const city = str(a.city, 60);
  const postalCode = str(a.postalCode, 20);
  const country = str(a.country, 60);

  if (!name) return bad("Please enter your name.");
  if (!email || !EMAIL.test(email)) return bad("Please enter a valid email.");
  if (!phone) return bad("Please enter your phone number.");
  if (!line1) return bad("Please enter your street address.");
  if (!city) return bad("Please enter your city.");
  if (!postalCode) return bad("Please enter your postal code.");
  if (!country) return bad("Please enter your country.");

  const note = typeof b.note === "string" ? b.note.trim() : "";
  if (note.length > 500)
    return bad("The note is too long (max 500 characters).");

  return {
    ok: true,
    value: {
      items: [...merged].map(([productId, qty]) => ({ productId, qty })),
      customer: { name, email, phone },
      address: { line1, city, postalCode, country },
      note,
    },
  };
}

// POST /api/orders  (public, guest checkout)
router.post("/", orderLimiter, async (req, res) => {
  const parsed = parseOrder(req.body);
  if (!parsed.ok) {
    error(res, parsed.error, 400);
    return;
  }
  const result = await createOrder(parsed.value);
  if (!result.ok) {
    error(res, result.error, result.status);
    return;
  }
  created(res, toOrderDto(result.order));
});

// POST /api/orders/lookup  { orderNumber, email }  (POST keeps the email out of URLs)
router.post("/lookup", lookupLimiter, async (req, res) => {
  const number =
    typeof req.body?.orderNumber === "string"
      ? req.body.orderNumber.trim().toUpperCase()
      : "";
  const email =
    typeof req.body?.email === "string"
      ? req.body.email.trim().toLowerCase()
      : "";
  const order =
    number && email
      ? await Order.findOne({ orderNumber: number, "customer.email": email })
      : null;
  if (!order) {
    error(res, "No order found with that number and email.", 404);
    return;
  }
  success(res, toOrderDto(order));
});

export default router;
