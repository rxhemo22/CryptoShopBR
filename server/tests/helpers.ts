import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import request, { type Response } from "supertest";
import app from "../src/app.js";
import { resetThrottle } from "../src/middleware/failureThrottle.js";
import { sentEmails, type EmailMessage } from "../src/services/email/index.js";

export const ORIGIN = "http://localhost:5173";
export type Method = "get" | "post" | "put" | "patch" | "delete";

let mongod: MongoMemoryServer | undefined;

export async function startDb(): Promise<void> {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  await mongoose.syncIndexes(); // unique indexes must exist before the first insert
}

export async function stopDb(): Promise<void> {
  await mongoose.disconnect();
  await mongod?.stop();
}

export async function resetDb(): Promise<void> {
  for (const c of Object.values(mongoose.connection.collections))
    await c.deleteMany({});
  sentEmails.length = 0;
  resetThrottle();
}

interface CallOptions {
  body?: object;
  token?: string;
  cookie?: string;
  /** Set false to simulate a request without the CSRF headers. */
  csrf?: boolean;
  origin?: string;
}

/** A request the way our own front end sends it. */
export function call(method: Method, path: string, opts: CallOptions = {}) {
  const t = request(app)[method](path);
  if (opts.csrf !== false)
    t.set("Origin", opts.origin ?? ORIGIN).set("X-Requested-With", "tca-web");
  if (opts.token) t.set("Authorization", `Bearer ${opts.token}`);
  if (opts.cookie) t.set("Cookie", opts.cookie);
  if (opts.body) t.send(opts.body);
  return t;
}

/** "tca_rt=<value>" from a response, ready to send back as a Cookie header. */
export function refreshCookie(res: Response): string {
  const raw = res.headers["set-cookie"];
  const list: string[] = Array.isArray(raw) ? raw : raw ? [raw] : [];
  const found = list.find((c) => c.startsWith("tca_rt="));
  return found ? (found.split(";")[0] ?? "") : "";
}

export async function waitForEmail(
  to: string,
  subject: string,
): Promise<EmailMessage> {
  for (let i = 0; i < 150; i++) {
    const hit = [...sentEmails]
      .reverse()
      .find((m) => m.to === to && m.subject.includes(subject));
    if (hit) return hit;
    await new Promise((r) => setTimeout(r, 20));
  }
  throw new Error(`No email "${subject}" was sent to ${to}`);
}

export const tokenFrom = (m: EmailMessage): string =>
  /token=([A-Za-z0-9_-]+)/.exec(m.text ?? "")?.[1] ?? "";
export const codeFrom = (m: EmailMessage): string =>
  /\b(\d{6})\b/.exec(m.text ?? "")?.[1] ?? "";
