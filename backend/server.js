const config = require('./config/env');
const connectDB = require('./config/db');
const app = require('./app');
const logger = require('./utils/logger');
const mongoose = require('mongoose');

async function start() {
  try {
    await connectDB(config.mongoUri);
    const server = app.listen(config.port, () => {
      logger.info(`Server started on port ${config.port} (${config.nodeEnv}); CORS origin(s): ${config.corsOrigins.join(', ')}`);
    });

    const shutdown = (signal) => {
      logger.info(`${signal} received, shutting down`);
      server.close(async () => {
        await mongoose.connection.close();
        process.exit(0);
      });
    };
    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (err) {
    logger.error(`Failed to start server: ${err.message}`);
    process.exit(1);
  }
}

process.on('unhandledRejection', (reason) => logger.error(`Unhandled rejection: ${reason}`));

start();
