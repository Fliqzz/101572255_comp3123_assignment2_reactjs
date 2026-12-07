const mongoose = require('mongoose');
const logger = require('../utils/logger');

// Never log the full connection string: it can contain a password.
const redact = (uri) => uri.replace(/\/\/([^@/]+)@/, '//***:***@');

async function connectDB(uri) {
  mongoose.set('strictQuery', true);

  mongoose.connection.on('disconnected', () => logger.warn('MongoDB disconnected'));
  mongoose.connection.on('reconnected', () => logger.info('MongoDB reconnected'));
  mongoose.connection.on('error', (err) => logger.error(`MongoDB error: ${err.message}`));

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  logger.info(`MongoDB connected: ${redact(uri)} (db: ${mongoose.connection.name})`);
}

module.exports = connectDB;
