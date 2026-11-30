import jwt from "jsonwebtoken";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { User } from "../src/models/User.js";
import { signAccessToken } from "../src/services/auth.js";
import { call, resetDb, startDb, stopDb, type Method } from "./helpers.js";

const ID = "507f1f77bcf86cd799439011";

/** Every admin route in the app. The guard is mounted once for /api/admin, so unknown paths are covered too. */
const ADMIN_ROUTES: [Method, string][] = [
  ["get", "/api/admin/products"],
  ["post", "/api/admin/products"],
  ["put", `/api/admin/products/${ID}`],
  ["patch", `/api/admin/products/${ID}/visible`],
  ["delete", `/api/admin/products/${ID}`],
  ["post", "/api/admin/images"],
  ["get", "/api/admin/settings"],
  ["put", "/api/admin/settings"],
  ["get", "/api/admin/orders"],
  ["patch", `/api/admin/orders/${ID}/status`],
  ["get", "/api/admin/customers"],
  ["get", "/api/admin/customers/export?email=a@example.com"],
  ["delete", "/api/admin/customers?email=a@example.com"],
  ["get", "/api/admin/discounts"],
  ["post", "/api/admin/discounts"],
  ["patch", `/api/admin/discounts/${ID}`],
  ["delete", `/api/admin/discounts/${ID}`],
  ["get", "/api/admin/route-that-does-not-exist-yet"],
];

let customerId = "";
let customerToken = "";
let adminToken = "";

beforeAll(startDb);
afterAll(stopDb);
beforeEach(async () => {
  await resetDb();
  const customer = await User.create({
    email: "customer@example.com",
    passwordHash: "x",
    role: "customer",
    emailVerifiedAt: new Date(),
  });
  const admin = await User.create({
    email: "admin@example.com",
    passwordHash: "x",
    role: "admin",
    emailVerifiedAt: new Date(),
  });
  customerId = String(customer._id);
  customerToken = signAccessToken(customerId, "customer");
  adminToken = signAccessToken(String(admin._id), "admin");
});

describe.each(ADMIN_ROUTES)("%s %s", (method, path) => {
  it("is 401 for anonymous visitors", async () => {
    expect((await call(method, path)).status).toBe(401);
  });

  it("is 401 for a garbage token", async () => {
    expect((await call(method, path, { token: "garbage" })).status).toBe(401);
  });

  it("is 403 for a logged-in customer", async () => {
    expect((await call(method, path, { token: customerToken })).status).toBe(
      403,
    );
  });
});

describe("admin guard details", () => {
  it("lets a real admin in", async () => {
    await call("get", "/api/admin/products", { token: adminToken }).expect(200);
  });

  it("reads the role from the database, not from the token", async () => {
    // A token that claims admin for a user who is only a customer.
    const forged = signAccessToken(customerId, "admin");
    expect(
      (await call("get", "/api/admin/products", { token: forged })).status,
    ).toBe(403);
  });

  it("rejects an old-style shared-password admin token", async () => {
    const legacy = jwt.sign({ role: "admin" }, process.env.JWT_SECRET ?? "", {
      algorithm: "HS256",
    });
    expect(
      (await call("get", "/api/admin/products", { token: legacy })).status,
    ).toBe(401);
  });

  it("stops working when the user is deleted", async () => {
    await User.deleteOne({ email: "admin@example.com" });
    expect(
      (await call("get", "/api/admin/products", { token: adminToken })).status,
    ).toBe(401);
  });

  it("rejects a customer-only area for anonymous visitors", async () => {
    expect((await call("get", "/api/account/export")).status).toBe(401);
  });
});
