const mongoose = require('mongoose');
const logger = require('../utils/logger');
const { discardUploadedFile } = require('../utils/fileStorage');

// 404 for any route that does not exist.
const notFound = (req, res) => {
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` });
};

// Central error handler: every error becomes { success: false, message, errors? }.
// Stack traces are logged, never sent to the client.
// eslint-disable-next-line no-unused-vars
const errorHandler = async (err, req, res, _next) => {
  await discardUploadedFile(req.file);

  let status = err.statusCode || 500;
  let message = err.message || 'Something went wrong.';
  let { errors } = err;

  if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Request body contains malformed JSON.';
  } else if (err.type === 'entity.too.large') {
    status = 400;
    message = 'Request body is too large.';
  } else if (err instanceof mongoose.Error.ValidationError) {
    status = 400;
    message = 'Validation failed.';
    errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  } else if (err instanceof mongoose.Error.CastError) {
    status = 400;
    message = `Invalid value for ${err.path}.`;
  } else if (err.code === 11000) {
    status = 409;
    const field = Object.keys(err.keyPattern || err.keyValue || {}).find((k) => k !== 'user') || 'field';
    message = `A record with this ${field} already exists.`;
    errors = [{ field, message }];
  }

  if (status >= 500) {
    logger.error(`Unhandled error ${req.method} ${req.originalUrl}: ${err.stack || err.message}`);
    message = 'An unexpected server error occurred. Please try again later.';
    errors = undefined;
  }

  res.status(status).json({ success: false, message, ...(errors ? { errors } : {}) });
};

module.exports = { notFound, errorHandler };
