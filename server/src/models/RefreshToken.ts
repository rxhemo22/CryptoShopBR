import { Schema, model, type Types } from "mongoose";

/**
 * One row per issued refresh token. Every login starts a "family"; each refresh retires the
 * old token and issues a new one in the same family. Presenting a retired token again means
 * it was copied, so the whole family is revoked.
 */
export interface IRefreshToken {
  userId: Types.ObjectId;
  familyId: string;
  tokenHash: string;
  expiresAt: Date;
  familyExpiresAt: Date;
  revokedAt?: Date;
  userAgent: string;
  createdAt: Date;
}

const refreshTokenSchema = new Schema<IRefreshToken>(
  {
    userId: { type: Schema.Types.ObjectId, required: true, index: true },
    familyId: { type: String, required: true, index: true },
    tokenHash: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true },
    familyExpiresAt: { type: Date, required: true },
    revokedAt: Date,
    userAgent: { type: String, default: "" },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
refreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const RefreshToken = model<IRefreshToken>(
  "RefreshToken",
  refreshTokenSchema,
);
