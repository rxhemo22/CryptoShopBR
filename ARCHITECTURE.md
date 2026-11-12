# 🏗️ CryptoThreads — Architecture Document

## Table of Contents
1. [Technology Stack](#1-technology-stack)
2. [Folder Structure](#2-folder-structure)
3. [Frontend/Backend Communication](#3-frontendbackend-communication)
4. [Database Design](#4-database-design)
5. [Authentication](#5-authentication)
6. [Payment Lifecycle](#6-payment-lifecycle)
7. [Order Lifecycle](#7-order-lifecycle)
8. [Inventory Lifecycle](#8-inventory-lifecycle)
9. [Background Job Architecture](#9-background-job-architecture)
10. [External Integrations](#10-external-integrations)
11. [Deployment Architecture](#11-deployment-architecture)

---

## 1. Technology Stack

### Frontend
- **Vue 3** (Composition API, `<script setup>`) — reactive UI
- **Vite** — instant HMR, optimized production builds
- **TypeScript** — end-to-end type safety
- **Vue Router 4** — hash/history routing with navigation guards
- **Pinia** — composable state management stores
- **Axios** — HTTP client with request/response interceptors
- **VueUse** — composable utilities (useStorage, useIntersectionObserver, etc.)
- **date-fns** — lightweight date formatting

### Backend
- **Node.js 22** — LTS runtime
- **Express 4** — minimal, composable web framework
- **TypeScript** — strict compilation with NodeNext module resolution
- **MongoDB 7** — document store; schema flexibility for product variants
- **Mongoose 8** — ODM with schema validation, virtuals, hooks
- **Redis** — caching layer + Bull job queue backing store
- **Bull** — reliable Redis-backed job queues for async tasks

### Infrastructure & Services
- **Coinbase Commerce** — hosted crypto checkout, webhook-driven
- **Cloudinary** — image CDN, on-the-fly transforms
- **Resend** — transactional email API
- **Redis Cloud / Upstash** — managed Redis

---

## 2. Folder Structure

```
store/
├── front/                       # Vue 3 SPA
│   ├── src/
│   │   ├── api/
│   │   │   └── client.ts        # Axios instance + interceptors
│   │   ├── stores/
│   │   │   ├── auth.ts          # Auth state (user, tokens)
│   │   │   ├── cart.ts          # Cart state
│   │   │   └── ui.ts            # Toast, loading overlay
│   │   ├── router/
│   │   │   └── index.ts         # All routes + navigation guards
│   │   ├── views/               # Route-level page components
│   │   ├── components/          # Shared UI components
│   │   ├── types/
│   │   │   ├── models.ts        # Domain model interfaces
│   │   │   └── api.ts           # API response shapes
│   │   └── utils/
│   │       └── format.ts        # Currency, date, status formatters
│
├── server/
│   ├── src/
│   │   ├── config/
│   │   │   ├── env.ts           # Validated env config object
│   │   │   ├── database.ts      # Mongoose connect + retry logic
│   │   │   └── logger.ts        # Winston logger instance
│   │   ├── controllers/         # Thin handlers — delegate to services
│   │   ├── middleware/
│   │   │   ├── auth.ts          # JWT verification
│   │   │   ├── admin.ts         # Role guard
│   │   │   ├── validate.ts      # Zod body validation
│   │   │   ├── rateLimiter.ts   # express-rate-limit configs
│   │   │   └── errorHandler.ts  # Global error handler
│   │   ├── models/              # Mongoose schemas + models
│   │   ├── routes/              # Express Router definitions
│   │   ├── services/            # Business logic layer
│   │   ├── jobs/                # Bull queue definitions + processors
│   │   ├── validators/          # Zod schemas for each domain
│   │   ├── utils/
│   │   │   ├── money.ts         # Integer cent arithmetic
│   │   │   ├── response.ts      # Uniform API response helpers
│   │   │   ├── pagination.ts    # Page/limit/skip helpers
│   │   │   └── slugify.ts       # URL slug generation
│   │   ├── types/
│   │   │   └── express.d.ts     # Augmented Request type
│   │   ├── app.ts               # Express app factory
│   │   └── server.ts            # Entry point; DB connect + listen
│
├── docs/                        # Additional documentation
├── scripts/
│   └── dev.ps1                  # Launch both servers
```

---

## 3. Frontend/Backend Communication

All communication is **REST over HTTP/HTTPS**. The Vite dev server proxies `/api/*` to `http://localhost:3001` to avoid CORS issues in development.

### Request Flow

```
Browser → Vite Proxy → Express Router → Middleware → Controller → Service → MongoDB
                                      ↘ auth.ts (JWT verify)
                                      ↘ validate.ts (Zod schema)
                                      ↘ rateLimiter.ts
```

### Response Envelope

All API responses follow a uniform envelope:

```json
// Success
{
  "success": true,
  "data": { ... },
  "message": "Optional message"
}

// Paginated
{
  "success": true,
  "data": [...],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 150,
    "totalPages": 8,
    "hasNext": true,
    "hasPrev": false
  }
}

// Error
{
  "success": false,
  "message": "Human-readable error",
  "errors": [ { "field": "email", "message": "Invalid email" } ]
}
```

### Authentication Headers

- **Access token**: sent as `Authorization: Bearer <token>` header
- **Refresh token**: sent/received as `HttpOnly; SameSite=Strict` cookie

---

## 4. Database Design

### MongoDB Collections

#### `users`
```
_id, email (unique), passwordHash, firstName, lastName,
role: 'customer'|'admin', isEmailVerified, emailVerificationToken,
passwordResetToken, passwordResetExpiry, addresses[],
createdAt, updatedAt
```

#### `products`
```
_id, slug (unique), name, description, richDescription,
category (ref), tags[], images[{ url, publicId, alt }],
variants[{ sku, size, color, price(cents), stock, weight }],
basePrice(cents), compareAtPrice(cents), isActive, isFeatured,
metadata{ title, description }, createdAt, updatedAt
```

#### `categories`
```
_id, slug (unique), name, description, image, parent (ref),
isActive, sortOrder, createdAt, updatedAt
```

#### `carts`
```
_id, userId (ref, optional), sessionId, items[{
  productId (ref), variantSku, name, image,
  price(cents), quantity
}], expiresAt, createdAt, updatedAt
```

#### `orders`
```
_id, orderNumber (unique nanoid), userId (ref), guestEmail,
status: 'pending'|'payment_pending'|'paid'|'processing'|'shipped'|'delivered'|'cancelled'|'refunded',
items[{ productId, variantSku, name, image, price(cents), quantity }],
subtotal(cents), shippingCost(cents), tax(cents), total(cents),
shippingAddress{}, billingAddress{}, trackingNumber, carrier,
paymentId (ref), notes, createdAt, updatedAt
```

#### `payments`
```
_id, orderId (ref), chargeId (Coinbase), hostedUrl, expiresAt,
status: 'new'|'pending'|'confirmed'|'failed'|'expired'|'cancelled'|'resolved',
currency, amount(cents), cryptoAmount, cryptoCurrency,
webhookEvents[{ type, timestamp, raw }], resolvedAt, createdAt, updatedAt
```

#### `returns`
```
_id, orderId (ref), userId (ref), status: 'requested'|'approved'|'rejected'|'completed',
reason, items[{ orderItemId, quantity, reason }],
refundAmount(cents), adminNote, processedAt, createdAt, updatedAt
```

#### `analyticsEvents`
```
_id, event (string), userId (ref, optional), sessionId,
properties (mixed), ip, userAgent, createdAt
```

#### `refreshTokens`
```
_id, userId (ref), token (hashed), expiresAt, createdAt
```

---

## 5. Authentication

### Flow

```
Register → hash password → save user → send verification email
                                       ↓
Login → verify password → issue access token (15m) + refresh token (7d)
      → access token in Authorization header
      → refresh token in HttpOnly cookie
                                       ↓
Protected request → middleware reads Bearer token → verify JWT → attach req.user
                                       ↓
Token refresh → POST /api/auth/refresh → verify refresh token → new pair
                                       ↓
Logout → delete refresh token from DB → clear cookie
```

### JWT Payload
```json
{ "id": "userId", "role": "customer", "email": "user@example.com", "iat": ..., "exp": ... }
```

### Security Controls
- Passwords hashed with bcrypt (cost factor 12)
- Refresh tokens stored as SHA-256 hash in DB; can be revoked
- HttpOnly + Secure + SameSite=Strict cookie for refresh token
- Rate limiting on all auth endpoints (10 req / 15 min)
- Email verification required before purchase

---

## 6. Payment Lifecycle

```
Customer clicks "Pay with Crypto"
        ↓
POST /api/payments/create
  → create Coinbase Commerce charge
  → save Payment doc (status: 'new')
  → save orderId on Payment
  → return hostedUrl to frontend
        ↓
Redirect to Coinbase hosted checkout
        ↓
Coinbase sends webhook → POST /api/webhooks/coinbase
  → verify webhook signature (COINBASE_COMMERCE_WEBHOOK_SECRET)
  → handle events:
      charge:pending   → Payment.status = 'pending', Order.status = 'payment_pending'
      charge:confirmed → Payment.status = 'confirmed', Order.status = 'paid'
                       → enqueue fulfillment job
      charge:failed    → Payment.status = 'failed', Order.status = 'cancelled'
      charge:expired   → Payment.status = 'expired', Order.status = 'cancelled'
      charge:resolved  → Payment.status = 'resolved'
        ↓
Fulfillment job:
  → reserve inventory (atomic decrement)
  → send order confirmation email
  → notify admin
```

---

## 7. Order Lifecycle

```
pending         ← order created, payment not yet initiated
payment_pending ← charge created, waiting for crypto tx
paid            ← payment confirmed on chain
processing      ← warehouse picking & packing
shipped         ← tracking number assigned
delivered       ← carrier confirms delivery
cancelled       ← payment failed / customer cancelled
refunded        ← return approved, refund issued
```

State transitions are enforced in the Order service. Invalid transitions return 400.

---

## 8. Inventory Lifecycle

- Inventory is tracked at the **variant level** (`product.variants[n].stock`)
- When an order is placed: **soft reserve** (decrement `reservedStock`)
- When payment confirmed: **commit reservation** (decrement actual `stock`, clear `reservedStock`)
- When order cancelled / payment failed: **release reservation**
- Low-stock threshold triggers background job → admin notification email
- All stock mutations use MongoDB atomic `$inc` operations to prevent race conditions

---

## 9. Background Job Architecture

Bull queues backed by Redis:

| Queue | Jobs | Trigger |
|---|---|---|
| `email` | sendVerificationEmail, sendOrderConfirmation, sendShippingNotification, sendPasswordReset | Various events |
| `order-fulfillment` | reserveInventory, notifyAdmin | Payment confirmed |
| `cleanup` | expireGuestCarts, expireUnpaidOrders | Cron: every hour |
| `analytics` | flushEvents | Cron: every 5 min |

Each queue has:
- Retry logic (3 attempts, exponential backoff)
- Dead-letter handling (failed jobs logged + admin alerted)
- Job progress reporting

---

## 10. External Integrations

### Coinbase Commerce
- Hosted checkout — no PCI scope
- Webhook-driven status updates
- Supported currencies: BTC, ETH, USDC, DAI, LTC
- Charges expire after 1 hour

### Resend (Email)
- Transactional email API
- Templates: order confirmation, shipping, password reset, email verification
- Fallback: Nodemailer + SMTP

### Cloudinary
- Product image storage + CDN delivery
- Auto-format (WebP/AVIF), auto-quality
- On-upload: Sharp resizes to 800×800 and 400×400 thumbnails before upload

---

## 11. Deployment Architecture

### Production (Recommended)

```
                    ┌──────────────┐
                    │   CloudFlare │  (CDN + DDoS)
                    └──────┬───────┘
              ┌────────────┴────────────┐
              ▼                         ▼
     ┌────────────────┐       ┌─────────────────┐
     │  Vercel / CF   │       │  Railway / Fly   │
     │  Pages (front) │       │  (Express API)   │
     └────────────────┘       └────────┬────────┘
                                       │
                              ┌────────┴────────┐
                              ▼                  ▼
                     ┌──────────────┐  ┌──────────────┐
                     │  MongoDB     │  │  Upstash     │
                     │  Atlas       │  │  Redis       │
                     └──────────────┘  └──────────────┘
```

### Environment Variables per Environment

| Variable | Dev | Staging | Production |
|---|---|---|---|
| NODE_ENV | development | staging | production |
| LOG_LEVEL | debug | info | warn |
| MONGODB_URI | localhost | Atlas (staging) | Atlas (prod) |
| CORS origin | localhost:5173 | staging URL | prod domain |

### Security Checklist
- [ ] HTTPS enforced (TLS 1.2+)
- [ ] Helmet headers
- [ ] Rate limiting on all endpoints
- [ ] JWT secrets ≥ 64 random bytes
- [ ] MongoDB: auth enabled, no public exposure
- [ ] Redis: auth enabled, no public exposure
- [ ] Webhook signature verification
- [ ] No secrets in source control (.env.example only)
