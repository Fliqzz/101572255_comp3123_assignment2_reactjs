const logger = require('../utils/logger');

// Logs one line per request: method, path, status, duration, user, ip.
// Bodies and headers are NOT logged, so passwords and tokens never reach the log files.
module.exports = function requestLogger(req, res, next) {
  const start = process.hrtime.bigint();
  res.on('finish', () => {
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    const user = req.user ? req.user.id : 'anonymous';
    const line = `${req.method} ${req.originalUrl} ${res.statusCode} ${ms.toFixed(1)}ms user=${user} ip=${req.ip}`;
    if (res.statusCode >= 500) logger.error(line);
    else if (res.statusCode >= 400) logger.warn(line);
    else logger.http(line);
  });
  next();
};
