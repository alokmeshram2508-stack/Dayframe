import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { loadEnv } from './config/env.js';

const startServer = async () => {
  const config = loadEnv();
  const dbInfo = await connectDatabase(config);
  const app = createApp(config);

  const server = app.listen(config.port, () => {
    const aiLabel =
      config.ai.apiKey && config.ai.provider !== 'mock'
        ? `${config.ai.provider} (live)`
        : 'mock (set AI_API_KEY in backend/.env for live AI)';

    console.log(`[server] Dayframe API listening on http://localhost:${config.port}`);
    console.log(`[server] MongoDB connected (${dbInfo.mode} mode)`);
    console.log(`[server] AI provider: ${aiLabel}`);
  });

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
