import { env } from "../../config/env.js";
import { logger } from "../../config/logger.js";
import { SmtpEmailProvider } from "./smtp.js";

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export interface EmailProvider {
  send(msg: EmailMessage): Promise<void>;
}

/** Filled only when NODE_ENV=test, so tests can read the links and codes that were "sent". */
export const sentEmails: EmailMessage[] = [];

class MemoryEmailProvider implements EmailProvider {
  async send(msg: EmailMessage): Promise<void> {
    sentEmails.push(msg);
  }
}

class LogEmailProvider implements EmailProvider {
  async send(msg: EmailMessage): Promise<void> {
    logger.info(`[email -> ${msg.to}] ${msg.subject}`);
    // The body holds one-time links, so it is printed in development only, never in production logs.
    if (!env.isProduction && msg.text) logger.info(`[email body]\n${msg.text}`);
  }
}

function create(): EmailProvider {
  if (env.NODE_ENV === "test") return new MemoryEmailProvider();
  if (env.SMTP_HOST) return new SmtpEmailProvider();
  return new LogEmailProvider();
}

const provider = create();

export async function sendEmail(msg: EmailMessage): Promise<void> {
  await provider.send(msg);
}
