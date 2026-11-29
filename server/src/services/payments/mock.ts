import crypto from "crypto";
import { env } from "../../config/env.js";
import type { PaymentProvider } from "./PaymentProvider.js";

/** Test-only provider. The charge id is saved on the order (paymentRef), so nothing is lost on a restart. */
export const mockProvider: PaymentProvider = {
  async createCharge({ orderNumber }) {
    const chargeId = `mock_${crypto.randomBytes(8).toString("hex")}`;
    return {
      chargeId,
      checkoutUrl: `${env.BACKEND_URL}/api/payments/mock-pay/${chargeId}`,
      meta: { orderNumber },
    };
  },

  verifyWebhook(rawBody) {
    const body = JSON.parse(rawBody.toString()) as {
      chargeId?: string;
      outcome?: string;
    };
    if (!body.chargeId || !/^mock_[a-f0-9]{16}$/.test(body.chargeId))
      throw new Error("Bad chargeId");
    return {
      chargeId: body.chargeId,
      status: body.outcome === "paid" ? "paid" : "failed",
    };
  },
};
