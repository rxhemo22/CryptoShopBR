import { format, formatDistanceToNow, parseISO } from "date-fns";
import type { OrderStatus, PaymentStatus } from "@/types/models";

// ─── Price ────────────────────────────────────────────────────────────────────

/** Cents to currency string. formatPrice(1999) → '$19.99' */
export function formatPrice(
  cents: number,
  currency = "USD",
  locale = "en-US",
): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

/** formatPriceRange(1000, 5000) → '$10.00 – $50.00' */
export function formatPriceRange(
  minCents: number,
  maxCents: number,
  currency = "USD",
): string {
  if (minCents === maxCents) return formatPrice(minCents, currency);
  return `${formatPrice(minCents, currency)} – ${formatPrice(maxCents, currency)}`;
}

/** Percentage discount between compare-at and current price, rounded. */
export function discountPercent(
  compareAtCents: number,
  priceCents: number,
): number {
  if (compareAtCents <= 0 || priceCents >= compareAtCents) return 0;
  return Math.round(((compareAtCents - priceCents) / compareAtCents) * 100);
}

// ─── Dates ────────────────────────────────────────────────────────────────────

/** formatDate('2024-01-15T10:30:00Z') → 'Jan 15, 2024' */
export function formatDate(
  dateString: string,
  pattern = "MMM d, yyyy",
): string {
  try {
    return format(parseISO(dateString), pattern);
  } catch {
    return dateString;
  }
}

/** '2 hours ago', '3 days ago' */
export function formatRelativeDate(dateString: string): string {
  try {
    return formatDistanceToNow(parseISO(dateString), { addSuffix: true });
  } catch {
    return dateString;
  }
}

/** 'Jan 15, 2024 at 10:30 AM' */
export function formatDateTime(dateString: string): string {
  return formatDate(dateString, "MMM d, yyyy 'at' h:mm a");
}

// ─── Order status ─────────────────────────────────────────────────────────────

const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Pending",
  payment_pending: "Awaiting payment",
  paid: "Paid",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

const ORDER_STATUS_TONES: Record<OrderStatus, string> = {
  pending: "neutral",
  payment_pending: "warning",
  paid: "info",
  processing: "info",
  shipped: "info",
  delivered: "success",
  cancelled: "danger",
  refunded: "warning",
};

export function formatOrderStatus(status: OrderStatus): string {
  return ORDER_STATUS_LABELS[status] ?? status;
}

/** Returns a BaseBadge tone: neutral | info | success | warning | danger */
export function getOrderStatusTone(status: OrderStatus): string {
  return ORDER_STATUS_TONES[status] ?? "neutral";
}

// ─── Payment status ───────────────────────────────────────────────────────────

const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  created: "Created",
  pending: "Waiting for payment",
  paid: "Paid",
  failed: "Failed",
  expired: "Expired",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

const PAYMENT_STATUS_TONES: Record<PaymentStatus, string> = {
  created: "neutral",
  pending: "warning",
  paid: "success",
  failed: "danger",
  expired: "danger",
  cancelled: "danger",
  refunded: "warning",
};

export function formatPaymentStatus(status: PaymentStatus): string {
  return PAYMENT_STATUS_LABELS[status] ?? status;
}

export function getPaymentStatusTone(status: PaymentStatus): string {
  return PAYMENT_STATUS_TONES[status] ?? "neutral";
}

// ─── Text ─────────────────────────────────────────────────────────────────────

export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength).trimEnd() + "…";
}

export function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
