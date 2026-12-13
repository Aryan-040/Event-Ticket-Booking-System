import dotenv from 'dotenv';

// Load environment variables before importing app and config
dotenv.config();

import app from './app';
import { getConfig } from './config';

// Load and validate configuration
const config = getConfig();

const server = app.listen(config.server.port, () => {
  console.log(`🚀 Server running in ${config.server.nodeEnv} mode on port ${config.server.port}`);
  console.log(`📍 Health check: http://localhost:${config.server.port}/health`);
});

// Graceful shutdown handling
const gracefulShutdown = (signal: string) => {
  console.log(`\n${signal} received. Shutting down gracefully...`);
  server.close(() => {
    console.log('HTTP server closed.');
    process.exit(0);
  });

  // Force close after 10 seconds
  setTimeout(() => {
    console.error('Forced shutdown after timeout.');
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

export default server;
