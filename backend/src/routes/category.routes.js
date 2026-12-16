import { Router } from 'express';
import {
  getCategories,
  patchCategory,
  postCategory,
  removeCategory,
} from '../controllers/category.controller.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  categoryIdParamSchema,
  createCategorySchema,
  updateCategorySchema,
} from '../validators/category.validator.js';

export const createCategoryRouter = (authMiddleware) => {
  const router = Router();
  router.use(authMiddleware);

  router.get('/', getCategories);
  router.post('/', validate(createCategorySchema), postCategory);
  router.patch('/:id', validate(updateCategorySchema), patchCategory);
  router.delete('/:id', validate(categoryIdParamSchema), removeCategory);

  return router;
};
