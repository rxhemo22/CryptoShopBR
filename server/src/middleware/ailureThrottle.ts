import { env } from "../config/env.js";

/**
 * Slows down and finally blocks repeated failed logins for one email from one IP.
 * In memory: fine for one server instance; it resets on restart.
 * Keyed by email AND ip, so an attacker cannot lock the real owner out from elsewhere.
 */
interface Entry {
  count: number;
  first: number;
}

const WINDOW_MS = 15 * 60 * 1000;
const FREE_TRIES = 3;
const LOCK_AT = 10;
const STEP_MS = env.NODE_ENV === "test" ? 0 : 700;
const MAX_DELAY_MS = 5000;
const store = new Map<string, Entry>();

function live(key: string): Entry | undefined {
  const e = store.get(key);
  if (!e) return undefined;
  if (Date.now() - e.first > WINDOW_MS) {
    store.delete(key);
    return undefined;
  }
  return e;
}

export function isLocked(key: string): boolean {
  return (live(key)?.count ?? 0) >= LOCK_AT;
}

export async function slowDown(key: string): Promise<void> {
  const count = live(key)?.count ?? 0;
  const ms = Math.min(
    Math.max(0, count - FREE_TRIES + 1) * STEP_MS,
    MAX_DELAY_MS,
  );
  if (ms > 0) await new Promise<void>((resolve) => setTimeout(resolve, ms));
}

export function recordFailure(key: string): void {
  if (store.size > 50_000) store.clear(); // memory guard against a flood of different keys
  const e = live(key);
  if (e) e.count++;
  else store.set(key, { count: 1, first: Date.now() });
}

export function clearFailures(key: string): void {
  store.delete(key);
}

export function resetThrottle(): void {
  store.clear();
}
