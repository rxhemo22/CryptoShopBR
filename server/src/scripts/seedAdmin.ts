import mongoose from "mongoose";
import { env } from "../config/env.js";
import { User } from "../models/User.js";
import { hashPassword } from "../services/accounts.js";
import { emailSchema } from "../validators/common.js";

/**
 * Creates the first admin from ADMIN_EMAIL and ADMIN_INITIAL_PASSWORD (server/.env, run from your PC).
 * Refuses to run if any admin exists. The account is created as already verified, so no email is needed.
 */
async function main(): Promise<number> {
  const email = emailSchema().safeParse(process.env.ADMIN_EMAIL);
  const password = process.env.ADMIN_INITIAL_PASSWORD ?? "";
  if (!email.success) {
    console.error("ADMIN_EMAIL is missing or not a valid email address.");
    return 1;
  }
  if (password.length < 14 || Buffer.byteLength(password) > 72) {
    console.error("ADMIN_INITIAL_PASSWORD must be 14 to 72 characters.");
    return 1;
  }
  await mongoose.connect(env.MONGODB_URI);
  try {
    if (await User.exists({ role: "admin" })) {
      console.error("An admin account already exists. Nothing was changed.");
      return 1;
    }
    if (await User.exists({ email: email.data })) {
      console.error(
        "A customer account with that email exists. Use a different admin email.",
      );
      return 1;
    }
    await User.create({
      email: email.data,
      passwordHash: await hashPassword(password),
      role: "admin",
      emailVerifiedAt: new Date(),
    });
    console.log(`Admin account created for ${email.data}.`);
    console.log("Now delete ADMIN_INITIAL_PASSWORD from server/.env.");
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
