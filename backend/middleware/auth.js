const jwt = require('jsonwebtoken');
const { jwtSecret } = require('../config/env');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const logger = require('../utils/logger');

// Verifies "Authorization: Bearer <jwt>" and puts the authenticated user on req.user.
// Ownership checks later use req.user.id, never an ID sent by the client.
module.exports = async function authenticate(req, _res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    logger.warn(`Auth failed: missing token ${req.method} ${req.originalUrl} ip=${req.ip}`);
    return next(new AppError(401, 'Authentication required. Please log in.'));
  }

  let payload;
  try {
    payload = jwt.verify(token, jwtSecret, { algorithms: ['HS256'] });
  } catch (err) {
    const expired = err.name === 'TokenExpiredError';
    logger.warn(`Auth failed: ${expired ? 'expired' : 'invalid'} token ${req.method} ${req.originalUrl} ip=${req.ip}`);
    return next(new AppError(401, expired ? 'Your session has expired. Please log in again.' : 'Invalid authentication token.'));
  }

  try {
    // Make sure the account still exists (e.g. it was not deleted after the token was issued).
    const user = await User.findById(payload.sub).select('_id username email');
    if (!user) {
      logger.warn(`Auth failed: token for non-existent user ${payload.sub}`);
      return next(new AppError(401, 'Invalid authentication token.'));
    }
    req.user = { id: user._id.toString(), username: user.username };
    return next();
  } catch (err) {
    return next(err);
  }
};
