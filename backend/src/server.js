import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { loadEnv } from './config/env.js';

const startServer = async () => {
  const config = loadEnv();
  const aiLabel =
    config.ai.apiKey && config.ai.provider !== 'mock'
      ? `${config.ai.provider} (live)`
      : 'mock (set AI_API_KEY in backend/.env for live AI)';

  const deferDbUntilListening = config.nodeEnv === 'development';
  const dbPromise = connectDatabase(config);
  if (!deferDbUntilListening) {
    await dbPromise;
  }

  const app = createApp(config, deferDbUntilListening ? { waitForDb: () => dbPromise } : undefined);

  const server = app.listen(config.port, () => {
    console.log(`[server] Dayframe API listening on http://localhost:${config.port}`);
    console.log(`[server] AI provider: ${aiLabel}`);
  });

  if (deferDbUntilListening) {
    dbPromise
      .then((dbInfo) => {
        console.log(`[server] MongoDB connected (${dbInfo.mode} mode)`);
      })
      .catch((error) => {
        console.error('[server] Fatal startup error:', error.message);
        server.closeAllConnections?.();
        server.close(() => process.exit(1));
      });
  } else {
    const dbInfo = await dbPromise;
    console.log(`[server] MongoDB connected (${dbInfo.mode} mode)`);
  }

  const shutdown = async (signal) => {
    console.log(`[server] Received ${signal}, shutting down...`);
    server.closeAllConnections?.();
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
};

startServer().catch((error) => {
  console.error('[server] Fatal startup error:', error.message);
  process.exit(1);
});
