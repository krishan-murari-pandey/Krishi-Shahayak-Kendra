import 'dotenv/config';
import dotenv from 'dotenv';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';

import { connectDB } from './config/db.js';
import { PORT } from './config/index.js';
import { apiError } from './utils/helpers.js';
import { initSocketIO } from './socket.js';

// Route Imports
import authRouter from './routes/auth.js';
import productsRouter from './routes/products.js';
import purchasesRouter from './routes/purchases.js';
import iotRouter from './routes/iot.js';
import expertRouter from './routes/expert.js';
import adminRouter from './routes/admin.js';
import miscRouter from './routes/misc.js';

dotenv.config({ path: '.env' });
dotenv.config({ path: '.env.local', override: true });

// Initialize Express App
const app = express();

// Enable trust proxy for serverless/reverse proxy environments (Vercel, Nginx, Heroku)
app.set('trust proxy', 1);

// ============================================================
// Database Connection (Serverless Lazy Connect)
// ============================================================
app.use(async (req, res, next) => {
  await connectDB();
  next();
});

// ============================================================
// Middlewares Setup
// ============================================================

// Security Headers
app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false
}));

// Compression & Body Parsers
app.use(compression());
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

// Request Logging
app.use(morgan('[:date[iso]] :method :url :status :response-time ms'));

// CORS Configurations
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:3000',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:3000',
  process.env.FRONTEND_URL
].filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    if (process.env.NODE_ENV === 'production') {
      return callback(new Error('CORS origin policy violation'));
    }
    return callback(null, true);
  },
  credentials: true
}));

// ============================================================
// Rate Limiters
// ============================================================
const globalLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: 'too_many_requests', message: 'Too many requests. Please wait a minute.' }
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: { success: false, error: 'too_many_auth_attempts', message: 'Too many login attempts. Try again in 15 minutes.' }
});

const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 45,
  message: { success: false, error: 'ai_rate_limit', message: 'AI request limit reached. Wait a moment.' }
});

const iotLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: 'iot_rate_limit', message: 'IoT request limit reached. Slow down telemetry interval.' }
});

// Apply Global Rate Limiter
app.use('/api', globalLimiter);

// ============================================================
// Route Registrations
// ============================================================
app.use('/api/auth', authLimiter, authRouter);
app.use('/api/products', productsRouter);
app.use('/api/purchases', purchasesRouter);
app.use('/api/iot', iotLimiter, iotRouter);
app.use('/api/expert', expertRouter);
app.use('/api/admin', adminRouter);

// Apply AI rate limiter selectively to specific endpoints before serving misc router
app.use('/api/predict', aiLimiter);
app.use('/api/voice', aiLimiter);
app.use('/api/market-snapshot', aiLimiter);
app.use('/api', miscRouter);

// Serve static frontend bundle
const distDir = path.join(process.cwd(), 'dist');
app.use(express.static(distDir));

app.get('*', (req, res, next) => {
  if (req.url.startsWith('/api')) return next();
  res.sendFile(path.join(distDir, 'index.html'), (err) => {
    if (err) next();
  });
});

// ============================================================
// 404 handler
// ============================================================
app.use((req, res) => {
  return apiError(res, 'not_found', `Route ${req.method} ${req.url} does not exist.`, 404);
});

// ============================================================
// Centralized Error Handler (Middleware)
// ============================================================
app.use((err, req, res, next) => {
  console.error('[Error Handler] Uncaught Exception:', err);
  return apiError(
    res,
    'internal_server_error',
    err?.message || 'An unexpected error occurred on the server.',
    err?.status || 500,
    process.env.NODE_ENV !== 'production' ? err?.stack : null
  );
});

// ============================================================
// Server Start (Conditional for Serverless vs Local)
// ============================================================
if (process.env.VERCEL !== '1' && !process.env.VERCEL_ENV) {
  const httpServer = http.createServer(app);
  initSocketIO(httpServer, allowedOrigins);

  httpServer.listen(PORT, () => {
    console.log(`\n🌾 Krishi Sahayak Kendra Backend API Server`);
    console.log(`🚀 Running locally on http://localhost:${PORT}`);
    console.log(`📡 Socket.IO real-time telemetry server active.`);
    console.log(`🔒 Security configurations and modular routes active.`);
  });
}

export default app;
