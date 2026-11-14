import type { Address, OrderStatus, PaymentStatus } from "@/types/models";
import type { CartCorrection } from "@/stores/cart";

const BASE = import.meta.env.VITE_API_BASE_URL ?? "";

export interface FieldError {
  field: string;
  message: string;
}

export class ApiRequestError extends Error {
  status: number;
  fieldErrors: FieldError[];
  corrections: CartCorrection[];
  constructor(
    message: string,
    status: number,
    fieldErrors: FieldError[] = [],
    corrections: CartCorrection[] = [],
  ) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
    this.fieldErrors = fieldErrors;
    this.corrections = corrections;
  }
}

export async function request<T>(
  method: "GET" | "POST",
  path: string,
  body?: unknown,
  headers: Record<string, string> = {},
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiRequestError("NETWORK", 0);
  }

  let json: unknown = null;
  try {
    json = await res.json();
  } catch {
    /* empty or non-JSON body */
  }

  if (!res.ok) {
    const b = (json ?? {}) as {
      message?: string;
      errors?: FieldError[];
      corrections?: CartCorrection[];
    };
    throw new ApiRequestError(
      b.message ?? "Request failed",
      res.status,
      b.errors ?? [],
      b.corrections ?? [],
    );
  }
  return (json as { data: T }).data;
}

// ---- Types (match docs/ARCHITECTURE.md; prices are integer minor units) ----
export interface Country {
  code: string;
  name: string;
}

export interface ShippingMethodOption {
  id: string;
  label: string;
  description?: string;
  estimate?: string;
  priceMinor: number;
}

export interface CheckoutItem {
  variantSku: string;
  quantity: number;
}

export interface CheckoutQuote {
  currency: string;
  subtotalMinor: number;
  shippingMinor: number;
  taxMinor: number;
  totalMinor: number;
}

export interface CheckoutRequest {
  email: string;
  items: CheckoutItem[]; // never any prices
  shippingAddress: Address;
  billingAddress?: Address;
  shippingMethodId: string;
}

export interface CreatedOrder {
  orderNumber: string;
  /** Secret that lets a guest view this order. Returned once, when the order is created. */
  accessToken?: string;
}

export interface OrderLookupResult {
  orderNumber: string;
  status: OrderStatus;
  paymentStatus?: PaymentStatus;
  createdAt: string;
  currency: string;
  totalMinor: number;
  trackingNumber?: string;
  carrier?: string;
  items: Array<{
    name: string;
    size: string;
    color: string;
    quantity: number;
    unitPriceMinor: number;
  }>;
}

// ---- Calls ----
export const getCountries = () =>
  request<Country[]>("GET", "/api/shipping/countries");

export const getShippingMethods = (country: string) =>
  request<ShippingMethodOption[]>(
    "GET",
    `/api/shipping/methods?country=${encodeURIComponent(country)}`,
  );

export const getQuote = (
  items: CheckoutItem[],
  country: string,
  shippingMethodId: string,
) =>
  request<CheckoutQuote>("POST", "/api/checkout/quote", {
    items,
    country,
    shippingMethodId,
  });

export const createOrder = (body: CheckoutRequest, idempotencyKey: string) =>
  request<CreatedOrder>("POST", "/api/checkout", body, {
    "Idempotency-Key": idempotencyKey,
  });

export const lookupOrder = (email: string, orderNumber: string) =>
  request<OrderLookupResult>("POST", "/api/orders/lookup", {
    email,
    orderNumber,
  });
