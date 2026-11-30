import { Schema, model, type Types } from "mongoose";

export type AuthTokenPurpose = "verify_email" | "reset_password";

/**
 * One-time tokens. Only hashes are stored, so a database leak cannot be used to verify or reset anyone.
 * A verification token also carries a 6-digit code (hashed with a server secret) for typing by hand.
 */
export interface IAuthToken {
  userId: Types.ObjectId;
  purpose: AuthTokenPurpose;
  tokenHash: string;
  codeHash?: string;
  attempts: number;
  expiresAt: Date;
  usedAt?: Date;
  createdAt: Date;
}

const authTokenSchema = new Schema<IAuthToken>(
  {
    userId: { type: Schema.Types.ObjectId, required: true, index: true },
    purpose: {
      type: String,
      enum: ["verify_email", "reset_password"],
      required: true,
    },
    tokenHash: { type: String, required: true, unique: true },
    codeHash: String,
    attempts: { type: Number, default: 0 },
    expiresAt: { type: Date, required: true },
    usedAt: Date,
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
authTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 }); // Mongo deletes expired tokens itself

export const AuthToken = model<IAuthToken>("AuthToken", authTokenSchema);
