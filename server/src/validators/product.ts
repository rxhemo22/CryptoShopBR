import { z } from "zod";
import {
  optionalText,
  requiredText,
  uploadedImage,
  wholeNumber,
} from "./common.js";

const DESC = "Description must be text up to 2000 characters.";

/** Same rules and messages as the old hand-written parser. Unknown keys are dropped. */
export const productSchema = z.object({
  name: requiredText(80, "Name is required (max 80 characters)."),
  description: z
    .string({ invalid_type_error: DESC })
    .max(2000, DESC)
    .default("")
    .transform((s) => s.trim()),
  category: optionalText(
    40,
    "Category must be text up to 40 characters.",
  ).default(""),
  priceCents: wholeNumber(
    "Price must be a whole number of cents.",
    0,
    100_000_000,
  ),
  stock: wholeNumber("Stock must be a whole number, 0 or more.", 0, 1_000_000),
  image: uploadedImage.default(""),
  visible: z
    .boolean({ invalid_type_error: "Visible must be true or false." })
    .default(true),
});

export const visibleSchema = z.object({
  visible: z.boolean({
    invalid_type_error: "Visible must be true or false.",
    required_error: "Visible must be true or false.",
  }),
});

export type ProductInput = z.infer<typeof productSchema>;
