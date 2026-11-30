import type { Types } from "mongoose";
import bcrypt from "bcryptjs";
import { env } from "../config/env.js";
import { logger } from "../config/logger.js";
import { AuthToken } from "../models/AuthToken.js";
import { Order, toOrderDto } from "../models/Order.js";
import { RefreshToken } from "../models/RefreshToken.js";
import { getSettings } from "../models/Settings.js";
import { Subscriber } from "../models/Subscriber.js";
import { User, toUserDto, type UserDoc } from "../models/User.js";
import { ACCESS_TOKEN_SECONDS, signAccessToken } from "./auth.js";
import { sendEmail } from "./email/index.js";
import {
  accountExistsEmail,
  resetPasswordEmail,
  verifyEmailEmail,
  type BuiltEmail,
} from "./email/templates.js";
import { subscribe } from "./subscribers.js";
import {
  hashCode,
  newOpaqueToken,
  newSixDigitCode,
  safeEqualHex,
  sha256,
} from "./tokens.js";

// Cost 12 as required. Tests use 4 only so the suite runs in seconds.
const BCRYPT_COST = env.NODE_ENV === "test" ? 4 : 12;
const MIN = 60 * 1000;
const VERIFY_TTL_MS = 24 * 60 * MIN;
const RESET_TTL_MS = 60 * MIN;
const RESEND_COOLDOWN_MS = MIN;
const MAX_CODE_ATTEMPTS = 5;
const REFRESH_TTL_MS = 14 * 24 * 60 * MIN;
const FAMILY_MAX_MS = 30 * 24 * 60 * MIN; // however often it is refreshed, a login ends after 30 days
// Two tabs refreshing at once can present the same token twice. Inside this window that is not treated as theft.
const REUSE_GRACE_MS = 10 * 1000;

// ---- helpers --------------------------------------------------------------

/** Runs work after the response was sent; failures are logged, never thrown. */
export function background(work: Promise<unknown>, label: string): void {
  work.catch((e: unknown) =>
    logger.error(`[accounts] ${label} failed`, {
      message: e instanceof Error ? e.message : String(e),
    }),
  );
}

async function mail(
  to: string,
  build: (storeName: string) => BuiltEmail,
): Promise<void> {
  try {
    const { storeName } = await getSettings();
    await sendEmail({ to, ...build(storeName) });
  } catch (e) {
    logger.error("[accounts] email failed", {
      message: e instanceof Error ? e.message : String(e),
    });
  }
}

export const hashPassword = (password: string): Promise<string> =>
  bcrypt.hash(password, BCRYPT_COST);
export const verifyPassword = (
  password: string,
  hash: string,
): Promise<boolean> => bcrypt.compare(password, hash);

let dummy: Promise<string> | null = null;
/** Compared against when the email is unknown, so "no such user" takes as long as "wrong password". */
const dummyHash = (): Promise<string> =>
  (dummy ??= hashPassword("not-a-real-password"));

// ---- registration and verification ---------------------------------------

export async function register(input: {
  email: string;
  password: string;
  marketingOptIn: boolean;
}): Promise<void> {
  // Hash first in every case, so timing does not reveal whether the email is already registered.
  const passwordHash = await hashPassword(input.password);
  let user: UserDoc;
  try {
    user = await User.create({
      email: input.email,
      passwordHash,
      marketingOptIn: input.marketingOptIn,
      ...(input.marketingOptIn ? { marketingConsentAt: new Date() } : {}),
    });
  } catch (e) {
    if ((e as { code?: number }).code === 11000) {
      background(
        mail(input.email, (store) =>
          accountExistsEmail(
            store,
            `${env.PUBLIC_URL}/login`,
            `${env.PUBLIC_URL}/forgot-password`,
          ),
        ),
        "account-exists email",
      );
      return;
    }
    throw e;
  }
  background(issueVerification(user), "verification email");
}

/** Returns false (and sends nothing) if one was sent less than a minute ago. */
export async function issueVerification(user: UserDoc): Promise<boolean> {
  const last = await AuthToken.findOne({
    userId: user._id,
    purpose: "verify_email",
  }).sort({ createdAt: -1 });
  if (last && Date.now() - last.createdAt.getTime() < RESEND_COOLDOWN_MS)
    return false;
  await AuthToken.updateMany(
    { userId: user._id, purpose: "verify_email", usedAt: { $exists: false } },
    { $set: { usedAt: new Date() } },
  );
  const token = newOpaqueToken();
  const code = newSixDigitCode();
  await AuthToken.create({
    userId: user._id,
    purpose: "verify_email",
    tokenHash: sha256(token),
    codeHash: hashCode(code),
    expiresAt: new Date(Date.now() + VERIFY_TTL_MS),
  });
  await mail(user.email, (store) =>
    verifyEmailEmail(
      store,
      `${env.PUBLIC_URL}/verify-email?token=${token}`,
      code,
    ),
  );
  return true;
}

