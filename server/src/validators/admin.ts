import { z } from "zod";

const CODE = "Code is required (max 30 chars).";
const VALUE = "Percent discounts must be 1 to 100; fixed discounts must be a whole number of pence above 0.";

export const discountCreateSchema = z
  .object({
    code: z
      .string({ invalid_type_error: CODE, required_error: CODE })
      .trim()
      .toUpperCase()
      .min(1, CODE)
      .max(30, CODE),
    type: z.enum(["percent", "fixed"]).default("fixed"),
    value: z.number({ invalid_type_error: VALUE, required_error: VALUE }),
  })
  .superRefine((d, ctx) => {
    const ok =
      d.type === "percent"
        ? d.value > 0 && d.value <= 100
        : Number.isInteger(d.value) && d.value > 0;
    if (!ok) ctx.addIssue({ code: z.ZodIssueCode.custom, message: VALUE, path: ["value"] });
  });

export const discountPatchSchema = z.object({
  active: z.boolean({ invalid_type_error: "Active must be true or false." }).optional(),
});

export const orderStatusSchema = z.object({
  status: z.enum(["paid", "shipped", "cancelled"], {
    errorMap: () => ({ message: "Status must be paid, shipped or cancelled." }),
  }),
  txReference: z
    .string()
    .trim()
    .transform((s) => s.slice(0, 200))
    .optional(),
});