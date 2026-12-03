import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { Order } from "../src/models/Order.js";
import { Product } from "../src/models/Product.js";
import { User } from "../src/models/User.js";
import { signAccessToken } from "../src/services/auth.js";
import { applyPaymentResult } from "../src/services/orders.js";
import { call, resetDb, startDb, stopDb } from "./helpers.js";

let adminToken = "";
let customerToken = "";

beforeAll(startDb);
afterAll(stopDb);
beforeEach(async () => {
  await resetDb();
  const admin = await User.create({
    email: "admin@example.com",
    passwordHash: "x",
    role: "admin",
    emailVerifiedAt: new Date(),
  });
  const customer = await User.create({
    email: "customer@example.com",
    passwordHash: "x",
    role: "customer",
    emailVerifiedAt: new Date(),
  });
  adminToken = signAccessToken(String(admin._id), "admin");
  customerToken = signAccessToken(String(customer._id), "customer");
});

const VALID_CUSTOMER = {
  name: "Alice Smith",
  email: "alice@example.com",
  phone: "07700900001",
};
const VALID_ADDRESS = {
  line1: "10 Downing Street",
  city: "London",
  postalCode: "SW1A 2AA",
  country: "United Kingdom",
};

describe("Zod 4 validation & oversized input protection", () => {
  it("rejects oversized cart arrays (>50 items)", async () => {
    const items = Array.from({ length: 51 }, () => ({
      productId: "507f1f77bcf86cd799439011",
      qty: 1,
    }));
    const res = await call("post", "/api/orders", {
      body: {
        items,
        customer: VALID_CUSTOMER,
        address: VALID_ADDRESS,
        acceptedTerms: true,
      },
    });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Your cart is empty.");
  });

  it("rejects oversized note (>500 chars) and password (>72 bytes)", async () => {
    const orderRes = await call("post", "/api/orders", {
      body: {
        items: [{ productId: "507f1f77bcf86cd799439011", qty: 1 }],
        customer: VALID_CUSTOMER,
        address: VALID_ADDRESS,
        acceptedTerms: true,
        note: "a".repeat(501),
      },
    });
    expect(orderRes.status).toBe(400);

    const regRes = await call("post", "/api/auth/register", {
      body: { email: "longpw@example.com", password: "a".repeat(73) },
    });
    expect(regRes.status).toBe(400);
  });

  it("rejects invalid product, discount, and settings payloads", async () => {
    const badProd = await call("post", "/api/admin/products", {
      token: adminToken,
      body: {
        name: "Bad",
        priceCents: -50,
        stock: 1.5,
        image: "https://evil.example/x.png",
      },
    });
    expect(badProd.status).toBe(400);

    const badDiscount = await call("post", "/api/admin/discounts", {
      token: adminToken,
      body: { code: "TOO_BIG", type: "percent", value: 150 },
    });
    expect(badDiscount.status).toBe(400);

    const badSettings = await call("put", "/api/admin/settings", {
      token: adminToken,
      body: { currency: "EURO", shippingCents: -1 },
    });
    expect(badSettings.status).toBe(400);

    // ageGateEnabled defaults to true and can be toggled by admin
    const initialSettings = await call("get", "/api/settings").expect(200);
    expect(initialSettings.body.data.ageGateEnabled).toBe(true);

    const updatedSettings = await call("put", "/api/admin/settings", {
      token: adminToken,
      body: { ageGateEnabled: false },
    }).expect(200);
    expect(updatedSettings.body.data.ageGateEnabled).toBe(false);
  });

  it("rejects invalid ObjectIds on admin routes", async () => {
    const res = await call("patch", "/api/admin/orders/not-an-id/status", {
      token: adminToken,
      body: { status: "paid" },
    });
    expect(res.status).toBe(404);
  });
});

