export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export interface EmailProvider {
  send(msg: EmailMessage): Promise<void>;
}

class LogEmailProvider implements EmailProvider {
  async send(msg: EmailMessage) {
    console.log(`[email → ${msg.to}] ${msg.subject}`);
  }
}

const provider: EmailProvider = new LogEmailProvider();

export async function sendEmail(msg: EmailMessage): Promise<void> {
  await provider.send(msg);
}
