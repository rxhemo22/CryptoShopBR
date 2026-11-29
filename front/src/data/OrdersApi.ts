import { api } from '@/api/client'
import type { AdminOrder, NewOrder, Order, OrderStatus } from '@/types/models'

const KEY = 'last-order'

/** The idempotency key makes a double click or a retry return the same order instead of creating a second one. */
export function placeOrder(payload: NewOrder, idempotencyKey: string): Promise<Order> {
  return api<Order>('POST', '/orders', payload, { 'Idempotency-Key': idempotencyKey })
}

export function lookupOrder(orderNumber: string, email: string): Promise<Order> {
  return api<Order>('POST', '/orders/lookup', { orderNumber, email })
}

export function cancelOrder(orderNumber: string, email: string): Promise<Order> {
  return api<Order>('POST', '/orders/cancel', { orderNumber, email })
}

export function adminListOrders(): Promise<AdminOrder[]> {
  return api<AdminOrder[]>('GET', '/admin/orders')
}

export function adminSetStatus(
  id: string,
  status: Exclude<OrderStatus, 'awaiting_payment'>,
  txReference: string,
): Promise<AdminOrder> {
  return api<AdminOrder>('PATCH', `/admin/orders/${id}/status`, { status, txReference })
}

/** Lets the customer reopen their order page in the same tab without typing the email again. */
export function rememberOrder(orderNumber: string, email: string): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ orderNumber, email }))
  } catch {
    /* ignore */
  }
}

export function recallOrder(): { orderNumber: string; email: string } | null {
  try {
    const raw = sessionStorage.getItem(KEY)
    if (!raw) return null
    const v = JSON.parse(raw)
    return typeof v?.orderNumber === 'string' && typeof v?.email === 'string' ? v : null
  } catch {
    return null
  }
}