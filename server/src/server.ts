import app from "./app.js";
import { connectDB } from "./config/database.js";
import { env } from "./config/env.js";
import { logger } from "./config/logger.js";

async function main(): Promise<void> {
  await connectDB();

  const server = app.listen(env.PORT, () => {
    logger.info(
      `[Server] ${env.APP_NAME} running on port ${env.PORT} [${env.NODE_ENV}]`,
    );
    logger.info(`[Server] Health: ${env.BACKEND_URL}/api/health`);
  });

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
