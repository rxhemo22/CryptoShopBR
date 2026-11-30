import rateLimit from "express-rate-limit";
import { env } from "../config/env.js";

const make = (windowMs: number, limit: number, message: string, skipSuccessfulRequests = false) =>
  rateLimit({
    windowMs,
    limit,
    skipSuccessfulRequests,
    // Tests create dozens of accounts from one address; real traffic is never skipped.
    skip: () => env.NODE_ENV === "test",
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message },
  });

const MIN = 60 * 1000;
const HOUR = 60 * MIN;

/** Whole API, per IP. High enough for browsing a page of images. */
export const globalLimiter = make(15 * MIN, 1000, "Too many requests, please try again later.");

/** Wrong-password attempts only: 10 failures per 15 minutes per IP. */
export const loginLimiter = make(15 * MIN, 10, "Too many login attempts, please try again later.", true);

/** Sign-ups: 10 per hour per IP. */
export const registerLimiter = make(HOUR, 10, "Too many sign-ups from this connection. Please try again later.");

/** Verification codes and links: 20 per 15 minutes per IP. */
export const verifyLimiter = make(15 * MIN, 20, "Too many attempts, please try again later.");

/** Password reset and resend emails: 5 per hour per IP. */
export const emailActionLimiter = make(HOUR, 5, "Too many requests. Please try again later.");

/** Session refresh: generous, but bounded. */
export const refreshLimiter = make(15 * MIN, 100, "Too many requests, please try again later.");

/** Account data export. */
export const accountLimiter = make(15 * MIN, 20, "Too many requests, please try again later.");

/** Placing orders: 20 per hour per IP. */
export const orderLimiter = make(HOUR, 20, "Too many orders from this connection. Please try again later.");

/** Order lookups: 30 per 15 minutes per IP (stops guessing order numbers). */
export const lookupLimiter = make(15 * MIN, 30, "Too many lookups, please try again later.");

/** Newsletter sign-ups: 5 per hour per IP. */
export const newsletterLimiter = make(HOUR, 5, "Too many sign-ups from this connection. Please try again later.");

/** Payment webhooks: 120 per minute (providers send from shared addresses). */
export const webhookLimiter = make(MIN, 120, "Too many webhook calls.");