import { z } from "zod";
import { wholeNumber } from "./common.js";

const LONG = "One of the fields is too long.";
const field = (max: number) =>
  z.string({ error: LONG }).trim().max(max, LONG).optional();

/** Every field is optional: what you do not send keeps its stored value. */
export const settingsSchema = z.object({
  storeName: field(40),
  tagline: field(100),
  currency: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}$/, "Currency must be a 3-letter code, like GBP or EUR.")
    .optional(),
  contact: field(120),
  paymentInstructions: field(1000),
  shippingCents: wholeNumber(
    "Shipping fee must be a whole number of cents.",
    0,
    10_000_000,
  ).optional(),
  ageGateEnabled: z
    .boolean({ error: "Age gate must be true or false." })
    .optional(),
  home: z.unknown().optional(), // checked by parseHome()
});

export type SettingsInput = z.infer<typeof settingsSchema>;
