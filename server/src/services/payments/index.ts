import type { PaymentProvider } from "./PaymentProvider.js";
import { mockProvider } from "./mock.js";

export function mockEnabled(): boolean {
  return (
    process.env.NODE_ENV !== "production" ||
    process.env.ALLOW_MOCK_PAYMENTS === "true"
  );
}

export function getProvider(): PaymentProvider {
  const name = process.env.PAYMENT_PROVIDER ?? "mock";
  if (name === "mock") {
    if (!mockEnabled())
      throw new Error("The mock payment provider is disabled in production.");
    return mockProvider;
  }
  throw new Error(`Unknown PAYMENT_PROVIDER: "${name}". Valid options: mock`);
}

export type {
  PaymentProvider,
  ChargeResult,
  WebhookVerifyResult,
} from "./PaymentProvider.js";
