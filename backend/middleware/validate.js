const { validationResult } = require('express-validator');
const AppError = require('../utils/AppError');
const logger = require('../utils/logger');
const { discardUploadedFile } = require('../utils/fileStorage');

// Runs after express-validator chains. Returns 400 with a list of field errors.
// If a picture was uploaded in the same request, it is deleted so no orphan files remain.
module.exports = async function validate(req, _res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  const errors = result.array({ onlyFirstError: true }).map((e) => ({
    field: e.path,
    message: e.msg,
  }));

  await discardUploadedFile(req.file);
  logger.warn(
    `Validation failed ${req.method} ${req.originalUrl} fields=${errors.map((e) => e.field).join(',')}`
  );
  return next(new AppError(400, 'Validation failed. Please check the highlighted fields.', errors));
};
