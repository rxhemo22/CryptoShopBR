import { Router } from "express";
import { Order, toAdminOrderDto } from "../models/Order.js";
import { Subscriber } from "../models/Subscriber.js";
import { error, success } from "../utils/response.js";

const router = Router(); // mounted behind requireAdmin in app.ts
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function emailFrom(q: unknown): string | null {
  const email = typeof q === "string" ? q.trim().toLowerCase() : "";
  return EMAIL.test(email) ? email : null;
}

// GET /api/admin/customers  -- unique customers derived from orders
router.get("/", async (_req, res) => {
  const customers = await Order.aggregate([
    {
      $group: {
        _id: "$customer.email",
        name: { $last: "$customer.name" },
        email: { $first: "$customer.email" },
        phone: { $last: "$customer.phone" },
        orderCount: { $sum: 1 },
        totalCents: { $sum: "$totalCents" },
        lastOrder: { $max: "$createdAt" },
      },
    },
    { $sort: { lastOrder: -1 } },
    { $limit: 1000 },
  ]);
  success(
    res,
    customers.map((c) => ({
      email: c.email,
      name: c.name,
      phone: c.phone,
      orderCount: c.orderCount,
      totalCents: c.totalCents,
      lastOrder: c.lastOrder,
    })),
  );
});

// GET /api/admin/customers/export?email=...  -- everything we hold about one person (access / portability request)
router.get("/export", async (req, res) => {
  const email = emailFrom(req.query.email);
  if (!email) {
    error(res, "A valid email is required.", 400);
    return;
  }
  const orders = await Order.find({ "customer.email": email }).sort({
    createdAt: -1,
  });
  const subscriber = await Subscriber.findOne({ email }).lean();
  success(res, {
    email,
    orders: orders.map(toAdminOrderDto),
    newsletter: subscriber ? { subscribedAt: subscriber.consentAt } : null,
  });
});

// DELETE /api/admin/customers?email=...  -- erasure request.
// Personal details are removed; the order totals stay, because tax records must be kept.
router.delete("/", async (req, res) => {
  const email = emailFrom(req.query.email);
  if (!email) {
    error(res, "A valid email is required.", 400);
    return;
  }
  const open = await Order.countDocuments({
    "customer.email": email,
    status: { $in: ["awaiting_payment", "paid"] },
  });
  if (open > 0) {
    error(
      res,
      "This customer has open orders. Ship or cancel them first, then erase.",
      409,
    );
    return;
  }
  const orders = await Order.updateMany(
    { "customer.email": email },
    {
      $set: {
        "customer.name": "Deleted customer",
        "customer.email": "deleted@invalid.example",
        "customer.phone": "",
        "address.line1": "",
        "address.city": "",
        "address.postalCode": "",
        "address.country": "",
        note: "",
      },
    },
  );
  const subscribers = await Subscriber.deleteMany({ email });
  success(res, {
    ordersAnonymised: orders.modifiedCount,
    unsubscribed: subscribers.deletedCount,
  });
});

export default router;
