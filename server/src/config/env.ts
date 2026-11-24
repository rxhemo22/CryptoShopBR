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

export const env = {
  NODE_ENV: NODE_ENV as "development" | "staging" | "production" | "test",
  PORT: Number.parseInt(optional("PORT", "3001"), 10),
  MONGODB_URI: required("MONGODB_URI"),
  JWT_SECRET: secret("JWT_SECRET", 32),
  ADMIN_PASSWORD: secret("ADMIN_PASSWORD", 10),
  TOKEN_EXPIRES_IN: optional("TOKEN_EXPIRES_IN", "12h"),
  /** One or more allowed browser origins, comma separated. */
  FRONTEND_URL: optional("FRONTEND_URL", "http://localhost:5173"),
  BACKEND_URL: optional("BACKEND_URL", "http://localhost:3001"),
  /** Set to 1 when running behind a reverse proxy (Nginx, Render, etc.). */
  TRUST_PROXY: Number.parseInt(optional("TRUST_PROXY", "0"), 10),
  APP_NAME: optional("APP_NAME", "Store API"),
  isProduction: NODE_ENV === "production",
};
