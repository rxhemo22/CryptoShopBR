import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import { env } from "./config/env.js";
import { morganStream } from "./config/logger.js";
import { requireAdmin } from "./middleware/auth.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { globalLimiter, webhookLimiter } from "./middleware/rateLimiter.js";

import adminRouter from "./routes/admin.js";
import adminCustomersRouter from "./routes/adminCustomers.js";
import adminDiscountsRouter from "./routes/adminDiscounts.js";
import adminOrdersRouter from "./routes/adminOrders.js";
import adminSettingsRouter from "./routes/adminSettings.js";
import authRouter from "./routes/auth.js";
import categoriesRouter from "./routes/categories.js";
import contentRouter from "./routes/content.js";
import healthRouter from "./routes/health.js";
import imagesRouter from "./routes/images.js";
import newsletterRouter from "./routes/newsletter.js";
import ordersRouter from "./routes/orders.js";
import paymentsRouter from "./routes/payments.js";
import productsRouter from "./routes/products.js";
import seoRouter from "./routes/seo.js";
import settingsRouter from "./routes/settings.js";
import webhooksRouter from "./routes/webhooks.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// store/server/src or store/server/dist  ->  store/front/dist
const distDir = path.resolve(__dirname, "../../front/dist");
const indexFile = path.join(distDir, "index.html");
const serveFrontend = fs.existsSync(indexFile);

const app = express();

if (env.TRUST_PROXY > 0) app.set("trust proxy", env.TRUST_PROXY);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
    contentSecurityPolicy: {
      directives: { "upgrade-insecure-requests": env.isProduction ? [] : null },
    },
  }),
);

app.use(
  cors({
    origin: env.FRONTEND_URL.split(",").map((s) => s.trim()),
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "Idempotency-Key"],
  }),
);

if (env.NODE_ENV !== "test") {
  app.use(
    morgan(env.isProduction ? "combined" : "dev", { stream: morganStream }),
  );
}

// Webhooks need the RAW body (providers sign the exact bytes), so they come BEFORE express.json().
app.use("/api/webhooks", webhookLimiter, webhooksRouter);

app.use(express.json({ limit: "100kb" }));

// ---- public routes ----
app.use("/api", globalLimiter);
app.use("/api/health", healthRouter);
app.use("/api/auth", authRouter);
app.use("/api/products", productsRouter);
app.use("/api/categories", categoriesRouter);
app.use("/api/settings", settingsRouter);
app.use("/api/images", imagesRouter);
app.use("/api/orders", ordersRouter);
app.use("/api/payments", paymentsRouter);
app.use("/api/newsletter", newsletterRouter);
app.use("/api/content", contentRouter);

// ---- SEO (outside /api so /robots.txt and /sitemap.xml work) ----
app.use(seoRouter);

// ---- admin routes (all require an admin token) ----
app.use("/api/admin/orders", requireAdmin, adminOrdersRouter);
app.use("/api/admin/customers", requireAdmin, adminCustomersRouter);
app.use("/api/admin/discounts", requireAdmin, adminDiscountsRouter);
app.use("/api/admin/settings", requireAdmin, adminSettingsRouter);
app.use("/api/admin/categories", requireAdmin, categoriesRouter);
app.use("/api/admin", requireAdmin, adminRouter);

// ---- built frontend (only when front/dist exists) ----
if (serveFrontend) {
  app.use(
    express.static(distDir, {
      index: false,
      setHeaders(res, filePath) {
        const hashed = filePath.includes(`${path.sep}assets${path.sep}`);
        res.setHeader(
          "Cache-Control",
          hashed ? "public, max-age=31536000, immutable" : "no-cache",
        );
      },
    }),
  );
  // Single-page app: any other GET page goes to index.html
  app.use((req, res, next) => {
    if (
      (req.method !== "GET" && req.method !== "HEAD") ||
      req.path.startsWith("/api")
    ) {
      next();
      return;
    }
    res.setHeader("Cache-Control", "no-cache");
    res.sendFile(indexFile);
  });
}

app.use((_req, res) => {
  res.status(404).json({ success: false, message: "Route not found" });
});

app.use(errorHandler);

export default app;
