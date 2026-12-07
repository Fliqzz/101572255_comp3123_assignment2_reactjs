// Central place to read and validate environment variables.
require('dotenv').config();

const required = ['MONGODB_URI', 'JWT_SECRET', 'CORS_ORIGIN'];
const missing = required.filter((key) => !process.env[key]);
if (missing.length > 0) {
  // Fail fast: the API must not start without its secrets/config.
  // eslint-disable-next-line no-console
  console.error(`Missing required environment variables: ${missing.join(', ')}`);
  process.exit(1);
}

const toInt = (value, fallback) => {
  const n = parseInt(value, 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

module.exports = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: toInt(process.env.PORT, 5000),
  mongoUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1h',
  corsOrigins: process.env.CORS_ORIGIN.split(',').map((o) => o.trim()).filter(Boolean),
  authRateLimit: {
    windowMs: toInt(process.env.AUTH_RATE_LIMIT_WINDOW_MINUTES, 15) * 60 * 1000,
    max: toInt(process.env.AUTH_RATE_LIMIT_MAX, 10),
  },
  apiRateLimit: {
    windowMs: toInt(process.env.API_RATE_LIMIT_WINDOW_MINUTES, 15) * 60 * 1000,
    max: toInt(process.env.API_RATE_LIMIT_MAX, 300),
  },
  maxUploadBytes: toInt(process.env.MAX_UPLOAD_BYTES, 2 * 1024 * 1024),
  logLevel: process.env.LOG_LEVEL || 'http',
};
