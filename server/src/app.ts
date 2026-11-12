import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import { env } from './config/env.js';
import { morganStream } from './config/logger.js';
import { errorHandler } from './middleware/errorHandler.js';
import { generalLimiter, apiLimiter, webhookLimiter } from './middleware/rateLimiter.js';

// Routes
import healthRouter from './routes/health.js';
import authRouter from './routes/auth.js';
import productsRouter from './routes/products.js';
import categoriesRouter from './routes/categories.js';
import cartRouter from './routes/cart.js';
import ordersRouter from './routes/orders.js';
import paymentsRouter from './routes/payments.js';
import webhooksRouter from './routes/webhooks.js';
import analyticsRouter from './routes/analytics.js';
import returnsRouter from './routes/returns.js';
import adminRouter from './routes/admin.js';

const app = express();

// ─── Security ─────────────────────────────────────────────────────────────
app.use(helmet());

// CORS — whitelist the frontend URL
app.use(
  cors({
    origin: [env.FRONTEND_URL],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }),
);

// ─── Body Parsing ──────────────────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

// ─── Logging ──────────────────────────────────────────────────────────────
if (env.NODE_ENV !== 'test') {
  app.use(morgan(env.isProduction ? 'combined' : 'dev', { stream: morganStream }));
}

// ─── Global Rate Limiting ─────────────────────────────────────────────────
app.use(generalLimiter);

// ─── Routes ───────────────────────────────────────────────────────────────
app.use('/api/health', healthRouter);
app.use('/api/auth', authRouter);
app.use('/api/products', apiLimiter, productsRouter);
app.use('/api/categories', apiLimiter, categoriesRouter);
app.use('/api/cart', apiLimiter, cartRouter);
app.use('/api/orders', apiLimiter, ordersRouter);
app.use('/api/payments', apiLimiter, paymentsRouter);
app.use('/api/webhooks', webhookLimiter, webhooksRouter);
app.use('/api/analytics', apiLimiter, analyticsRouter);
app.use('/api/returns', apiLimiter, returnsRouter);
app.use('/api/admin', apiLimiter, adminRouter);

// ─── 404 Handler ──────────────────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

// ─── Global Error Handler ─────────────────────────────────────────────────
app.use(errorHandler);

export default app;
