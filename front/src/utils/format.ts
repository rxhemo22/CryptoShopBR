import { format, formatDistanceToNow, parseISO } from 'date-fns'
import type { OrderStatus, PaymentStatus } from '@/types/models'

// ─── Price Formatting ─────────────────────────────────────────────────────────

/**
 * Format cents as a currency string.
 * e.g. formatPrice(1999) → '$19.99'
 */
export function formatPrice(cents: number, currency = 'USD', locale = 'en-US'): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(cents / 100)
}

/**
 * Format a price range.
 * e.g. formatPriceRange(1000, 5000) → '$10.00 – $50.00'
 */
export function formatPriceRange(minCents: number, maxCents: number, currency = 'USD'): string {
  if (minCents === maxCents) return formatPrice(minCents, currency)
  return `${formatPrice(minCents, currency)} – ${formatPrice(maxCents, currency)}`
}

// ─── Date Formatting ──────────────────────────────────────────────────────────

/**
 * Format an ISO date string.
 * e.g. formatDate('2024-01-15T10:30:00Z') → 'Jan 15, 2024'
 */
export function formatDate(dateString: string, pattern = 'MMM d, yyyy'): string {
  try {
    return format(parseISO(dateString), pattern)
  } catch {
    return dateString
  }
}

/**
 * Format a date as relative time.
 * e.g. '2 hours ago', '3 days ago'
 */
export function formatRelativeDate(dateString: string): string {
  try {
    return formatDistanceToNow(parseISO(dateString), { addSuffix: true })
  } catch {
    return dateString
  }
}

/**
 * Format a date with time.
 * e.g. 'Jan 15, 2024 at 10:30 AM'
 */
export function formatDateTime(dateString: string): string {
  return formatDate(dateString, "MMM d, yyyy 'at' h:mm a")
}

// ─── Order Status Formatting ──────────────────────────────────────────────────

const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'Pending',
  payment_pending: 'Awaiting Payment',
  paid: 'Paid',
  processing: 'Processing',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  refunded: 'Refunded',
}

const ORDER_STATUS_COLORS: Record<OrderStatus, string> = {
  pending: 'gray',
  payment_pending: 'yellow',
  paid: 'blue',
  processing: 'indigo',
  shipped: 'purple',
  delivered: 'green',
  cancelled: 'red',
  refunded: 'orange',
}

export function formatOrderStatus(status: OrderStatus): string {
  return ORDER_STATUS_LABELS[status] ?? status
}

export function getOrderStatusColor(status: OrderStatus): string {
  return ORDER_STATUS_COLORS[status] ?? 'gray'
}

// ─── Payment Status Formatting ────────────────────────────────────────────────

const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  new: 'Created',
  pending: 'Pending',
  confirmed: 'Confirmed',
  failed: 'Failed',
  expired: 'Expired',
  cancelled: 'Cancelled',
  resolved: 'Resolved',
}

const PAYMENT_STATUS_COLORS: Record<PaymentStatus, string> = {
  new: 'gray',
  pending: 'yellow',
  confirmed: 'green',
  failed: 'red',
  expired: 'red',
  cancelled: 'red',
  resolved: 'green',
}

export function formatPaymentStatus(status: PaymentStatus): string {
  return PAYMENT_STATUS_LABELS[status] ?? status
}

export function getPaymentStatusColor(status: PaymentStatus): string {
  return PAYMENT_STATUS_COLORS[status] ?? 'gray'
}

// ─── Text Utilities ───────────────────────────────────────────────────────────

/**
 * Truncate a string to a max length with ellipsis.
 */
export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text
  return text.slice(0, maxLength).trimEnd() + '…'
}

/**
 * Capitalize the first letter of a string.
 */
export function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}
