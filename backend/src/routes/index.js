import { Router } from 'express';
import mongoose from 'mongoose';
import { createAiRouter } from './ai.routes.js';
import { createAuthRouter } from './auth.routes.js';
import { createCategoryRouter } from './category.routes.js';
import { createTaskRouter } from './task.routes.js';

/**
 * Combines all REST API feature routers under /api.
 */
export const createApiRouter = (config, authMiddleware) => {
  const router = Router();

  router.get('/health', (_req, res) => {
    const isLiveAi =
      Boolean(config.ai?.apiKey) &&
      (config.ai.provider === 'openai' || config.ai.provider === 'gemini');

    res.status(200).json({
      success: true,
      data: {
        status: 'ok',
        database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
        aiMode: isLiveAi ? 'live' : 'mock',
        aiProvider: isLiveAi ? config.ai.provider : 'mock',
      },
    });
  });

  router.use('/auth', createAuthRouter(config, authMiddleware));
  router.use('/categories', createCategoryRouter(authMiddleware));
  router.use('/tasks', createTaskRouter(authMiddleware));
  router.use('/ai', createAiRouter(config, authMiddleware));

  return router;
};
