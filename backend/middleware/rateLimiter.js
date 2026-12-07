const rateLimit = require('express-rate-limit');
const { authRateLimit, apiRateLimit } = require('../config/env');
const logger = require('../utils/logger');

const handler = (message) => (req, res, _next, options) => {
  logger.warn(`Rate limit exceeded ${req.method} ${req.originalUrl} ip=${req.ip}`);
  const retryAfterSeconds = Math.ceil(options.windowMs / 1000);
  res.status(429).json({ success: false, message, retry_after_seconds: retryAfterSeconds });
};

// Strict limiter for login/signup to slow down brute-force and credential stuffing.
const authLimiter = rateLimit({
  windowMs: authRateLimit.windowMs,
  limit: authRateLimit.max,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: handler('Too many login or signup attempts. Please wait a few minutes and try again.'),
});

// Looser limiter for all other API traffic.
const apiLimiter = rateLimit({
  windowMs: apiRateLimit.windowMs,
  limit: apiRateLimit.max,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: handler('Too many requests. Please slow down and try again shortly.'),
});

module.exports = { authLimiter, apiLimiter };
