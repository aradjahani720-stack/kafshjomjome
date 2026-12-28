/**
 * Builds the Express app from injected dependencies (no globals, no side effects).
 * That is what makes it trivially testable: tests pass in a memory store + fake SMS.
 */
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { createAuthController } from './controllers/authController.js';
import { createAuthRouter } from './routes/authRoutes.js';
import { createShopController } from './controllers/shopController.js';
import { createShopRouter } from './routes/shopRoutes.js';
import { createRateLimiters } from './middleware/rateLimiters.js';
import { createAuthMiddleware } from './middleware/authMiddleware.js';
import { apiNotFound, errorHandler } from './middleware/errorHandler.js';

const publicDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../public');

export function createApp({ otpService, authService, orderService, tokenService, userRepository, config }) {
  const app = express();
  app.disable('x-powered-by');
  if (config.trustProxy) app.set('trust proxy', config.trustProxy); // real client IP behind nginx / load balancer

  const allowedOrigins = [
    'https://aradjahani720-stack.github.io',
    'http://localhost:5500',
    'http://127.0.0.1:5500',
  ];

  app.use(cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) return callback(null, true);
      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }));

  // Security headers. The CSP only allows our own scripts + the Vazirmatn font CDN.
  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: false,
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", 'https://cdn.jsdelivr.net'],
          fontSrc: ["'self'", 'https://cdn.jsdelivr.net'],
          imgSrc: ["'self'", 'data:'],
          connectSrc: ["'self'", 'https://script.google.com', 'https://script.googleusercontent.com'],
          objectSrc: ["'none'"],
          baseUri: ["'self'"],
          formAction: ["'self'"],
          frameAncestors: ["'none'"],
          ...(config.isProd ? { upgradeInsecureRequests: [] } : {}),
        },
      },
    }),
  );

  // API responses contain OTP state / tokens → never cache them.
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  app.use(express.json({ limit: '2kb' })); // our payloads are tiny; reject anything bigger

  // Minimal cookie parser (no extra dependency): populates req.cookies.
  app.use((req, _res, next) => {
    req.cookies = {};
    const header = req.headers.cookie;
    if (header) {
      for (const part of header.split(';')) {
        const idx = part.indexOf('=');
        if (idx === -1) continue;
        const key = part.slice(0, idx).trim();
        const value = part.slice(idx + 1).trim();
        try {
          req.cookies[key] = decodeURIComponent(value);
        } catch {
          req.cookies[key] = value;
        }
      }
    }
    next();
  });

  const authMiddleware = createAuthMiddleware({ tokenService, config });
  const authController = createAuthController({ otpService, authService, userRepository, config });
  const limiters = createRateLimiters(config.ipLimits);
  app.use('/api/auth', createAuthRouter({ controller: authController, limiters, authMiddleware }));

  // Verify auth endpoint (returns the full user record from the database)
  const shopController = createShopController({ authService, orderService, userRepository, config });
  app.get('/api/auth/verify', authMiddleware, (req, res) => authController.verify(req, res));

  // Shop routes (protected) — mounted on /api/orders so unknown /api/* still returns 404 JSON
  app.use('/api/orders', authMiddleware, createShopRouter({ controller: shopController }));

  app.use('/api', apiNotFound);

  app.use(express.static(publicDir)); // the frontend
  app.use(errorHandler);
  return app;
}