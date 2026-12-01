import express, { Router } from "express";
import { env } from "../config/env.js";
import { lookupLimiter } from "../middleware/rateLimiter.js";
import { validateBody } from "../middleware/validate.js";
import { Order } from "../models/Order.js";
import { escapeHtml } from "../services/email/templates.js";
import { applyPaymentResult } from "../services/orders.js";
import { getProvider, mockEnabled } from "../services/payments/index.js";
import { error, success } from "../utils/response.js";
import { paymentCreateSchema } from "../validators/order.js";

const router = Router();

/** POST /api/payments/create  { orderNumber, email }  -> { chargeId, checkoutUrl } */
router.post(
  "/create",
  lookupLimiter,
  validateBody(paymentCreateSchema),
  async (req, res) => {
    const { orderNumber, email } = req.body as {
      orderNumber: string;
      email: string;
    };
    const order = await Order.findOne({
      orderNumber,
      "customer.email": email,
    });
    if (!order) {
      error(res, "Order not found.", 404);
      return;
    }
    if (order.status !== "awaiting_payment") {
      error(res, "Order is not awaiting payment.", 409);
      return;
    }
    // Idempotency: if a charge already exists for this order, return it instead of creating a duplicate.
    if (order.paymentRef && /^mock_[a-f0-9]{16}$/.test(order.paymentRef)) {
      success(res, {
        chargeId: order.paymentRef,
        checkoutUrl: `${env.BACKEND_URL}/api/payments/mock-pay/${order.paymentRef}`,
      });
      return;
    }
    const result = await getProvider().createCharge({
      orderNumber: order.orderNumber,
      totalCents: order.totalCents,
      currency: order.currency,
      customerEmail: order.customer.email,
      description: `Order ${order.orderNumber}`,
    });
    order.paymentRef = result.chargeId;
    await order.save();
    success(res, {
      chargeId: result.chargeId,
      checkoutUrl: result.checkoutUrl,
    });
  },
);

// ---- Test-only pages. They do not exist in production unless ALLOW_MOCK_PAYMENTS=true. ----
if (mockEnabled()) {
  const page = (body: string) =>
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Test payment</title>
<style>body{font-family:system-ui,sans-serif;max-width:480px;margin:60px auto;padding:0 20px;text-align:center}
button{padding:12px 28px;border:0;border-radius:8px;cursor:pointer;font-size:1rem;margin:8px}
.pay{background:#1a7f4b;color:#fff}.fail{background:#b3262b;color:#fff}</style></head><body>${body}</body></html>`;

  router.get("/mock-pay/:chargeId", async (req, res) => {
    const chargeId = String(req.params.chargeId);
    const order = /^mock_[a-f0-9]{16}$/.test(chargeId)
      ? await Order.findOne({ paymentRef: chargeId })
      : null;
    if (!order) {
      res.status(404).send(page("<h1>Charge not found</h1>"));
      return;
    }
    res.send(
      page(`<h1>Test payment</h1>
<p>Order <strong>${escapeHtml(order.orderNumber)}</strong></p>
<p>Amount <strong>${(order.totalCents / 100).toFixed(2)} ${escapeHtml(order.currency)}</strong></p>
<p>This is a simulated payment page. Choose an outcome:</p>
<form method="POST" action="/api/payments/mock-webhook">
  <input type="hidden" name="chargeId" value="${escapeHtml(chargeId)}">
  <button class="pay" name="outcome" value="paid">Pay (success)</button>
  <button class="fail" name="outcome" value="failed">Fail (decline)</button>
</form>`),
    );
  });

  router.post(
    "/mock-webhook",
    express.urlencoded({ extended: false }),
    async (req, res) => {
      const chargeId =
        typeof req.body?.chargeId === "string" ? req.body.chargeId : "";
      const outcome = req.body?.outcome === "paid" ? "paid" : "failed";
      if (!/^mock_[a-f0-9]{16}$/.test(chargeId)) {
        res.status(400).send(page("<h1>Bad request</h1>"));
        return;
      }
      const result = await applyPaymentResult(chargeId, outcome);
      const title =
        outcome === "paid" ? "Payment successful" : "Payment declined";
      res.send(
        page(
          `<h1>${title}</h1><p>Result: ${escapeHtml(result)}</p><a href="/">Return to store</a>`,
        ),
      );
    },
  );
}

export default router;
