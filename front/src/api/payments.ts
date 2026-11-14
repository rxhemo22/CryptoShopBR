import { request } from "./checkout";
import type { OrderStatus, PaymentStatus } from "@/types/models";

// ---- Types (provider-neutral; the server fills these from the chosen provider) ----
export interface PaymentOption {
  id: string;
  label: string;
  asset: string;
  network: string;
}

export interface PaymentInstructionsData {
  address: string;
  amount: string; // decimal string exactly as the server computed it. Never recalculated in the browser.
  asset: string;
  network: string;
  memo?: string;
}

export interface PaymentDetails {
  hostedUrl?: string;
  instructions?: PaymentInstructionsData;
  expiresAt?: string;
  transactionRef?: string;
  confirmations?: number;
  requiredConfirmations?: number;
  amountReceived?: string;
  asset?: string;
  network?: string;
}

export interface OrderPaymentView {
  orderNumber: string;
  orderStatus: OrderStatus;
  paymentStatus?: PaymentStatus;
  createdAt: string;
  currency: string;
  subtotalMinor: number;
  shippingMinor: number;
  taxMinor: number;
  totalMinor: number;
  items: Array<{
    name: string;
    size: string;
    color: string;
    quantity: number;
    unitPriceMinor: number;
  }>;
  payment?: PaymentDetails;
}

// ---- Guest access token (kept per tab; never in the URL) ----
const tokenKey = (orderNumber: string): string => `orderToken:${orderNumber}`;

export function saveOrderToken(orderNumber: string, token?: string): void {
  if (!token) return;
  try {
    sessionStorage.setItem(tokenKey(orderNumber), token);
  } catch {
    /* storage unavailable */
  }
}

function getOrderToken(orderNumber: string): string | null {
  try {
    return sessionStorage.getItem(tokenKey(orderNumber));
  } catch {
    return null;
  }
}

function authHeaders(orderNumber: string): Record<string, string> {
  const token = getOrderToken(orderNumber);
  return token ? { "X-Order-Token": token } : {};
}

// ---- Calls ----
export const getPaymentOptions = () =>
  request<PaymentOption[]>("GET", "/api/payments/options");

export const getOrderPayment = (orderNumber: string) =>
  request<OrderPaymentView>(
    "GET",
    `/api/orders/${encodeURIComponent(orderNumber)}/payment`,
    undefined,
    authHeaders(orderNumber),
  );

export const createPayment = (
  orderNumber: string,
  optionId: string,
  idempotencyKey: string,
) =>
  request<OrderPaymentView>(
    "POST",
    `/api/orders/${encodeURIComponent(orderNumber)}/payment`,
    { optionId },
    { ...authHeaders(orderNumber), "Idempotency-Key": idempotencyKey },
  );

/** Only follow https links, and only to allowed hosts when VITE_PAYMENT_REDIRECT_HOSTS is set. */
export function isSafeRedirect(raw: string): boolean {
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:") return false;
    const allowed = (import.meta.env.VITE_PAYMENT_REDIRECT_HOSTS ?? "")
      .split(",")
      .map((h) => h.trim().toLowerCase())
      .filter(Boolean);
    return allowed.length === 0 || allowed.includes(url.hostname.toLowerCase());
  } catch {
    return false;
  }
}
