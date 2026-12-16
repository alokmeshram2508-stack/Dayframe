import { z } from 'zod';
import { TASK_PRIORITIES, TASK_STATUSES } from '../models/Task.js';
import { objectIdSchema } from './common.validator.js';

const dueDateSchema = z.preprocess(
  (value) => (value === '' ? null : value),
  z
    .union([
      z.null(),
      z.string().refine((val) => !Number.isNaN(Date.parse(val)), {
        message: 'Invalid due date format',
      }),
    ])
    .optional()
);

const categoryRefSchema = z.preprocess(
  (value) => (value === '' ? null : value),
  objectIdSchema.nullable().optional()
);

const stepSchema = z.object({
  id: z.string().optional(),
  text: z
    .string({ required_error: 'Step text is required' })
    .trim()
    .min(1, 'Step text cannot be empty')
    .max(240, 'Step text cannot exceed 240 characters'),
  completed: z.boolean().optional().default(false),
});

const taskBodySchema = z.object({
  title: z
    .string({ required_error: 'Task title is required' })
    .trim()
    .min(1, 'Task title cannot be empty')
    .max(160, 'Task title cannot exceed 160 characters'),
  description: z.string().trim().max(4000, 'Description cannot exceed 4000 characters').optional(),
  status: z.enum(TASK_STATUSES).optional(),
  priority: z.enum(TASK_PRIORITIES).optional(),
  dueDate: dueDateSchema,
  category: categoryRefSchema,
  steps: z.array(stepSchema).max(30, 'Maximum 30 steps per task').optional(),
  aiAssisted: z.boolean().optional(),
});

export const createTaskSchema = z.object({
  body: taskBodySchema,
});

export const updateTaskSchema = z.object({
  params: z.object({ id: objectIdSchema }),
  body: taskBodySchema
    .partial()
    .refine((data) => Object.keys(data).length > 0, {
      message: 'Provide at least one task field to update',
    }),
});

export const taskIdParamSchema = z.object({
  params: z.object({ id: objectIdSchema }),
});

export const listTasksQuerySchema = z.object({
  query: z.object({
    search: z.string().trim().max(120).optional(),
    status: z.enum(['all', ...TASK_STATUSES]).optional().default('all'),
    priority: z.enum(['all', ...TASK_PRIORITIES]).optional().default('all'),
    category: z
      .union([z.literal('all'), z.literal('uncategorized'), objectIdSchema])
      .optional()
      .default('all'),
    overdue: z.enum(['true', 'false']).optional(),
    sortBy: z
      .enum(['createdAt', 'updatedAt', 'dueDate', 'priority', 'title'])
      .optional()
      .default('createdAt'),
    sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
    page: z.coerce.number().int().min(1).optional().default(1),
    limit: z.coerce.number().int().min(1).max(100).optional().default(50),
  }),
});
