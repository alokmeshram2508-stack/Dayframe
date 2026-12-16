import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import morgan from 'morgan';
import { createAuthMiddleware } from './middleware/auth.middleware.js';
import { createErrorHandler, notFoundHandler } from './middleware/error.middleware.js';
import { createApiRouter } from './routes/index.js';

/**
 * Builds and configures the Express application with injected runtime config.
 * @param {ReturnType<import('./config/env.js').loadEnv>} config
 */
export const createApp = (config) => {
  const app = express();
  app.set('trust proxy', 1);

  app.use(helmet());
  app.use(
    cors({
      origin: config.clientUrl === '*' ? true : config.clientUrl.split(',').map((item) => item.trim()),
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));

  if (config.nodeEnv !== 'test') {
    app.use(morgan('dev'));
  }

  const authMiddleware = createAuthMiddleware(config.jwtSecret);

  if (config.nodeEnv !== 'test') {
    const authLimiter = rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 60,
      standardHeaders: true,
      legacyHeaders: false,
      message: {
        success: false,
        error: {
          code: 'RATE_LIMITED',
          message: 'Too many authentication requests. Please wait a few minutes and try again.',
        },
      },
    });
    app.use('/api/auth', authLimiter);
  }

  app.use('/api', createApiRouter(config, authMiddleware));

  app.use(notFoundHandler);
  app.use(createErrorHandler(config.nodeEnv));

  return app;
};
