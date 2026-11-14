import type { OrderStatus, PaymentStatus, ReturnStatus } from "@/types/models";
import { getOrderStatusTone, getPaymentStatusTone } from "./format";

export type Tone = "neutral" | "info" | "success" | "warning" | "danger";

export const orderTone = (s: OrderStatus): Tone =>
  getOrderStatusTone(s) as Tone;
export const paymentTone = (s: PaymentStatus): Tone =>
  getPaymentStatusTone(s) as Tone;

export const RETURN_LABELS: Record<ReturnStatus, string> = {
  requested: "Requested",
  approved: "Approved",
  rejected: "Declined",
  completed: "Completed",
};

const RETURN_TONES: Record<ReturnStatus, Tone> = {
  requested: "warning",
  approved: "info",
  rejected: "danger",
  completed: "success",
};

export const returnTone = (s: ReturnStatus): Tone => RETURN_TONES[s];
