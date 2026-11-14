// Provider-neutral statuses used by the checkout, payment and order pages.
export type OrderStatus =
  | "pending"
  | "awaiting_payment"
  | "processing"
  | "paid"
  | "preparing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "refunded";

export type PaymentStatus =
  | "pending"
  | "awaiting_payment"
  | "processing"
  | "confirming"
  | "paid"
  | "underpaid"
  | "overpaid"
  | "expired"
  | "failed"
  | "cancelled"
  | "refunded"
  | "partially_refunded";
