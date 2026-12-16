import { z } from 'zod';
import { objectIdSchema } from './common.validator.js';

const categoryBodySchema = z.object({
  name: z
    .string({ required_error: 'Category name is required' })
    .trim()
    .min(1, 'Category name cannot be empty')
    .max(40, 'Category name cannot exceed 40 characters'),
  color: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, 'Color must be a 6-digit hex value like #4f46e5')
    .optional(),
  icon: z.string().trim().min(1).max(30).optional(),
});

export const createCategorySchema = z.object({
  body: categoryBodySchema,
});

export const updateCategorySchema = z.object({
  params: z.object({ id: objectIdSchema }),
  body: categoryBodySchema
    .partial()
    .refine((data) => Object.keys(data).length > 0, {
      message: 'Provide at least one category field to update',
    }),
});

export const categoryIdParamSchema = z.object({
  params: z.object({ id: objectIdSchema }),
});
