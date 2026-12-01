# Project Handover — TCA Store

## 1. Runtime Requirements

- **Node.js:** `v22.22.2` LTS or higher (`^22.22.2 || ^24.15.0 || >=26.0.0` — see `.nvmrc`)
- **npm:** `>=10.9.0` (tested on `10.9.2`)
- **Database:** MongoDB (local or MongoDB Atlas)

### Upgrading Local Node.js (Windows PowerShell)
If your machine is on `v22.13.0` (which triggers `EBADENGINE` warnings for `abbrev` / `nopt`), upgrade to Node `v22.22.2`+ LTS using either `winget` or `nvm-windows`:
```powershell
winget upgrade OpenJS.NodeJS.LTS
# or with nvm-windows:
nvm install 22.22.2
nvm use 22.22.2
node -v
```

---

## 2. Installation

Run clean installs from the committed lockfiles:
```powershell
cd front
npm ci

cd ..\server
npm ci
```

---

## 3. Available Commands

### Frontend (`front/`)
- **Development server:** `npm run dev` (http://localhost:5173, proxies `/api` to `http://localhost:3001`)
- **Type-check:** `npm run type-check`
- **Lint:** `npm run lint`
- **Production build:** `npm run build`
- **Tests:** `npm test`
- **Security audit:** `npm audit` and `npm audit --omit=dev`

### Backend (`server/`)
- **Development server:** `npm run dev`
- **Type-check:** `npm run type-check`
- **Production build:** `npm run build`
- **Start production server:** `npm start`
- **Tests:** `npm test`
- **Seed admin user:** `npm run seed-admin`
- **Reset admin password:** `npm run reset-admin-password`
- **Security audit:** `npm audit` and `npm audit --omit=dev`

---

## 4. Required Environment Variables (`server/.env`)

*(Refer to `server/.env.example` for template format; never commit real `.env` files.)*

- `NODE_ENV` (`development` | `staging` | `production` | `test`)
- `PORT` (default `3001`)
- `MONGODB_URI` (required MongoDB connection string)
- `JWT_SECRET` (required, minimum 32 characters, non-placeholder)
- `FRONTEND_URL` (comma-separated allowed browser origins; first is used for email links)
- `BACKEND_URL` (public backend URL)
- `TRUST_PROXY` (`1` behind Render/Nginx reverse proxy, `0` locally)
- `APP_NAME`
- `REGISTRATION_ENABLED` (`true` | `false`)
- `PAYMENT_PROVIDER` (`mock` in dev/staging; real provider driver required for production)
- `ALLOW_MOCK_PAYMENTS` (`false` in production)
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` (all required if `SMTP_HOST` is set)
- `LOG_LEVEL` (`debug` | `info` | `warn` | `error`)
- `ADMIN_EMAIL`, `ADMIN_PASSWORD` (used by `npm run seed-admin` / `npm run reset-admin-password`)

---

## 5. Remaining Manual Tasks Before Production

1. Upgrade the local/CI Node.js version to `v22.22.2`+ LTS (or `v24.15.0`+ LTS).
2. Configure production SMTP credentials (`SMTP_*` and `EMAIL_FROM`) so verification and password-reset emails are delivered.
3. Implement and configure a real `PaymentProvider` driver (replacing `mock` before setting `NODE_ENV=production`).
4. Review legal pages (`/privacy`, `/terms`, `/shipping-returns`) with a solicitor.
5. Verify production `.env` secrets (`JWT_SECRET`, `MONGODB_URI`, `FRONTEND_URL`, `TRUST_PROXY=1`) in your hosting provider (Render).
