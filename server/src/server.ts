import app from './app.js';
import { connectDB } from './config/database.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';

async function main(): Promise<void> {
  // Connect to MongoDB
  await connectDB();

  // Start HTTP server
  const server = app.listen(env.PORT, () => {
    logger.info(`[Server] ${env.APP_NAME} running on port ${env.PORT} [${env.NODE_ENV}]`);
    logger.info(`[Server] API: ${env.BACKEND_URL}/api`);
    logger.info(`[Server] Health: ${env.BACKEND_URL}/api/health`);
  });

  // ─── Graceful Shutdown ──────────────────────────────────────────────────
  const shutdown = async (signal: string): Promise<void> => {
    logger.info(`[Server] Received ${signal}. Shutting down gracefully...`);

    server.close(async (err) => {
      if (err) {
        logger.error('[Server] Error closing HTTP server', { error: err });
        process.exit(1);
      }

      logger.info('[Server] HTTP server closed.');
      process.exit(0);
    });

    // Force shutdown after 10 seconds
    setTimeout(() => {
      logger.error('[Server] Forced shutdown after timeout');
      process.exit(1);
    }, 10_000);
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));

  process.on('unhandledRejection', (reason) => {
    logger.error('[Server] Unhandled Promise Rejection', { reason });
  });

  process.on('uncaughtException', (err) => {
    logger.error('[Server] Uncaught Exception', { error: err });
    process.exit(1);
  });
}

main().catch((err) => {
  console.error('[Server] Fatal error during startup:', err);
  process.exit(1);
});
