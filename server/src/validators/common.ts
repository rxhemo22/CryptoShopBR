import { z } from "zod";
import { imageIdFromUrl, isObjectId } from "../utils/text.js";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface Issue {
  path: readonly PropertyKey[];
  message: string;
}
export type SafeResult<T> =
  | { success: true; data: T }
  | { success: false; error: { issues: readonly Issue[] } };
/** Structural type, so any zod schema (with transforms) fits without fighting generics. */
export interface Schema<T> {
  safeParse(input: unknown): SafeResult<T>;
}

export function emailSchema(message = "Please enter a valid email address.") {
  return z
    .string({ invalid_type_error: message, required_error: message })
    .trim()
    .toLowerCase()
    .min(1, message)
    .max(120, message)
    .regex(EMAIL, message);
}

export function requiredText(max: number, message: string) {
  return z
    .string({ invalid_type_error: message, required_error: message })
    .trim()
    .min(1, message)
    .max(max, message);
}

export function optionalText(max: number, message: string) {
  return z.string({ invalid_type_error: message }).trim().max(max, message);
}

export function wholeNumber(message: string, min: number, max: number) {
  return z
    .number({ invalid_type_error: message, required_error: message })
    .int(message)
    .min(min, message)
    .max(max, message);
}

export function objectIdString(message = "Invalid id.") {
  return z
    .string({ invalid_type_error: message, required_error: message })
    .refine(isObjectId, message);
}

const IMAGE_MESSAGE = "Image must be one uploaded through /api/admin/images.";
export const uploadedImage = z
  .string({ invalid_type_error: IMAGE_MESSAGE })
  .max(100, IMAGE_MESSAGE)
  .refine((v) => v === "" || imageIdFromUrl(v) !== null, IMAGE_MESSAGE);
