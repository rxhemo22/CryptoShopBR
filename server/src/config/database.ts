import mongoose from 'mongoose';
import { env } from './env.js';
import { logger } from './logger.js';

const MAX_RETRIES = 5;
const BASE_DELAY_MS = 1000;

async function connectWithRetry(attempt = 1): Promise<void> {
  try {
    await mongoose.connect(env.MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });
    logger.info(`[DB] Connected to MongoDB (attempt ${attempt})`);
  } catch (error) {
    if (attempt >= MAX_RETRIES) {
      logger.error('[DB] Max connection retries reached. Exiting.', { error });
      process.exit(1);
    }

    const delay = BASE_DELAY_MS * Math.pow(2, attempt - 1);
    logger.warn(`[DB] Connection failed (attempt ${attempt}/${MAX_RETRIES}). Retrying in ${delay}ms...`, {
      error: error instanceof Error ? error.message : String(error),
    });

    await new Promise<void>((resolve) => setTimeout(resolve, delay));
    return connectWithRetry(attempt + 1);
  }
}

mongoose.connection.on('connected', () => {
  logger.info('[DB] Mongoose connected');
});

mongoose.connection.on('disconnected', () => {
  logger.warn('[DB] Mongoose disconnected');
});

mongoose.connection.on('error', (err) => {
  logger.error('[DB] Mongoose connection error', { error: err.message });
});

async function gracefulDisconnect(signal: string): Promise<void> {
  logger.info(`[DB] Received ${signal}, closing MongoDB connection...`);
  try {
    await mongoose.connection.close();
    logger.info('[DB] MongoDB connection closed gracefully');
  } catch (err) {
    logger.error('[DB] Error during disconnect', { error: err });
  }
}

process.on('SIGTERM', () => gracefulDisconnect('SIGTERM'));
process.on('SIGINT', () => gracefulDisconnect('SIGINT'));

export { connectWithRetry as connectDB };
