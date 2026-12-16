import { Router } from 'express';
import {
  getStats,
  getTask,
  getTasks,
  patchTask,
  postTask,
  removeTask,
} from '../controllers/task.controller.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  createTaskSchema,
  listTasksQuerySchema,
  taskIdParamSchema,
  updateTaskSchema,
} from '../validators/task.validator.js';

export const createTaskRouter = (authMiddleware) => {
  const router = Router();
  router.use(authMiddleware);

  router.get('/stats', getStats);
  router.get('/', validate(listTasksQuerySchema), getTasks);
  router.post('/', validate(createTaskSchema), postTask);
  router.get('/:id', validate(taskIdParamSchema), getTask);
  router.patch('/:id', validate(updateTaskSchema), patchTask);
  router.delete('/:id', validate(taskIdParamSchema), removeTask);

  return router;
};
