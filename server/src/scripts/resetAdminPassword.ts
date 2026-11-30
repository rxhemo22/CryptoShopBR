import mongoose from "mongoose";
import { env } from "../config/env.js";
import { RefreshToken } from "../models/RefreshToken.js";
import { User } from "../models/User.js";
import { hashPassword } from "../services/accounts.js";
import { emailSchema } from "../validators/common.js";

/**
 * Emergency recovery, run from your PC: ADMIN_EMAIL and ADMIN_NEW_PASSWORD in server/.env.
 * Needed because password-reset emails cannot be delivered from Render's free plan.
 */
async function main(): Promise<number> {
  const email = emailSchema().safeParse(process.env.ADMIN_EMAIL);
  const password = process.env.ADMIN_NEW_PASSWORD ?? "";
  if (
    !email.success ||
    password.length < 14 ||
    Buffer.byteLength(password) > 72
  ) {
    console.error(
      "Set ADMIN_EMAIL and ADMIN_NEW_PASSWORD (14 to 72 characters) in server/.env.",
    );
    return 1;
  }
  await mongoose.connect(env.MONGODB_URI);
  try {
    const user = await User.findOne({ email: email.data, role: "admin" });
    if (!user) {
      console.error("No admin account with that email.");
      return 1;
    }
    user.passwordHash = await hashPassword(password);
    await user.save();
    await RefreshToken.updateMany(
      { userId: user._id, revokedAt: { $exists: false } },
      { $set: { revokedAt: new Date() } },
    );
    console.log(
      "Password changed and all sessions signed out. Now delete ADMIN_NEW_PASSWORD from server/.env.",
    );
    return 0;
  } finally {
    await mongoose.disconnect();
  }
}

main()
  .then((code) => {
    process.exitCode = code;
  })
  .catch((err: unknown) => {
    console.error(err);
    process.exitCode = 1;
  });
