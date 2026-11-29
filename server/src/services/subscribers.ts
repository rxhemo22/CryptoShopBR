import { randomBytes } from "crypto";
import { Subscriber } from "../models/Subscriber.js";

export async function subscribe(email: string): Promise<void> {
  try {
    await Subscriber.create({
      email: email.toLowerCase().trim(),
      token: randomBytes(24).toString("hex"),
      consentAt: new Date(),
    });
  } catch (e) {
    if ((e as { code?: number }).code === 11000) return; // already subscribed: same result, nothing revealed
    throw e;
  }
}

/** Link to put at the bottom of every marketing email. */
export function unsubscribeUrl(baseUrl: string, token: string): string {
  return `${baseUrl}/api/newsletter/unsubscribe/${token}`;
}
