import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import { env } from "./config/env.js";
import { morganStream } from "./config/logger.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { globalLimiter } from "./middleware/rateLimiter.js";
import adminRouter from "./routes/admin.js";
import authRouter from "./routes/auth.js";
import healthRouter from "./routes/health.js";
import imagesRouter from "./routes/images.js";
import productsRouter from "./routes/products.js";
import settingsRouter from "./routes/settings.js";
import { requireAdmin } from "./middleware/auth.js";
import adminOrdersRouter from "./routes/adminOrders.js";
import ordersRouter from "./routes/orders.js";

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
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

app.use(express.json({ limit: "100kb" }));

if (env.NODE_ENV !== "test") {
  app.use(
    morgan(env.isProduction ? "combined" : "dev", { stream: morganStream }),
  );
}

app.use("/api", globalLimiter);
app.use("/api/health", healthRouter);
app.use("/api/auth", authRouter);
app.use("/api/products", productsRouter);
app.use("/api/settings", settingsRouter);
app.use("/api/images", imagesRouter);
app.use("/api/orders", ordersRouter);
app.use("/api/admin/orders", requireAdmin, adminOrdersRouter);
app.use("/api/admin", adminRouter);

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
