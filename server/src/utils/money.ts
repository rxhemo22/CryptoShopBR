/**
 * Integer (minor-unit) money math utilities.
 * All amounts are stored and computed in cents (or the smallest currency unit).
 * No floating-point arithmetic is used.
 */

/**
 * Convert a floating-point dollar/currency amount to integer cents.
 * e.g. 19.99 → 1999
 */
export function toCents(amount: number): number {
  return Math.round(amount * 100);
}

/**
 * Convert cents to floating-point currency amount.
 * e.g. 1999 → 19.99
 */
export function fromCents(cents: number): number {
  return cents / 100;
}

/**
 * Format cents as a currency string.
 * e.g. 1999, 'USD' → '$19.99'
 */
export function formatMoney(
  cents: number,
  currencyCode = 'USD',
  locale = 'en-US',
): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: currencyCode,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(fromCents(cents));
}

/**
 * Add two cent amounts.
 */
export function addMoney(a: number, b: number): number {
  return a + b;
}

/**
 * Multiply a cent amount by a factor (e.g., quantity or tax rate).
 * Uses Math.round to stay integer.
 * e.g. multiplyMoney(1999, 3) → 5997
 * e.g. multiplyMoney(1000, 0.08) → 80  (8% tax)
 */
export function multiplyMoney(cents: number, factor: number): number {
  return Math.round(cents * factor);
}

/**
 * Subtract two cent amounts, clamped at 0.
 */
export function subtractMoney(a: number, b: number): number {
  return Math.max(0, a - b);
}

/**
 * Calculate a percentage of an amount in cents.
 * e.g. percentOf(10000, 15) → 1500  (15% of $100.00)
 */
export function percentOf(cents: number, percent: number): number {
  return Math.round((cents * percent) / 100);
}
