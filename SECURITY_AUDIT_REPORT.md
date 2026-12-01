# Security Audit Report — TCA Store

**Audit Date:** 2026-12-01  
**Runtime Environment:** Node.js `v22.13.0` | npm `10.9.2`  
**Project Root:** `C:\Users\owner\OneDrive\Desktop\store`

---

## 1. Initial vs. Final Vulnerability Summary

| Scope | Severity | Initial | Fixed | Remaining |
|---|---|---:|---:|---:|
| Frontend (`front/`, all deps) | Critical | 0 | 0 | 0 |
| Frontend (`front/`, all deps) | High | 0 | 0 | 0 |
| Frontend (`front/`, all deps) | Moderate | 5 | 5 | 0 |
| Frontend (`front/`, all deps) | Low | 0 | 0 | 0 |
| Frontend (`front/`, `--omit=dev`) | All | 0 | 0 | 0 |
| Backend (`server/`, all deps) | Critical | 0 | 0 | 0 |
| Backend (`server/`, all deps) | High | 1 | 1 | 0 |
| Backend (`server/`, all deps) | Moderate | 0 | 0 | 0 |
| Backend (`server/`, all deps) | Low | 0 | 0 | 0 |
| Backend (`server/`, `--omit=dev`) | All | 1 (High) | 1 | 0 |

---

## 2. Vulnerabilities Discovered & Fixed

### 2.1 Backend — Zod Memory Exhaustion (`GHSA-mrhx-c7xc-m3w5`, High)
- **Initial state:** `server/` used `zod@3.25.76` (`<4.6.6`), vulnerable to memory exhaustion when validating oversized constrained collections.
- **Fix:** Upgraded `zod` to `^4.6.7` (`4.6.7` installed) without `--force`, and migrated all seven validator modules (`admin.ts`, `auth.ts`, `common.ts`, `newsletter.ts`, `order.ts`, `product.ts`, `settings.ts`) to Zod 4 APIs (`{ error: ... }`, `code: "custom"`, string/array bounds) while preserving all validation rules, trimming, transforms, and error messages.
- **Verification:** `npm audit` and `npm audit --omit=dev` in `server/` report `0 vulnerabilities`. All 88 backend tests pass.

### 2.2 Frontend — `glob` & `minimatch` Transitive Dev Vulnerabilities (5 Moderate)
- **Initial state:** `@vue/test-utils@2.5.1` -> `js-beautify@2.0.3` -> `editorconfig@3.0.2` / `glob@13.0.7` -> `minimatch@10.2.6` introduced 5 moderate advisories (`GHSA-qxr8-q827-836c`, `GHSA-g3hv-75wg-m249`, `GHSA-c859-jr93-m5j4`). `npm audit fix` could not resolve them automatically because `js-beautify@2.0.3` pins `^13.0.6` and `^3.0.2`.
- **Fix:** Added a **scoped** `overrides` block in `front/package.json` targeting only `js-beautify`:
  - `editorconfig: ^4.0.2`
  - `glob: ^14.0.7`
  - `minimatch: ^11.0.10`
  Scoping to `js-beautify` leaves `eslint@9.39.5` (`minimatch@3.1.5`) untouched and avoids breaking ESLint.
- **Verification:** `npm audit` and `npm audit --omit=dev` in `front/` report `0 vulnerabilities`. Component mounting with `@vue/test-utils` verified via `AnnouncementBar.test.ts`.

---

## 3. Code & Application Security Improvements

1. **Payment Creation Validation & Idempotency (`server/src/routes/payments.ts`, `server/src/validators/order.ts`):**
   - Added Zod `paymentCreateSchema` validation on `POST /api/payments/create`.
   - Reuses an existing `paymentRef` if `POST /api/payments/create` is called multiple times for the same `awaiting_payment` order, preventing duplicate charge creation.
