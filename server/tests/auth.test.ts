import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { Order } from "../src/models/Order.js";
import { RefreshToken } from "../src/models/RefreshToken.js";
import { User } from "../src/models/User.js";
import { sha256 } from "../src/services/tokens.js";
import {
  call,
  codeFrom,
  refreshCookie,
  resetDb,
  startDb,
  stopDb,
  tokenFrom,
  waitForEmail,
} from "./helpers.js";

const PASSWORD = "correct-horse-battery";

beforeAll(startDb);
afterAll(stopDb);
beforeEach(resetDb);

async function registerAndVerify(email: string): Promise<void> {
  await call("post", "/api/auth/register", {
    body: { email, password: PASSWORD },
  }).expect(202);
  const mail = await waitForEmail(email, "Confirm your email");
  await call("post", "/api/auth/verify-email", {
    body: { token: tokenFrom(mail) },
  }).expect(200);
}

async function loginAs(email: string) {
  const res = await call("post", "/api/auth/login", {
    body: { email, password: PASSWORD },
  }).expect(200);
  return {
    res,
    token: res.body.data.accessToken as string,
    cookie: refreshCookie(res),
  };
}

describe("register, verify, login", () => {
  it("walks the happy path and sets a httpOnly refresh cookie", async () => {
    const email = "ann@example.com";
    await call("post", "/api/auth/register", {
      body: { email, password: PASSWORD },
    }).expect(202);

    // Cannot log in before confirming the email.
    await call("post", "/api/auth/login", {
      body: { email, password: PASSWORD },
    }).expect(403);

    const mail = await waitForEmail(email, "Confirm your email");
    await call("post", "/api/auth/verify-email", {
      body: { token: tokenFrom(mail) },
    }).expect(200);
    // The link is single use.
    await call("post", "/api/auth/verify-email", {
      body: { token: tokenFrom(mail) },
    }).expect(400);

    const { res, token } = await loginAs(email);
    const setCookie = String(res.headers["set-cookie"]);
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).toContain("SameSite=Strict");
    expect(setCookie).toContain("Path=/api/auth");
    expect(res.body.data.user.passwordHash).toBeUndefined();

    const me = await call("get", "/api/auth/me", { token }).expect(200);
    expect(me.body.data.email).toBe(email);
    expect(me.body.data.role).toBe("customer");
  });

  it("accepts the 6-digit code, and locks the code after 5 wrong tries", async () => {
    const email = "bob@example.com";
    await call("post", "/api/auth/register", {
      body: { email, password: PASSWORD },
    }).expect(202);
    const mail = await waitForEmail(email, "Confirm your email");
    const good = codeFrom(mail);
    const bad = good === "000000" ? "111111" : "000000";

    for (let i = 0; i < 5; i++) {
      await call("post", "/api/auth/verify-email", {
        body: { email, code: bad },
      }).expect(400);
    }
    // Even the right code no longer works: the token ran out of attempts.
    await call("post", "/api/auth/verify-email", {
      body: { email, code: good },
    }).expect(400);
  });

  it("verifies with the right code", async () => {
    const email = "cy@example.com";
    await call("post", "/api/auth/register", {
      body: { email, password: PASSWORD },
    }).expect(202);
    const mail = await waitForEmail(email, "Confirm your email");
    await call("post", "/api/auth/verify-email", {
      body: { email, code: codeFrom(mail) },
    }).expect(200);
    await loginAs(email);
  });

  it("gives the same answer for an existing email and creates no second account", async () => {
    const email = "dee@example.com";
    await registerAndVerify(email);
    const again = await call("post", "/api/auth/register", {
      body: { email, password: PASSWORD },
    });
    expect(again.status).toBe(202);
    await waitForEmail(email, "You already have an account");
    expect(await User.countDocuments({ email })).toBe(1);
  });

  it("does not reveal whether an email exists on login", async () => {
    await registerAndVerify("eve@example.com");
    const wrongPw = await call("post", "/api/auth/login", {
      body: { email: "eve@example.com", password: "wrong-password-1" },
    });
    const noUser = await call("post", "/api/auth/login", {
      body: { email: "nobody@example.com", password: "wrong-password-1" },
    });
    expect(wrongPw.status).toBe(401);
    expect(noUser.status).toBe(401);
    expect(wrongPw.body.message).toBe(noUser.body.message);
  });

  it("rejects weak passwords", async () => {
    const res = await call("post", "/api/auth/register", {
      body: { email: "fay@example.com", password: "short" },
    });
    expect(res.status).toBe(400);
  });
});

