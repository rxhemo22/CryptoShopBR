/** Swappable payment-provider interface. */

export interface ChargeResult {
  chargeId: string;
  checkoutUrl: string;
  meta?: Record<string, unknown>;
}

export interface WebhookVerifyResult {
  chargeId: string;
  status: "paid" | "failed" | "pending";
  /** Optional provider-reported amount in minor units; verified against the order when present. */
  amountCents?: number;
  /** Optional provider-reported 3-letter currency code; verified against the order when present. */
  currency?: string;
}

export interface PaymentProvider {
  createCharge(params: {
    orderNumber: string;
    totalCents: number;
    currency: string;
    customerEmail: string;
    description: string;
  }): Promise<ChargeResult>;

  verifyWebhook(rawBody: Buffer, signature: string): WebhookVerifyResult;
}
