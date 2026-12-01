import express, { Router } from "express";
import { logger } from "../config/logger.js";
import { applyPaymentResult } from "../services/orders.js";
import { getProvider } from "../services/payments/index.js";
import { error, success } from "../utils/response.js";

const router = Router();

/**
 * POST /api/webhooks/payment
 * Mounted BEFORE express.json() in app.ts, so the body is still the raw bytes a provider signs.
 * Never trust a browser redirect as proof of payment: only this verified webhook marks an order paid.
 */
router.post(
  "/payment",
  express.raw({ type: "*/*", limit: "100kb" }),
  async (req, res) => {
    const header = req.headers["x-webhook-signature"];
    const signature = typeof header === "string" ? header : "";
    try {
      const event = getProvider().verifyWebhook(req.body as Buffer, signature);
      const outcome = await applyPaymentResult(event.chargeId, event.status, {
        amountCents: event.amountCents,
        currency: event.currency,
      });
      if (outcome === "mismatch") {
        error(res, "Payment amount or currency mismatch", 400);
        return;
      }
      success(res, { received: true, outcome }); // always 2xx for a valid event, so providers do not retry
    } catch (e) {
      logger.warn("[webhook] rejected", {
        message: e instanceof Error ? e.message : String(e),
      });
      error(res, "Invalid webhook", 400);
    }
  },
);

export default router;
