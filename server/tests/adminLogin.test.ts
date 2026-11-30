import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { User } from "../src/models/User.js";
import { hashPassword } from "../src/services/accounts.js";
import { call, refreshCookie, resetDb, startDb, stopDb } from "./helpers.js";

const PASSWORD = "a-long-test-passphrase";

beforeAll(startDb);
afterAll(stopDb);
beforeEach(async () => {
  await resetDb();
  const passwordHash = await hashPassword(PASSWORD);
  await User.create({
    email: "boss@example.com",
    passwordHash,
    role: "admin",
    emailVerifiedAt: new Date(),
  });
  await User.create({
    email: "shopper@example.com",
    passwordHash,
    role: "customer",
    emailVerifiedAt: new Date(),
  });
});

describe("separate admin and customer login doors", () => {
  it("lets the admin in through the admin door and the session refreshes", async () => {
    const res = await call("post", "/api/auth/admin-login", {
      body: { email: "boss@example.com", password: PASSWORD },
    }).expect(200);
    expect(res.body.data.user.role).toBe("admin");
    await call("get", "/api/admin/products", {
      token: res.body.data.accessToken as string,
    }).expect(200);
    await call("post", "/api/auth/refresh", {
      cookie: refreshCookie(res),
    }).expect(200);
  });

  it("refuses an admin on the customer door, with the ordinary wrong-password answer", async () => {
    const res = await call("post", "/api/auth/login", {
      body: { email: "boss@example.com", password: PASSWORD },
    });
    expect(res.status).toBe(401);
    expect(res.body.message).toBe("Incorrect email or password.");
    expect(res.headers["set-cookie"]).toBeUndefined();
  });

  it("refuses a customer on the admin door", async () => {
    const res = await call("post", "/api/auth/admin-login", {
      body: { email: "shopper@example.com", password: PASSWORD },
    });
    expect(res.status).toBe(401);
    expect(res.body.message).toBe("Incorrect email or password.");
  });

  it("still lets customers in through the customer door", async () => {
    await call("post", "/api/auth/login", {
      body: { email: "shopper@example.com", password: PASSWORD },
    }).expect(200);
  });

  it("refuses a wrong admin password", async () => {
    await call("post", "/api/auth/admin-login", {
      body: { email: "boss@example.com", password: "wrong-password-123" },
    }).expect(401);
  });
});
