import app from "./app.js";
import { connectDB } from "./config/database.js";
import { env } from "./config/env.js";
import { logger } from "./config/logger.js";
import { deleteOrphanImages } from "./services/images.js";
import { expireStale } from "./services/orders.js";

async function main(): Promise<void> {
  await connectDB();

  if (env.isProduction && !env.SMTP_HOST) {
    logger.warn(
      "[Server] No SMTP configured: emails are only logged. Customers cannot receive verification or reset emails. " +
        "Set REGISTRATION_ENABLED=false until email works. (Render's free plan blocks SMTP ports.)",
    );
  }

  const server = app.listen(env.PORT, () => {
    logger.info(
      `[Server] ${env.APP_NAME} running on port ${env.PORT} [${env.NODE_ENV}]`,
    );
    logger.info(`[Server] Health: ${env.BACKEND_URL}/api/health`);
  });
  // Every 5 minutes: cancel unpaid orders that ran out of time and return their stock.
  const expiryTimer = setInterval(
    () => {
      expireStale().catch((err) =>
        logger.error("[Orders] Expiry job failed", { error: err }),
      );
    },
    5 * 60 * 1000,
  );
  expiryTimer.unref();
  // Every hour: delete uploaded photos that no product uses any more.
  const imageTimer = setInterval(
    () => {
      deleteOrphanImages().catch((err) =>
        logger.error("[Images] Cleanup failed", { error: err }),
      );
    },
    60 * 60 * 1000,
  );
  imageTimer.unref();

  // database.ts closes MongoDB on the same signals; the process exits once both are done.
  const shutdown = (signal: string): void => {
    logger.info(`[Server] Received ${signal}. Shutting down...`);
    server.close(() => logger.info("[Server] HTTP server closed."));
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));

  process.on("unhandledRejection", (reason) => {
    logger.error("[Server] Unhandled promise rejection", { reason });
  });
  process.on("uncaughtException", (err) => {
    logger.error("[Server] Uncaught exception", { error: err });
    process.exit(1);
  });
}

main().catch((err) => {
  console.error("[Server] Fatal error during startup:", err);
  process.exit(1);
});