export async function resendVerification(email: string): Promise<void> {
  const user = await User.findOne({ email });
  if (user && !user.emailVerifiedAt) await issueVerification(user);
}

async function markVerified(userId: Types.ObjectId): Promise<void> {
  const user = await User.findOneAndUpdate(
    { _id: userId, emailVerifiedAt: { $exists: false } },
    { $set: { emailVerifiedAt: new Date() } },
    { returnDocument: "after" },
  );
  // Marketing consent was given on the sign-up form; the address is only added once we know it is theirs.
  if (user?.marketingOptIn)
    background(subscribe(user.email), "newsletter subscribe");
}

export async function verifyWithToken(token: string): Promise<boolean> {
  const now = new Date();
  const doc = await AuthToken.findOneAndUpdate(
    {
      tokenHash: sha256(token),
      purpose: "verify_email",
      usedAt: { $exists: false },
      expiresAt: { $gt: now },
    },
    { $set: { usedAt: now } },
  );
  if (!doc) return false;
  await markVerified(doc.userId);
  return true;
}

export async function verifyWithCode(
  email: string,
  code: string,
): Promise<boolean> {
  const user = await User.findOne({ email });
  if (!user || user.emailVerifiedAt) return false;
  const now = new Date();
  // Count the attempt first and atomically, so parallel guesses cannot exceed the limit.
  const doc = await AuthToken.findOneAndUpdate(
    {
      userId: user._id,
      purpose: "verify_email",
      usedAt: { $exists: false },
      expiresAt: { $gt: now },
      attempts: { $lt: MAX_CODE_ATTEMPTS },
    },
    { $inc: { attempts: 1 } },
    { returnDocument: "after" },
  );
  if (!doc?.codeHash || !safeEqualHex(doc.codeHash, hashCode(code)))
    return false;
  const consumed = await AuthToken.findOneAndUpdate(
    { _id: doc._id, usedAt: { $exists: false } },
    { $set: { usedAt: now } },
  );
  if (!consumed) return false;
  await markVerified(user._id);
  return true;
}

// ---- login and sessions -----------------------------------------------------

export type LoginOutcome =
  | { ok: true; user: UserDoc }
  | { ok: false; reason: "invalid" | "unverified" };

export async function checkCredentials(
  email: string,
  password: string,
): Promise<LoginOutcome> {
  const user = await User.findOne({ email });
  const matches = await verifyPassword(
    password,
    user?.passwordHash ?? (await dummyHash()),
  );
  if (!user || !matches) return { ok: false, reason: "invalid" };
  if (!user.emailVerifiedAt) return { ok: false, reason: "unverified" };
  return { ok: true, user };
}

export interface Session {
  accessToken: string;
  expiresIn: number;
  refreshToken: string;
  refreshExpiresAt: Date;
  user: ReturnType<typeof toUserDto>;
}

async function issueRefresh(
  user: UserDoc,
  familyId: string,
  familyExpiresAt: Date,
  userAgent: string,
): Promise<{ raw: string; expiresAt: Date } | null> {
  const expiresAt = new Date(
    Math.min(Date.now() + REFRESH_TTL_MS, familyExpiresAt.getTime()),
  );
  if (expiresAt.getTime() <= Date.now()) return null;
  const raw = newOpaqueToken(48);
  await RefreshToken.create({
    userId: user._id,
    familyId,
    tokenHash: sha256(raw),
    expiresAt,
    familyExpiresAt,
    userAgent: userAgent.slice(0, 200),
  });
  return { raw, expiresAt };
}

function buildSession(
  user: UserDoc,
  refresh: { raw: string; expiresAt: Date },
): Session {
  return {
    accessToken: signAccessToken(String(user._id), user.role),
    expiresIn: ACCESS_TOKEN_SECONDS,
    refreshToken: refresh.raw,
    refreshExpiresAt: refresh.expiresAt,
    user: toUserDto(user),
  };
}

export async function startSession(
  user: UserDoc,
  userAgent: string,
): Promise<Session> {
  const refresh = await issueRefresh(
    user,
    newOpaqueToken(16),
    new Date(Date.now() + FAMILY_MAX_MS),
    userAgent,
  );
  if (!refresh) throw new Error("Could not start a session.");
  return buildSession(user, refresh);
}

async function revokeFamily(familyId: string): Promise<void> {
  await RefreshToken.updateMany(
    { familyId, revokedAt: { $exists: false } },
    { $set: { revokedAt: new Date() } },
  );
}

