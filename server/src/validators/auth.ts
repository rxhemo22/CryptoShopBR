import { z } from "zod";
import { emailSchema } from "./common.js";

const SHORT = "Password must be at least 10 characters.";

/** bcrypt ignores everything after 72 bytes, so longer passwords are refused instead of silently truncated. */
export const passwordSchema = z
  .string({ invalid_type_error: SHORT, required_error: SHORT })
  .min(10, SHORT)
  .refine(
    (v) => Buffer.byteLength(v, "utf8") <= 72,
    "Password is too long (72 bytes at most).",
  );

const BAD_TOKEN = "That link is invalid or has expired.";
const tokenSchema = z
  .string({ invalid_type_error: BAD_TOKEN, required_error: BAD_TOKEN })
  .min(20, BAD_TOKEN)
  .max(200, BAD_TOKEN);

export const registerSchema = z.object({
  email: emailSchema(),
  password: passwordSchema,
  marketingOptIn: z.boolean().default(false),
});

export const loginSchema = z.object({
  email: emailSchema("Incorrect email or password."),
  password: z
    .string({
      invalid_type_error: "Incorrect email or password.",
      required_error: "Incorrect email or password.",
    })
    .min(1, "Incorrect email or password.")
    .max(200, "Incorrect email or password."),
});

export const emailOnlySchema = z.object({ email: emailSchema() });

export const verifyEmailSchema = z
  .object({
    token: tokenSchema.optional(),
    email: emailSchema().optional(),
    code: z
      .string()
      .regex(/^\d{6}$/, "Enter the 6-digit code.")
      .optional(),
  })
  .superRefine((v, ctx) => {
    if (!v.token && !(v.email && v.code)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Enter the code from your email, or use the link.",
      });
    }
  });

export const resetPasswordSchema = z.object({
  token: tokenSchema,
  password: passwordSchema,
});

export const deleteAccountSchema = z.object({
  password: z
    .string({
      invalid_type_error: "Please enter your password.",
      required_error: "Please enter your password.",
    })
    .min(1, "Please enter your password.")
    .max(200, "Please enter your password."),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type VerifyEmailInput = z.infer<typeof verifyEmailSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
