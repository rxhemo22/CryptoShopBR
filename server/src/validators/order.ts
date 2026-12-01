import { z } from "zod";
import { emailSchema, objectIdString, optionalText, requiredText, wholeNumber } from "./common.js";

export const IDEMPOTENCY_KEY = /^[A-Za-z0-9_-]{8,100}$/;

const CART = "Your cart is empty.";
const ITEM = "Invalid cart item.";

export const orderSchema = z
  .object({
    items: z
      .array(
        z.object({
          productId: objectIdString(ITEM),
          qty: wholeNumber(ITEM, 1, 99),
        }),
        { error: CART },
      )
      .min(1, CART)
      .max(50, CART),
    customer: z.preprocess(
      (v) => v ?? {},
      z.object({
        name: requiredText(80, "Please enter your name."),
        email: emailSchema("Please enter a valid email."),
        phone: requiredText(30, "Please enter your phone number."),
      }),
    ),
    address: z.preprocess(
      (v) => v ?? {},
      z.object({
        line1: requiredText(120, "Please enter your street address."),
        city: requiredText(60, "Please enter your city."),
        postalCode: requiredText(20, "Please enter your postal code."),
        country: requiredText(60, "Please enter your country."),
      }),
    ),
    acceptedTerms: z.literal(true, {
      error: "Please accept the terms and the privacy policy to continue.",
    }),
    note: optionalText(500, "The note is too long (max 500 characters).").optional(),
  })
  .transform((v) => {
    // The same product twice in the cart becomes one line, capped at 99.
    const merged = new Map<string, number>();
    for (const it of v.items) {
      merged.set(it.productId, Math.min(99, (merged.get(it.productId) ?? 0) + it.qty));
    }
    return {
      items: [...merged].map(([productId, qty]) => ({ productId, qty })),
      customer: v.customer,
      address: v.address,
      note: v.note ?? "",
    };
  });

/** Lookup and cancel: bad input simply finds nothing, so the answer never reveals which part was wrong. */
export const lookupSchema = z.object({
  orderNumber: z.string().trim().toUpperCase().max(30).catch(""),
  email: z.string().trim().toLowerCase().max(120).catch(""),
});

export const paymentCreateSchema = z.object({
  orderNumber: requiredText(30, "Order number is required.").transform((s) =>
    s.toUpperCase(),
  ),
  email: emailSchema("Please enter a valid email."),
});