export async function rotateRefresh(
  raw: string,
  userAgent: string,
): Promise<{ ok: true; session: Session } | { ok: false }> {
  const now = new Date();
  const doc = await RefreshToken.findOne({ tokenHash: sha256(raw) });
  if (!doc || doc.expiresAt <= now) return { ok: false };

  if (doc.revokedAt) {
    // An already-used token came back: either a copy was stolen or two tabs raced.
    if (now.getTime() - doc.revokedAt.getTime() > REUSE_GRACE_MS) {
      await revokeFamily(doc.familyId);
      logger.warn("[auth] refresh token reuse detected, session revoked", {
        userId: String(doc.userId),
      });
    }
    return { ok: false };
  }

  // Atomic: only one request can retire a given token.
  const claimed = await RefreshToken.findOneAndUpdate(
    { _id: doc._id, revokedAt: { $exists: false } },
    { $set: { revokedAt: now } },
  );
  if (!claimed) return { ok: false };

  const user = await User.findById(doc.userId);
  if (!user || !user.emailVerifiedAt) {
    await revokeFamily(doc.familyId);
    return { ok: false };
  }
  const next = await issueRefresh(
    user,
    doc.familyId,
    doc.familyExpiresAt,
    userAgent,
  );
  return next ? { ok: true, session: buildSession(user, next) } : { ok: false };
}

export async function revokeSessionByToken(raw: string): Promise<void> {
  const doc = await RefreshToken.findOne({ tokenHash: sha256(raw) });
  if (doc) await revokeFamily(doc.familyId);
}

// ---- password reset ---------------------------------------------------------

export async function requestPasswordReset(email: string): Promise<void> {
  const user = await User.findOne({ email });
  if (!user) return;
  const last = await AuthToken.findOne({
    userId: user._id,
    purpose: "reset_password",
  }).sort({ createdAt: -1 });
  if (last && Date.now() - last.createdAt.getTime() < RESEND_COOLDOWN_MS)
    return;
  await AuthToken.updateMany(
    { userId: user._id, purpose: "reset_password", usedAt: { $exists: false } },
    { $set: { usedAt: new Date() } },
  );
  const token = newOpaqueToken();
  await AuthToken.create({
    userId: user._id,
    purpose: "reset_password",
    tokenHash: sha256(token),
    expiresAt: new Date(Date.now() + RESET_TTL_MS),
  });
  await mail(user.email, (store) =>
    resetPasswordEmail(
      store,
      `${env.PUBLIC_URL}/reset-password?token=${token}`,
    ),
  );
}

export async function resetPassword(
  token: string,
  newPassword: string,
): Promise<boolean> {
  const now = new Date();
  const doc = await AuthToken.findOneAndUpdate(
    {
      tokenHash: sha256(token),
      purpose: "reset_password",
      usedAt: { $exists: false },
      expiresAt: { $gt: now },
    },
    { $set: { usedAt: now } },
  );
  if (!doc) return false;
  const user = await User.findById(doc.userId);
  if (!user) return false;
  user.passwordHash = await hashPassword(newPassword);
  // Receiving the reset email proves ownership of the address.
  user.emailVerifiedAt ??= now;
  await user.save();
  // A password change signs the user out everywhere.
  await RefreshToken.updateMany(
    { userId: user._id, revokedAt: { $exists: false } },
    { $set: { revokedAt: now } },
  );
  return true;
}

// ---- account data (UK GDPR) ---------------------------------------------------

export async function exportAccountData(user: UserDoc) {
  const [orders, subscriber] = await Promise.all([
    Order.find({ "customer.email": user.email }).sort({ createdAt: -1 }),
    Subscriber.findOne({ email: user.email }).lean(),
  ]);
  return {
    exportedAt: new Date().toISOString(),
    account: toUserDto(user),
    // Orders are matched by email until Stage 4 links them to accounts.
    orders: orders.map((o) => ({ ...toOrderDto(o), note: o.note })),
    newsletter: subscriber ? { subscribedAt: subscriber.consentAt } : null,
  };
}

export type EraseResult =
  | {
      ok: true;
      ordersAnonymised: number;
      unsubscribed: number;
      accountDeleted: boolean;
    }
  | { ok: false; reason: "open_orders" | "admin" };

/**
 * Erasure: personal details go, order amounts stay (tax records must be kept).
 * Used by both "delete my account" and the admin erase action.
 */
export async function eraseCustomerData(email: string): Promise<EraseResult> {
  const user = await User.findOne({ email });
  if (user?.role === "admin") return { ok: false, reason: "admin" };
  const open = await Order.countDocuments({
    "customer.email": email,
    status: { $in: ["awaiting_payment", "paid"] },
  });
  if (open > 0) return { ok: false, reason: "open_orders" };

  const orders = await Order.updateMany(
    { "customer.email": email },
    {
      $set: {
        "customer.name": "Deleted customer",
        "customer.email": "deleted@invalid.example",
        "customer.phone": "",
        "address.line1": "",
        "address.city": "",
        "address.postalCode": "",
        "address.country": "",
        note: "",
      },
    },
  );
  const subscribers = await Subscriber.deleteMany({ email });
  if (user) {
    await Promise.all([
      AuthToken.deleteMany({ userId: user._id }),
      RefreshToken.deleteMany({ userId: user._id }),
      User.deleteOne({ _id: user._id }),
    ]);
  }
  return {
    ok: true,
    ordersAnonymised: orders.modifiedCount,
    unsubscribed: subscribers.deletedCount,
    accountDeleted: user !== null,
  };
}
