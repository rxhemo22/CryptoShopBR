import { z } from "zod";

const CODE = "Code is required (max 30 chars).";
const VALUE = "Percent discounts must be 1 to 100; fixed discounts must be a whole number of pence above 0.";

export const discountCreateSchema = z
  .object({
    code: z
      .string({ error: CODE })
      .trim()
      .toUpperCase()
      .min(1, CODE)
      .max(30, CODE),
    type: z.enum(["percent", "fixed"]).default("fixed"),
    value: z.number({ error: VALUE }),
  })
  .superRefine((d, ctx) => {
    const ok =
      d.type === "percent"
        ? d.value > 0 && d.value <= 100
        : Number.isInteger(d.value) && d.value > 0;
    if (!ok) ctx.addIssue({ code: "custom", message: VALUE, path: ["value"] });
  });

export const discountPatchSchema = z.object({
  active: z.boolean({ error: "Active must be true or false." }).optional(),
});

export const orderStatusSchema = z.object({
  status: z.enum(["paid", "shipped", "cancelled"], {
    error: "Status must be paid, shipped or cancelled.",
  }),
  txReference: z
    .string()
    .trim()
    .max(1000, "Transaction reference is too long.")
    .transform((s) => s.slice(0, 200))
    .optional(),
});