# Project Audit Report — TCA Store

**Audit Date:** 2026-12-01  
**Scope:** Full-stack audit of `front/` (Vue 3 + TypeScript + Vite) and `server/` (Express 5 + TypeScript + MongoDB/Mongoose + Zod 4)

---

## 1. Biggest Problems Discovered & Resolved (Prioritized)

| Priority | Category | Problem | Affected Files | Resolution |
|---|---|---|---|---|
| **P0** | Security / Dependencies | `zod@3.25.76` had High advisory `GHSA-mrhx-c7xc-m3w5` (memory exhaustion on oversized constrained collections) | `server/package.json`, `server/src/validators/*.ts` | Upgraded to `zod@4.6.7` and migrated all 7 validator modules cleanly. |
| **P1** | UI/UX & Responsive | Auth & Order Tracking pages rendered inside a narrow `.container.page` box, making the photo and card small and unbalanced | `front/src/App.vue`, `front/src/components/layout/AuthLayout.vue`, `front/src/views/OrderView.vue`, `LoginView.vue`, `AdminLoginView.vue`, `RegisterView.vue` | Made auth/track pages full-bleed split screens (`calc(100svh - 73px)`), added `/track.jpg` to `/order`, and stacked cleanly on mobile/tablet (`<= 900px`). |
| **P1** | Performance / Assets | `home.png` was **5.6 MB** and `login.jpg` was **2.07 MB** (a PNG saved with `.jpg` extension) | `front/public/home.png`, `front/public/login.jpg`, `front/src/components/layout/HeroSection.vue` | Converted `home.png` to `home.webp` (`592 KB`, -89.4%) and re-encoded `login.jpg` as progressive JPEG (`121 KB`, -94.2%). |
| **P1** | Security / Payments | `POST /api/payments/create` lacked Zod validation and idempotency; webhooks did not verify amount/currency | `server/src/routes/payments.ts`, `server/src/validators/order.ts`, `server/src/services/orders.ts`, `server/src/services/payments/PaymentProvider.ts` | Added `paymentCreateSchema`, charge reuse idempotency, and amount/currency verification in `applyPaymentResult`. |
| **P1** | Ecommerce UX & Mobile | `ProductDetailView.vue` lacked a quantity selector and image fallback; `CartView.vue` `.line` grid squeezed at `320px–375px` | `front/src/views/ProductDetailView.vue`, `front/src/views/CartView.vue`, `front/src/styles/base.css` | Added bounded quantity selector (`-`/`+`) and fallback icon; stacked `.qty` cleanly below `520px`. |
| **P2** | Security / DevDeps | `front/` had 5 moderate vulnerabilities in `glob`/`minimatch` via `@vue/test-utils` -> `js-beautify` | `front/package.json` | Added scoped `overrides` under `js-beautify`, achieving `0` audit vulnerabilities without breaking `eslint`. |
| **P2** | Codebase Cleanup | 22 empty (0-byte) `.vue` stub files and 1 unused duplicate middleware (`ailureThrottle.ts`) cluttered the repo | `front/src/components/**`, `front/src/views/**`, `server/src/middleware/ailureThrottle.ts` | Verified unreferenced / 0-byte and removed all 23 dead files. |
| **P2** | Auth Consistency | `VerifyEmailView`, `ForgotPasswordView`, `ResetPasswordView` used bare cards; unauth admin redirects went to `/login` or `/admin` | `front/src/views/account/*.vue`, `front/src/views/Admin*.vue` | Wrapped all auth views in `AuthLayout`; pointed admin unauth links directly to `/admin/login`. |
| **P2** | Backend Performance | `GET /api/products` had no query string length limit and no optional pagination | `server/src/routes/products.ts` | Bounded `q` to 120 chars / 12 tokens and added backward-compatible `page`/`limit` slicing. |
| **P3** | Error Handling | Malformed JSON bodies fell through to generic error handling | `server/src/middleware/errorHandler.ts` | Added explicit `SyntaxError` (HTTP 400) handling returning `"Invalid JSON payload."`. |

---

## 2. Remaining Issues / Limitations

1. **Local Node.js Version (`v22.13.0`):** `abbrev@5.0.0` and `nopt@10.0.1` require `^22.22.2 || ^24.15.0 || >=26.0.0`; upgrading local Node.js to `22.22.2+` LTS eliminates `EBADENGINE` warnings.
2. **Product Variants (Sizes/Colors):** The current schema supports flat products (no per-size/color SKU matrix). This is an intentional scope boundary of the existing data model.
3. **Real Payment Driver:** `PAYMENT_PROVIDER=mock` is safely disabled in production; a real provider driver must be implemented before live checkout.
4. **Live Browser / Visual Inspection:** Verified via static analysis, `vite build`, `vitest`, `@vue/test-utils` + `jsdom`, and `sharp` image inspection; no headless browser screenshot session was launched in this run.
