// An error with an HTTP status that the central error handler can turn into JSON.
class AppError extends Error {
  constructor(statusCode, message, errors) {
    super(message);
    this.statusCode = statusCode;
    if (errors) this.errors = errors;
    this.isOperational = true;
  }
}

module.exports = AppError;
