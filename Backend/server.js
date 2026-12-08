const http = require('http');
const env = require('./src/config/env');
const { connectDB, disconnectDB } = require('./src/config/db');
const app = require('./src/app');
const { initSocket } = require('./src/services/socketService');

let server;

async function startServer() {
  try {
    await connectDB();

    server = http.createServer(app);
    initSocket(server);

    server.listen(env.port, () => {
      console.log(
        `[Sahulat API] Listening on port ${env.port} (${env.nodeEnv}) | Allowed origin: ${env.primaryClientUrl}`
      );
    });
  } catch (err) {
    console.error(`[Startup Error] Failed to start Sahulat backend: ${err.message}`);
    process.exit(1);
  }
}

async function shutdown(signal) {
  console.log(`[Sahulat API] ${signal} received. Shutting down gracefully...`);
  try {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await disconnectDB();
    process.exit(0);
  } catch (err) {
    console.error(`[Shutdown Error] ${err.message}`);
    process.exit(1);
  }
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('unhandledRejection', (reason) => {
  console.error('[Unhandled Rejection]', reason instanceof Error ? reason.message : reason);
});
process.on('uncaughtException', (err) => {
  console.error('[Uncaught Exception]', err.message);
  void shutdown('UNCAUGHT_EXCEPTION');
});

startServer();