2. **Webhook Amount & Currency Verification (`server/src/services/payments/PaymentProvider.ts`, `server/src/services/orders.ts`, `server/src/routes/webhooks.ts`):**
   - Extended `WebhookVerifyResult` with optional `amountCents` and `currency`.
   - Updated `applyPaymentResult` to verify amount and currency against the stored `Order` when provided, rejecting mismatches (`400`) without marking the order paid.
3. **Product Search Query Bounding (`server/src/routes/products.ts`):**
   - Bounded `q` to 120 characters and 12 tokens, and `:slug` to 120 characters, preventing excessive CPU work on oversized query strings.
4. **Malformed JSON Error Handling (`server/src/middleware/errorHandler.ts`):**
   - Explicitly catches `SyntaxError` (HTTP 400) from `express.json()` and returns a clean `"Invalid JSON payload."` response.
5. **Dead Code Removal:**
   - Removed unused duplicate file `server/src/middleware/ailureThrottle.ts` (confirmed unreferenced).
6. **Node.js Engine Alignment (`front/package.json`, `server/package.json`, `.nvmrc`):**
   - Added/updated `engines` to `"^22.22.2 || ^24.15.0 || >=26.0.0"` and created `.nvmrc` (`22.22.2`).

---

## 4. Existing Security Controls Verified

- **Authentication & Sessions:** `bcryptjs` (cost 12 in production), short-lived `HS256` access tokens (`15m`, memory-only on client), `httpOnly` + `SameSite=Strict` + `Path=/api/auth` refresh cookies with rotation, reuse detection, and 30-day session family cap.
- **Authorization:** Single `requireAdmin` guard mounted on `/api/admin`; role and `emailVerifiedAt` verified from MongoDB on every request; separate `/api/auth/login` and `/api/auth/admin-login` doors preventing role enumeration.
- **CSRF & HTTP Security:** `helmet`, strict `ALLOWED_ORIGINS` CORS, `Origin`/`Referer` + `X-Requested-With: tca-web` CSRF protection, `express.json({ limit: "100kb" })`, per-route `express-rate-limit` + `failureThrottle`.
- **File Uploads:** `multer` memory storage (8 MB max, 1 file) + `sharp` (`limitInputPixels: 40_000_000`, format allowlist, WebP re-encoding stripping metadata).
- **Frontend:** Zero `v-html` / `innerHTML` / `eval` usage; zero `VITE_` secrets; `safeRedirect` & `safeImageSrc` protections; access token stored in memory only.

---

## 5. Testing & Verification Results

- **Frontend:** `npm audit` PASS (0 vulns), `npm audit --omit=dev` PASS (0 vulns), `type-check` PASS, `lint` PASS, `build` PASS, `test` PASS (2 files, 4 tests).
- **Backend:** `npm audit` PASS (0 vulns), `npm audit --omit=dev` PASS (0 vulns), `type-check` PASS, `build` PASS, `test` PASS (5 files, 88 tests).

---

## 6. Known Limitations

1. **Local Node.js Version (`v22.13.0`):** `abbrev@5.0.0` and `nopt@10.0.1` emit `EBADENGINE` warnings because they require `^22.22.2 || ^24.15.0 || >=26.0.0`. Upgrading the host Node.js runtime to `v22.22.2`+ or `v24.15.0`+ LTS is recommended.
2. **In-Memory Rate Limiting & Failure Throttle:** Rate limiters and `failureThrottle` use in-memory stores (appropriate for a single-instance deployment; would need Redis for multi-instance horizontal scaling).
3. **Mock Payment Provider:** Real cryptocurrency/card payment provider integration is intentionally abstracted behind `PaymentProvider` (`PAYMENT_PROVIDER=mock` is blocked in production unless `ALLOW_MOCK_PAYMENTS=true`).
4. **Product Catalog Pagination:** `GET /api/products` and `GET /api/admin/products` currently return full lists without cursor/page pagination (acceptable for small catalogs; add pagination before scaling to thousands of SKUs).
