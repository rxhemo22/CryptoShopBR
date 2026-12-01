# Technical Handover — TCA Store

## 1. Architecture Overview
- **Frontend (`front/`):** Vue 3.5 + TypeScript + Vite 6 + Vue Router 4 + Vitest + Vue Test Utils. Uses reactive composition stores (`src/data/`) and centralized fetch client (`src/api/client.ts`) with automatic CSRF header (`X-Requested-With: tca-web`), in-memory access token, and single-flight refresh token rotation.
- **Backend (`server/`):** Node.js + Express 5 + TypeScript + MongoDB/Mongoose 9 + Zod 4 + JWT + bcryptjs + Sharp + Nodemailer.

## 2. Important Modules
- **Frontend:**
  - `src/App.vue` & `src/router/index.ts` — App shell, full-bleed vs container routing, auth/admin route guards.
  - `src/components/layout/AuthLayout.vue` — Full-page split layout for Login, Admin Login, Register, Verify, Reset, and Order Tracking.
  - `src/styles/{tokens,base,home,polish,theme}.css` — Cannabis/emerald design system with dark frame & light hemp shop zone.
- **Backend:**
  - `src/app.ts` — Security middleware (`helmet`, `cors`, `csrfProtection`, `globalLimiter`, `requireAdmin` guard on `/api/admin`).
  - `src/validators/*.ts` — Zod 4 schemas for auth, orders, payments, products, discounts, settings, newsletter.
  - `src/services/{accounts,orders,pricing,images,notifications}.ts` & `src/services/payments/` — Business logic, atomic stock reservation, idempotent order/payment handling.

## 3. Commands

### Frontend (`front/`)
```powershell
npm ci
npm run dev          # http://localhost:5173 (proxies /api -> localhost:3001)
npm run type-check   # vue-tsc --noEmit
npm run lint         # eslint .
npm run build        # vue-tsc --noEmit && vite build
npm test             # vitest run
npm audit            # dependency audit
```

### Backend (`server/`)
```powershell
npm ci
npm run dev          # tsx watch src/server.ts (port 3001)
npm run type-check   # tsc --noEmit && tsc -p tsconfig.test.json
npm run build        # tsc
npm test             # vitest run (requires local loopback socket access)
npm audit            # dependency audit
```

## 4. Remaining Manual Configuration
- Upgrade local/CI Node.js to `v22.22.2+` LTS (`.nvmrc` included).
- Implement a production `PaymentProvider` driver (replacing `mock`).
- Set production SMTP credentials (`SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`) and `JWT_SECRET` / `MONGODB_URI` in Render.
