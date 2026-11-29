import { Schema, model, type HydratedDocument } from "mongoose";

export type OrderStatus = "awaiting_payment" | "paid" | "shipped" | "cancelled";
export const ORDER_HOLD_HOURS = 24;

export interface IOrderItem {
  productId: string;
  name: string;
  priceCents: number;
  qty: number;
}

export interface IOrder {
  orderNumber: string;
  status: OrderStatus;
  items: IOrderItem[];
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  currency: string;
  customer: { name: string; email: string; phone: string };
  address: { line1: string; city: string; postalCode: string; country: string };
  note: string;
  txReference: string;
  cancelReason: string;
  paymentRef: string;
  idempotencyKey?: string;
  termsAcceptedAt?: Date;
  expiresAt: Date;
  paidAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const itemSchema = new Schema<IOrderItem>(
  {
    productId: { type: String, required: true },
    name: { type: String, required: true },
    priceCents: { type: Number, required: true },
    qty: { type: Number, required: true },
  },
  { _id: false },
);

const req = { type: String, required: true };

const orderSchema = new Schema<IOrder>(
  {
    orderNumber: { type: String, required: true, unique: true },
    status: {
      type: String,
      enum: ["awaiting_payment", "paid", "shipped", "cancelled"],
      default: "awaiting_payment",
      index: true,
    },
    items: { type: [itemSchema], required: true },
    subtotalCents: { type: Number, required: true },
    shippingCents: { type: Number, required: true },
    totalCents: { type: Number, required: true },
    currency: req,
    customer: { name: req, email: req, phone: req },
    address: { line1: req, city: req, postalCode: req, country: req },
    note: { type: String, default: "" },
    txReference: { type: String, default: "" },
    cancelReason: { type: String, default: "" },
    paymentRef: { type: String, default: "", index: true },
    idempotencyKey: { type: String, index: { unique: true, sparse: true } },
    termsAcceptedAt: Date,
    expiresAt: { type: Date, required: true },
    paidAt: Date,
  },
  { timestamps: true },
);

orderSchema.index({ "customer.email": 1, orderNumber: 1 });

export const Order = model<IOrder>("Order", orderSchema);
export type OrderDoc = HydratedDocument<IOrder>;

/** What the customer may see (no internal notes). */
export function toOrderDto(o: OrderDoc) {
  return {
    orderNumber: o.orderNumber,
    status: o.status,
    items: o.items.map((i) => ({
      productId: i.productId,
      name: i.name,
      priceCents: i.priceCents,
      qty: i.qty,
    })),
    subtotalCents: o.subtotalCents,
    shippingCents: o.shippingCents,
    totalCents: o.totalCents,
    currency: o.currency,
    customer: {
      name: o.customer.name,
      email: o.customer.email,
      phone: o.customer.phone,
    },
    address: {
      line1: o.address.line1,
      city: o.address.city,
      postalCode: o.address.postalCode,
      country: o.address.country,
    },
    createdAt: o.createdAt.getTime(),
    expiresAt: o.expiresAt.getTime(),
  };
}

export function toAdminOrderDto(o: OrderDoc) {
  return {
    ...toOrderDto(o),
    id: o.id as string,
    note: o.note,
    txReference: o.txReference,
    cancelReason: o.cancelReason,
    paidAt: o.paidAt ? o.paidAt.getTime() : null,
  };
}
