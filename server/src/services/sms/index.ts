export interface SmsProvider {
  send(to: string, body: string): Promise<void>;
}

class LogSmsProvider implements SmsProvider {
  async send(to: string, body: string) {
    console.log(`[sms → ${to}] ${body}`);
  }
}

const provider: SmsProvider = new LogSmsProvider();

export async function sendSms(to: string, body: string): Promise<void> {
  await provider.send(to, body);
}
