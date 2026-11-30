import { Schema, model, type HydratedDocument } from "mongoose";

export type UserRole = "customer" | "admin";

export interface IUser {
  email: string;
  passwordHash: string;
  role: UserRole;
  emailVerifiedAt?: Date;
  marketingOptIn: boolean;
  marketingConsentAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 120,
    },
    passwordHash: { type: String, required: true },
    role: {
      type: String,
      enum: ["customer", "admin"],
      default: "customer",
      index: true,
    },
    emailVerifiedAt: Date,
    marketingOptIn: { type: Boolean, default: false },
    marketingConsentAt: Date,
  },
  { timestamps: true },
);

export const User = model<IUser>("User", userSchema);
export type UserDoc = HydratedDocument<IUser>;

/** What the browser may see. Never includes the hash. */
export function toUserDto(u: UserDoc) {
  return {
    id: String(u._id),
    email: u.email,
    role: u.role,
    emailVerified: u.emailVerifiedAt !== undefined,
    marketingOptIn: u.marketingOptIn,
    createdAt: u.createdAt.getTime(),
  };
}
