import { Router } from 'express';
import { createAuthController } from '../controllers/auth.controller.js';
import { validate } from '../middleware/validate.middleware.js';
import { loginSchema, registerSchema } from '../validators/auth.validator.js';

export const createAuthRouter = (config, authMiddleware) => {
  const router = Router();
  const controller = createAuthController(config);

  router.post('/register', validate(registerSchema), controller.register);
  router.post('/login', validate(loginSchema), controller.login);
  router.get('/me', authMiddleware, controller.me);

  return router;
};
