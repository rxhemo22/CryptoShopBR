import nodemailer from "nodemailer";
import { env } from "../../config/env.js";
import type { EmailMessage, EmailProvider } from "./index.js";

/** Plain SMTP. Note: Render's free plan blocks outbound SMTP ports. */
export class SmtpEmailProvider implements EmailProvider {
  private readonly transport = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    connectionTimeout: 10_000,
    socketTimeout: 15_000,
  });

  async send(msg: EmailMessage): Promise<void> {
    await this.transport.sendMail({
      from: env.EMAIL_FROM,
      to: msg.to,
      subject: msg.subject,
      html: msg.html,
      text: msg.text,
    });
  }
}
