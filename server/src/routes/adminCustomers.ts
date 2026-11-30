import { Router } from "express";
import { Order, toAdminOrderDto } from "../models/Order.js";
import { Subscriber } from "../models/Subscriber.js";
import { User } from "../models/User.js";
import { eraseCustomerData } from "../services/accounts.js";
import { error, success } from "../utils/response.js";
import { emailSchema } from "../validators/common.js";

const router = Router(); // mounted behind the admin guard in app.ts

function emailFrom(q: unknown): string | null {
  const r = emailSchema().safeParse(q);
  return r.success ? r.data : null;
}

// GET /api/admin/customers  -- unique customers derived from orders (users and paging come in Stage 5)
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

// GET /api/admin/customers/export?email=...  -- everything we hold about one person
router.get("/export", async (req, res) => {
  const email = emailFrom(req.query.email);
  if (!email) {
    error(res, "A valid email is required.", 400);
    return;
  }
  const [orders, subscriber, user] = await Promise.all([
    Order.find({ "customer.email": email }).sort({ createdAt: -1 }),
    Subscriber.findOne({ email }).lean(),
    User.findOne({ email })
      .select("email role emailVerifiedAt marketingOptIn createdAt")
      .lean(),
  ]);
  success(res, {
    email,
    account: user
      ? {
          role: user.role,
          emailVerified: user.emailVerifiedAt !== undefined,
          marketingOptIn: user.marketingOptIn,
          createdAt: user.createdAt,
        }
      : null,
    orders: orders.map(toAdminOrderDto),
    newsletter: subscriber ? { subscribedAt: subscriber.consentAt } : null,
  });
});

// DELETE /api/admin/customers?email=...  -- erasure request (order totals stay for tax records)
router.delete("/", async (req, res) => {
  const email = emailFrom(req.query.email);
  if (!email) {
    error(res, "A valid email is required.", 400);
    return;
  }
  const result = await eraseCustomerData(email);
  if (!result.ok) {
    error(
      res,
      result.reason === "admin"
        ? "That is an admin account and cannot be erased here."
        : "This customer has open orders. Ship or cancel them first, then erase.",
      409,
    );
    return;
  }
  success(res, {
    ordersAnonymised: result.ordersAnonymised,
    unsubscribed: result.unsubscribed,
    accountDeleted: result.accountDeleted,
  });
});

export default router;