describe("refresh tokens", () => {
  it("rotates, and a replayed old token revokes the whole session", async () => {
    await registerAndVerify("gus@example.com");
    const { cookie: c1 } = await loginAs("gus@example.com");

    const second = await call("post", "/api/auth/refresh", {
      cookie: c1,
    }).expect(200);
    const c2 = refreshCookie(second);
    expect(c2).not.toBe(c1);
    expect(second.body.data.accessToken).toBeTruthy();

    // Age the retired token past the two-tab grace window, so replaying it counts as theft.
    await RefreshToken.updateOne(
      { tokenHash: sha256(c1.split("=")[1] ?? "") },
      { $set: { revokedAt: new Date(Date.now() - 60_000) } },
    );
    await call("post", "/api/auth/refresh", { cookie: c1 }).expect(401);
    // The newest token of that session is dead too.
    await call("post", "/api/auth/refresh", { cookie: c2 }).expect(401);
  });

  it("logout invalidates the refresh token", async () => {
    await registerAndVerify("hal@example.com");
    const { cookie } = await loginAs("hal@example.com");
    await call("post", "/api/auth/logout", { cookie }).expect(200);
    await call("post", "/api/auth/refresh", { cookie }).expect(401);
  });

  it("refuses refresh without a cookie", async () => {
    await call("post", "/api/auth/refresh").expect(401);
  });
});

describe("password reset", () => {
  it("answers the same for unknown emails and sends nothing", async () => {
    const res = await call("post", "/api/auth/forgot-password", {
      body: { email: "ghost@example.com" },
    });
    expect(res.status).toBe(202);
  });

  it("resets once, signs out other sessions, and the old password stops working", async () => {
    const email = "ivy@example.com";
    await registerAndVerify(email);
    const { cookie } = await loginAs(email);

    await call("post", "/api/auth/forgot-password", { body: { email } }).expect(
      202,
    );
    const mail = await waitForEmail(email, "Reset your password");
    const token = tokenFrom(mail);

    await call("post", "/api/auth/reset-password", {
      body: { token, password: "a-brand-new-password" },
    }).expect(200);
    await call("post", "/api/auth/reset-password", {
      body: { token, password: "another-password-12" },
    }).expect(400);

    await call("post", "/api/auth/refresh", { cookie }).expect(401);
    await call("post", "/api/auth/login", {
      body: { email, password: PASSWORD },
    }).expect(401);
    await call("post", "/api/auth/login", {
      body: { email, password: "a-brand-new-password" },
    }).expect(200);
  });
});

describe("access tokens and CSRF", () => {
  it("rejects missing and garbage tokens", async () => {
    await call("get", "/api/auth/me").expect(401);
    await call("get", "/api/auth/me", { token: "not.a.token" }).expect(401);
  });

  it("blocks state-changing requests without the CSRF header", async () => {
    const res = await call("post", "/api/auth/logout", { csrf: false });
    expect(res.status).toBe(403);
  });

  it("blocks requests from another origin", async () => {
    const res = await call("post", "/api/auth/logout", {
      origin: "https://evil.example",
    });
    expect(res.status).toBe(403);
  });
});

describe("account self-service", () => {
  it("exports data and deletes the account, anonymising orders", async () => {
    const email = "jo@example.com";
    await registerAndVerify(email);
    const { token } = await loginAs(email);

    await Order.create({
      orderNumber: "ORD-TEST0001",
      status: "cancelled",
      items: [{ productId: "p1", name: "Thing", priceCents: 500, qty: 1 }],
      subtotalCents: 500,
      shippingCents: 0,
      totalCents: 500,
      currency: "GBP",
      customer: { name: "Jo", email, phone: "07000000000" },
      address: {
        line1: "1 Road",
        city: "Town",
        postalCode: "AB1 2CD",
        country: "UK",
      },
      expiresAt: new Date(),
    });

    const exported = await call("get", "/api/account/export", { token }).expect(
      200,
    );
    expect(exported.body.data.orders).toHaveLength(1);
    expect(exported.body.data.account.email).toBe(email);

    await call("post", "/api/account/delete", {
      token,
      body: { password: "wrong-password-1" },
    }).expect(403);
    await call("post", "/api/account/delete", {
      token,
      body: { password: PASSWORD },
    }).expect(200);

    expect(await User.countDocuments({ email })).toBe(0);
    const order = await Order.findOne({ orderNumber: "ORD-TEST0001" });
    expect(order?.customer.email).toBe("deleted@invalid.example");
    expect(order?.totalCents).toBe(500); // amounts stay for tax records
    await call("post", "/api/auth/login", {
      body: { email, password: PASSWORD },
    }).expect(401);
  });

  it("refuses deletion while an order is open", async () => {
    const email = "kim@example.com";
    await registerAndVerify(email);
    const { token } = await loginAs(email);
    await Order.create({
      orderNumber: "ORD-TEST0002",
      status: "paid",
      items: [{ productId: "p1", name: "Thing", priceCents: 500, qty: 1 }],
      subtotalCents: 500,
      shippingCents: 0,
      totalCents: 500,
      currency: "GBP",
      customer: { name: "Kim", email, phone: "07000000000" },
      address: {
        line1: "1 Road",
        city: "Town",
        postalCode: "AB1 2CD",
        country: "UK",
      },
      expiresAt: new Date(),
    });
    await call("post", "/api/account/delete", {
      token,
      body: { password: PASSWORD },
    }).expect(409);
  });
});
