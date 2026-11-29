/** Pure pricing helpers — no database calls. */

export function calcShipping(subtotalCents: number, shippingCents: number, freeDeliveryThresholdCents = 0): number {
  if (freeDeliveryThresholdCents > 0 && subtotalCents >= freeDeliveryThresholdCents) return 0;
  return shippingCents;
}

export function calcTotal(subtotalCents: number, shippingCents: number): number {
  return subtotalCents + shippingCents;
}
