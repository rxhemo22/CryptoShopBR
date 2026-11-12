import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from server root
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

function optionalEnv(key: string, defaultValue: string): string {
  const value = process.env[key];
  if (!value && process.env.NODE_ENV === 'development') {
    console.warn(`[env] Optional env var "${key}" not set, using default: "${defaultValue}"`);
  }
  return value ?? defaultValue;
}

function optionalWarn(key: string): string | undefined {
  const value = process.env[key];
  if (!value && process.env.NODE_ENV === 'development') {
    console.warn(`[env] Optional env var "${key}" is not set — related feature will be disabled`);
  }
  return value;
}

// Validate NODE_ENV early
const NODE_ENV = process.env.NODE_ENV ?? 'development';
if (!['development', 'staging', 'production', 'test'].includes(NODE_ENV)) {
  throw new Error(`Invalid NODE_ENV: "${NODE_ENV}"`);
}

export const env = {
  // Core
  NODE_ENV: NODE_ENV as 'development' | 'staging' | 'production' | 'test',
  PORT: parseInt(optionalEnv('PORT', '3001'), 10),

  // Database
  MONGODB_URI: requireEnv('MONGODB_URI'),

  // JWT
  JWT_SECRET: requireEnv('JWT_SECRET'),
  JWT_REFRESH_SECRET: requireEnv('JWT_REFRESH_SECRET'),
  JWT_EXPIRES_IN: optionalEnv('JWT_EXPIRES_IN', '15m'),
  JWT_REFRESH_EXPIRES_IN: optionalEnv('JWT_REFRESH_EXPIRES_IN', '7d'),

  // URLs
  FRONTEND_URL: optionalEnv('FRONTEND_URL', 'http://localhost:5173'),
  BACKEND_URL: optionalEnv('BACKEND_URL', 'http://localhost:3001'),

  // Crypto payments (optional)
  COINBASE_COMMERCE_API_KEY: optionalWarn('COINBASE_COMMERCE_API_KEY'),
  COINBASE_COMMERCE_WEBHOOK_SECRET: optionalWarn('COINBASE_COMMERCE_WEBHOOK_SECRET'),

  // Email (optional)
  RESEND_API_KEY: optionalWarn('RESEND_API_KEY'),
  EMAIL_FROM: optionalEnv('EMAIL_FROM', 'noreply@cryptothreads.com'),
  SMTP_HOST: optionalWarn('SMTP_HOST'),
  SMTP_PORT: process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT, 10) : 587,
  SMTP_USER: optionalWarn('SMTP_USER'),
  SMTP_PASS: optionalWarn('SMTP_PASS'),

  // Storage (optional)
  CLOUDINARY_CLOUD_NAME: optionalWarn('CLOUDINARY_CLOUD_NAME'),
  CLOUDINARY_API_KEY: optionalWarn('CLOUDINARY_API_KEY'),
  CLOUDINARY_API_SECRET: optionalWarn('CLOUDINARY_API_SECRET'),

  // Redis (optional)
  REDIS_URL: optionalEnv('REDIS_URL', 'redis://localhost:6379'),

  // Logging
  LOG_LEVEL: optionalEnv('LOG_LEVEL', NODE_ENV === 'production' ? 'warn' : 'debug'),

  // App
  APP_NAME: optionalEnv('APP_NAME', 'CryptoThreads'),

  get isProduction() {
    return this.NODE_ENV === 'production';
  },
  get isDevelopment() {
    return this.NODE_ENV === 'development';
  },
  get isTest() {
    return this.NODE_ENV === 'test';
  },
} as const;
