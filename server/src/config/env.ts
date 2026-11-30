import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

function optional(key: string, fallback: string): string {
  const value = process.env[key]?.trim();
  return value ? value : fallback;
}

function required(key: string): string {
  const value = process.env[key]?.trim();
  if (!value) throw new Error(`Missing required environment variable: ${key}`);
  return value;
}

function secret(key: string, minLength: number): string {
  const value = required(key);
  if (value.length < minLength) {
    throw new Error(`${key} must be at least ${minLength} characters long.`);
  }
  if (/^your_|replace_this|changeme|paste-/i.test(value)) {
    throw new Error(
      `${key} still has a placeholder value. Set a real one in server/.env`,
    );
  }
  return value;
}

const NODE_ENV = optional("NODE_ENV", "development");
if (!["development", "staging", "production", "test"].includes(NODE_ENV)) {
  throw new Error(`Invalid NODE_ENV: "${NODE_ENV}"`);
}

const FRONTEND_URL = optional("FRONTEND_URL", "http://localhost:5173");
const ALLOWED_ORIGINS = FRONTEND_URL.split(",")
  .map((s) => s.trim().replace(/\/$/, ""))
  .filter(Boolean);

const SMTP_HOST = optional("SMTP_HOST", "");
if (SMTP_HOST) {
  // Half-configured SMTP would fail silently at the first email, so fail at startup instead.
  required("SMTP_USER");
  required("SMTP_PASS");
  required("EMAIL_FROM");
}

export const env = {
  NODE_ENV: NODE_ENV as "development" | "staging" | "production" | "test",
  PORT: Number.parseInt(optional("PORT", "3001"), 10),
  MONGODB_URI: required("MONGODB_URI"),
  JWT_SECRET: secret("JWT_SECRET", 32),
  /** One or more allowed browser origins, comma separated. */
  FRONTEND_URL,
  ALLOWED_ORIGINS,
  /** First origin: used to build links in emails. */
  PUBLIC_URL: ALLOWED_ORIGINS[0] ?? "http://localhost:5173",
  BACKEND_URL: optional("BACKEND_URL", "http://localhost:3001"),
  /** Set to 1 when running behind a reverse proxy (Nginx, Render, etc.). */
  TRUST_PROXY: Number.parseInt(optional("TRUST_PROXY", "0"), 10),
  APP_NAME: optional("APP_NAME", "Store API"),
  REGISTRATION_ENABLED: optional("REGISTRATION_ENABLED", "true") === "true",
  SMTP_HOST,
  SMTP_PORT: Number.parseInt(optional("SMTP_PORT", "587"), 10),
  SMTP_SECURE: optional("SMTP_SECURE", "false") === "true",
  SMTP_USER: optional("SMTP_USER", ""),
  SMTP_PASS: optional("SMTP_PASS", ""),
  EMAIL_FROM: optional("EMAIL_FROM", ""),
  isProduction: NODE_ENV === "production",
};