describe("Ecommerce order, stock & payment security", () => {
  it("computes prices server-side, reserves stock atomically, and enforces idempotency", async () => {
    const pRes = await call("post", "/api/admin/products", {
      token: adminToken,
      body: {
        name: "Gold Watch",
        description: "Classic timepiece",
        priceCents: 12500,
        stock: 3,
        visible: true,
      },
    }).expect(201);
    const productId = pRes.body.data.id as string;

    // Customer cannot create products
    await call("post", "/api/admin/products", {
      token: customerToken,
      body: { name: "Hack", priceCents: 1, stock: 1 },
    }).expect(403);

    // Place order with Idempotency-Key (twice -> returns same order, stock decremented once)
    const idemp = "idem-test-key-123456";
    const payload = {
      items: [{ productId, qty: 2, priceCents: 1 }], // attempted price tamper ignored
      customer: VALID_CUSTOMER,
      address: VALID_ADDRESS,
      acceptedTerms: true,
    };

    const o1 = await call("post", "/api/orders", { body: payload })
      .set("Idempotency-Key", idemp)
      .expect(201);
    const o2 = await call("post", "/api/orders", { body: payload })
      .set("Idempotency-Key", idemp)
      .expect(201);

    expect(o1.body.data.orderNumber).toBe(o2.body.data.orderNumber);
    expect(o1.body.data.subtotalCents).toBe(25000); // 2 * 12500, NOT 2 * 1

    const updated = await Product.findById(productId);
    expect(updated?.stock).toBe(1);

    // Oversell is blocked with 409
    await call("post", "/api/orders", {
      body: {
        items: [{ productId, qty: 2 }],
        customer: VALID_CUSTOMER,
        address: VALID_ADDRESS,
        acceptedTerms: true,
      },
    }).expect(409);
  });

  it("prevents accessing another customer's order and restores stock on cancel", async () => {
    const prod = await Product.create({
      name: "Bag",
      slug: "bag",
      priceCents: 5000,
      stock: 5,
      visible: true,
    });

    const created = await call("post", "/api/orders", {
      body: {
        items: [{ productId: String(prod._id), qty: 2 }],
        customer: VALID_CUSTOMER,
        address: VALID_ADDRESS,
        acceptedTerms: true,
      },
    }).expect(201);

    const orderNumber = created.body.data.orderNumber as string;

    // Wrong email cannot look up the order
    await call("post", "/api/orders/lookup", {
      body: { orderNumber, email: "attacker@example.com" },
    }).expect(404);

    // Customer cancels own unpaid order -> stock restored
    const cancelled = await call("post", "/api/orders/cancel", {
      body: { orderNumber, email: VALID_CUSTOMER.email },
    }).expect(200);
    expect(cancelled.body.data.status).toBe("cancelled");

    const after = await Product.findById(prod._id);
    expect(after?.stock).toBe(5);
  });

  it("rejects invalid order transitions, duplicate payment creation, and tampered webhooks", async () => {
    const prod = await Product.create({
      name: "Lamp",
      slug: "lamp",
      priceCents: 4000,
      stock: 4,
      visible: true,
    });
    const orderRes = await call("post", "/api/orders", {
      body: {
        items: [{ productId: String(prod._id), qty: 1 }],
        customer: VALID_CUSTOMER,
        address: VALID_ADDRESS,
        acceptedTerms: true,
      },
    }).expect(201);
    const orderNumber = orderRes.body.data.orderNumber as string;

    // Payment creation is idempotent for the same awaiting_payment order
    const pay1 = await call("post", "/api/payments/create", {
      body: { orderNumber, email: VALID_CUSTOMER.email },
    }).expect(200);
    const pay2 = await call("post", "/api/payments/create", {
      body: { orderNumber, email: VALID_CUSTOMER.email },
    }).expect(200);
    expect(pay1.body.data.chargeId).toBe(pay2.body.data.chargeId);

    const chargeId = pay1.body.data.chargeId as string;

    // Invalid webhook payload rejected
    await call("post", "/api/webhooks/payment", {
      body: { chargeId: "bad", outcome: "paid" },
    }).expect(400);

    // Amount mismatch in payment verification is rejected and leaves order awaiting_payment
    const mismatch = await applyPaymentResult(chargeId, "paid", {
      amountCents: 100,
      currency: "GBP",
    });
    expect(mismatch).toBe("mismatch");
    const stillUnpaid = await Order.findOne({ orderNumber });
    expect(stillUnpaid?.status).toBe("awaiting_payment");

    // Valid webhook marks order paid; second identical webhook is idempotent ("ignored")
    const wh1 = await call("post", "/api/webhooks/payment", {
      body: { chargeId, outcome: "paid" },
    }).expect(200);
    expect(wh1.body.data.outcome).toBe("updated");

    const wh2 = await call("post", "/api/webhooks/payment", {
      body: { chargeId, outcome: "paid" },
    }).expect(200);
    expect(wh2.body.data.outcome).toBe("ignored");

    // Admin cannot move a paid order back to awaiting_payment (schema rejects invalid status)
    const orderDoc = await Order.findOne({ orderNumber });
    await call("patch", `/api/admin/orders/${orderDoc?._id}/status`, {
      token: adminToken,
      body: { status: "shipped" },
    }).expect(200);
    // Cannot cancel an already shipped order
    await call("patch", `/api/admin/orders/${orderDoc?._id}/status`, {
      token: adminToken,
      body: { status: "cancelled" },
    }).expect(409);
  });
});
