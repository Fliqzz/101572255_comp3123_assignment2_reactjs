const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const mongoose = require('mongoose');

const { corsOrigins } = require('./config/env');
const requestLogger = require('./middleware/requestLogger');
const { apiLimiter } = require('./middleware/rateLimiter');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const userRoutes = require('./routes/userRoutes');
const employeeRoutes = require('./routes/employeeRoutes');
const { UPLOAD_DIR } = require('./utils/fileStorage');
const logger = require('./utils/logger');

const app = express();

// Needed so req.ip and the rate limiter see the real client IP behind one proxy (Docker/cloud).
app.set('trust proxy', 1);
app.disable('x-powered-by');

// Security headers. The defaults set Cross-Origin-Resource-Policy: same-origin, which would stop
// the React app (a different origin: :3000) from displaying images served by the API (:5000).
// We relax CORP only for /uploads below, and keep it strict everywhere else.
app.use(helmet());

// CORS: only the configured frontend origin(s) may call the API from a browser. No wildcard.
app.use(
  cors({
    origin(origin, callback) {
      // Requests without an Origin header (curl, Postman, health checks) are not browser CORS requests.
      if (!origin || corsOrigins.includes(origin)) return callback(null, true);
      logger.warn(`CORS blocked origin ${origin}`);
      return callback(null, false);
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    exposedHeaders: ['Retry-After', 'RateLimit', 'RateLimit-Policy'],
    maxAge: 600,
  })
);

app.use(express.json({ limit: '20kb' }));
app.use(express.urlencoded({ extended: false, limit: '20kb' }));
app.use(requestLogger);

// Health check (no auth, no rate limit) - used by Docker's healthcheck.
app.get('/health', (_req, res) => {
  const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  const dbState = states[mongoose.connection.readyState] || 'unknown';
  const healthy = dbState === 'connected';
  res.status(healthy ? 200 : 503).json({
    status: healthy ? 'ok' : 'degraded',
    service: 'comp3123-assignment2-backend',
    database: { state: dbState, name: mongoose.connection.name || null },
    uptime_seconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

// Uploaded pictures: static, read-only, no directory listing, no dotfiles.
app.use(
  '/uploads',
  (_req, res, next) => {
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    next();
  },
  express.static(UPLOAD_DIR, {
    index: false,
    dotfiles: 'deny',
    fallthrough: false,
    maxAge: '1d',
    setHeaders: (res) => {
      // Images only: forbid any script execution if a file were ever opened directly.
      res.setHeader('Content-Security-Policy', "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'");
      res.setHeader('X-Content-Type-Options', 'nosniff');
    },
  })
);

app.use('/api', apiLimiter);
app.use('/api/v1/user', userRoutes);
app.use('/api/v1/emp', employeeRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
