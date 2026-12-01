import { z } from "zod";
import { emailSchema } from "./common.js";

export const newsletterSchema = z.object({
  email: emailSchema("Please enter a valid email address."),
  consent: z.literal(true, {
    error: "Please tick the box to agree to receive emails.",
  }),
});
