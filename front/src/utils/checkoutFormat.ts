import { format, parseISO } from "date-fns";
import type { OrderStatus, PaymentStatus } from "@/types/payments";

export const DEFAULT_CURRENCY: string = import.meta.env.VITE_CURRENCY ?? "EUR";

/** Format an integer amount in minor units, e.g. formatMoney(1999, "USD") gives "$19.99". */
export function formatMoney(
  minor: number,
  currency: string = DEFAULT_CURRENCY,
  locale = "en",
): string {
  const nf = new Intl.NumberFormat(locale, { style: "currency", currency });
  const digits = nf.resolvedOptions().maximumFractionDigits ?? 2;
  return nf.format(minor / 10 ** digits);
}

export function formatDate(iso: string, pattern = "d MMM yyyy"): string {
  try {
    return format(parseISO(iso), pattern);
  } catch {
    return iso;
  }
}

export type Tone = "neutral" | "info" | "success" | "warning" | "danger";

const ORDER_LABELS: Record<OrderStatus, string> = {
  pending: "Pending",
  awaiting_payment: "Awaiting payment",
  processing: "Processing payment",
  paid: "Paid",
  preparing: "Preparing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

const ORDER_TONES: Record<OrderStatus, Tone> = {
  pending: "neutral",
  awaiting_payment: "warning",
  processing: "info",
  paid: "success",
  preparing: "info",
  shipped: "info",
  delivered: "success",
  cancelled: "danger",
  refunded: "neutral",
};

const PAYMENT_LABELS: Record<PaymentStatus, string> = {
  pending: "Pending",
  awaiting_payment: "Awaiting payment",
  processing: "Processing",
  confirming: "Waiting for confirmations",
  paid: "Paid",
  underpaid: "Underpaid",
  overpaid: "Overpaid",
  expired: "Expired",
  failed: "Failed",
  cancelled: "Cancelled",
  refunded: "Refunded",
  partially_refunded: "Partially refunded",
};

const PAYMENT_TONES: Record<PaymentStatus, Tone> = {
  pending: "neutral",
  awaiting_payment: "warning",
  processing: "info",
  confirming: "info",
  paid: "success",
  underpaid: "danger",
  overpaid: "warning",
  expired: "danger",
  failed: "danger",
  cancelled: "danger",
  refunded: "neutral",
  partially_refunded: "neutral",
};

export const orderStatusLabel = (s: OrderStatus): string =>
  ORDER_LABELS[s] ?? s;
export const orderStatusTone = (s: OrderStatus): Tone =>
  ORDER_TONES[s] ?? "neutral";
export const paymentStatusLabel = (s: PaymentStatus): string =>
  PAYMENT_LABELS[s] ?? s;
export const paymentStatusTone = (s: PaymentStatus): Tone =>
  PAYMENT_TONES[s] ?? "neutral";
