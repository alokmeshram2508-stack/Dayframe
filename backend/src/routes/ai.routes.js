import { Router } from 'express';
import { createAiController } from '../controllers/ai.controller.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  breakdownTaskSchema,
  dailyBriefSchema,
  generateDescriptionSchema,
} from '../validators/ai.validator.js';

export const createAiRouter = (config, authMiddleware) => {
  const router = Router();
  const controller = createAiController(config);

  router.use(authMiddleware);

  router.post('/generate-description', validate(generateDescriptionSchema), controller.generateDescription);
  router.post('/breakdown', validate(breakdownTaskSchema), controller.breakdownTask);
  router.post('/daily-brief', validate(dailyBriefSchema), controller.dailyBrief);

  return router;
};
