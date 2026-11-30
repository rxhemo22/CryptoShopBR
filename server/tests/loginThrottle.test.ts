import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  call,
  resetDb,
  startDb,
  stopDb,
  tokenFrom,
  waitForEmail,
} from "./helpers.js";

// Own file: the per-IP rate limiter keeps its counters for the life of the module.
beforeAll(startDb);
afterAll(stopDb);
beforeEach(resetDb);

describe("repeated failed logins", () => {
  it("stops answering after too many failures", async () => {
    const email = "lee@example.com";
    await call("post", "/api/auth/register", {
      body: { email, password: "correct-horse-battery" },
    }).expect(202);
    const mail = await waitForEmail(email, "Confirm your email");
    await call("post", "/api/auth/verify-email", {
      body: { token: tokenFrom(mail) },
    }).expect(200);

    for (let i = 0; i < 10; i++) {
      await call("post", "/api/auth/login", {
        body: { email, password: "wrong-password-1" },
      }).expect(401);
    }
    const blocked = await call("post", "/api/auth/login", {
      body: { email, password: "correct-horse-battery" },
    });
    expect(blocked.status).toBe(429); // even the right password waits
  });
});
