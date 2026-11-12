# 🛍️ CryptoThreads — Cryptocurrency Fashion E-Commerce Platform

A full-stack fashion e-commerce platform that accepts cryptocurrency payments, built with Vue 3, Node.js, Express, TypeScript, and MongoDB.

---

## 📋 Project Overview

CryptoThreads is a modern fashion retail platform where customers can browse and purchase clothing and accessories using cryptocurrencies (Bitcoin, Ethereum, USDC, and more) via Coinbase Commerce. The platform features a responsive Vue 3 frontend, a RESTful Express + TypeScript backend, JWT-based authentication, real-time order tracking, inventory management, and an admin dashboard.

---

## 🚀 Tech Stack

### Frontend
| Technology | Version | Purpose |
|---|---|---|
| Vue 3 | ^3.5 | UI framework (Composition API) |
| Vite | ^6 | Build tool & dev server |
| TypeScript | ^5 | Type safety |
| Vue Router 4 | ^4 | Client-side routing |
| Pinia | ^2 | State management |
| Axios | ^1 | HTTP client |
| VueUse | ^12 | Composable utilities |
| date-fns | ^4 | Date formatting |

### Backend
| Technology | Version | Purpose |
|---|---|---|
| Node.js | 22.x | Runtime |
| Express | ^4 | Web framework |
| TypeScript | ^5 | Type safety |
| MongoDB | 7.x | Primary database |
| Mongoose | ^8 | ODM |
| JWT | — | Authentication tokens |
| bcryptjs | — | Password hashing |
| Zod | — | Runtime validation |
| Winston | — | Logging |
| Bull | — | Background job queues (Redis) |
| Coinbase Commerce | — | Crypto payment processing |
| Resend / Nodemailer | — | Transactional email |
| Cloudinary | — | Image storage & optimization |
| Sharp | — | Server-side image processing |

---

## ⚡ Quick Start

### Prerequisites
- Node.js 22+
- npm 10+ or pnpm
- MongoDB (local or Atlas)
- Redis (for background jobs)
- Git

### 1. Clone the repository
```bash
git clone <repo-url>
cd store
```

### 2. Install backend dependencies
```bash
cd server
npm install
```

### 3. Install frontend dependencies
```bash
cd ../front
npm install
```

### 4. Configure environment variables

Copy the example files and fill in your values:
```bash
cp server/.env.example server/.env
cp front/.env.example front/.env.local
```

### 5. Start the development servers

Using the convenience script (opens two terminal windows):
```powershell
.\scripts\dev.ps1
```

Or manually:
```bash
# Terminal 1 — Backend
cd server
npm run dev

# Terminal 2 — Frontend
cd front
npm run dev
```

The app will be available at:
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:3001

---

## 📁 Folder Structure

```
store/
├── front/                  # Vue 3 + Vite frontend
│   ├── src/
│   │   ├── api/            # Axios API client
│   │   ├── stores/         # Pinia state stores
│   │   ├── router/         # Vue Router config
│   │   ├── views/          # Page components
│   │   ├── components/     # Reusable UI components
│   │   ├── types/          # TypeScript interfaces
│   │   └── utils/          # Helper utilities
│   ├── public/             # Static assets
│   └── .env.example
│
├── server/                 # Node.js + Express backend
│   ├── src/
│   │   ├── config/         # App configuration (env, db, logger)
│   │   ├── controllers/    # Route handler implementations
│   │   ├── middleware/     # Express middleware
│   │   ├── models/         # Mongoose models
│   │   ├── routes/         # Express routers
│   │   ├── services/       # Business logic
│   │   ├── jobs/           # Bull background jobs
│   │   ├── validators/     # Zod validation schemas
│   │   ├── utils/          # Utility functions
│   │   └── types/          # TypeScript type declarations
│   ├── tsconfig.json
│   └── .env.example
│
├── docs/                   # Architecture & API documentation
├── scripts/                # Dev/deployment helper scripts
├── ARCHITECTURE.md
├── PROGRESS.md
└── README.md
```

---

## 🔧 Environment Setup

### Backend (`server/.env`)

```env
# Required
NODE_ENV=development
PORT=3001
MONGODB_URI=mongodb://localhost:27017/cryptothreads
JWT_SECRET=your_jwt_secret_here
JWT_REFRESH_SECRET=your_refresh_secret_here

# Payment
COINBASE_COMMERCE_API_KEY=your_key
COINBASE_COMMERCE_WEBHOOK_SECRET=your_secret

# Email
RESEND_API_KEY=your_resend_key
EMAIL_FROM=noreply@yourdomain.com

# Storage
CLOUDINARY_CLOUD_NAME=your_cloud
CLOUDINARY_API_KEY=your_key
CLOUDINARY_API_SECRET=your_secret

# Redis
REDIS_URL=redis://localhost:6379
```

### Frontend (`front/.env.local`)
```env
VITE_API_BASE_URL=http://localhost:3001
VITE_APP_NAME=CryptoThreads
```

---

## 🛠️ Development Commands

### Backend
```bash
npm run dev      # Start dev server with hot reload (tsx watch)
npm run build    # Compile TypeScript to dist/
npm run start    # Run compiled production server
npm run test     # Run Jest test suite
```

### Frontend
```bash
npm run dev      # Start Vite dev server
npm run build    # Production build
npm run preview  # Preview production build
npm run type-check  # TypeScript check without emit
```

---

## 📦 Key Features

- 🔐 JWT authentication with refresh tokens (HttpOnly cookies)
- 🛒 Persistent shopping cart (guest + authenticated)
- 💎 Crypto payments via Coinbase Commerce
- 📦 Real-time order tracking with status updates
- 🖼️ Image optimization via Cloudinary + Sharp
- 📧 Transactional email via Resend
- 🔄 Background jobs via Bull + Redis (order processing, emails)
- 📊 Admin dashboard with analytics
- 🏷️ Product variants (size, color, etc.)
- ↩️ Returns & refund management
- 🔍 Product search and filtering

---

## 🤝 Contributing

1. Create a feature branch: `git checkout -b feat/your-feature`
2. Commit changes: `git commit -m "feat: description"`
3. Push and open a PR

---

## 📄 License

MIT
