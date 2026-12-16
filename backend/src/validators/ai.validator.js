import { z } from 'zod';
import { TASK_PRIORITIES } from '../models/Task.js';

export const generateDescriptionSchema = z.object({
  body: z.object({
    title: z
      .string({ required_error: 'Task title is required' })
      .trim()
      .min(2, 'Provide a title of at least 2 characters for AI generation')
      .max(160, 'Task title cannot exceed 160 characters'),
    categoryName: z.string().trim().max(40).optional(),
    priority: z.enum(TASK_PRIORITIES).optional(),
    context: z.string().trim().max(500).optional(),
  }),
});

export const breakdownTaskSchema = z.object({
  body: z.object({
    title: z
      .string({ required_error: 'Task title is required' })
      .trim()
      .min(2, 'Provide a title of at least 2 characters to break down')
      .max(160, 'Task title cannot exceed 160 characters'),
    description: z.string().trim().max(4000).optional().default(''),
    maxSteps: z.coerce.number().int().min(3).max(8).optional().default(5),
  }),
});

export const dailyBriefSchema = z.object({
  body: z
    .object({
      focusArea: z.string().trim().max(120).optional(),
    })
    .optional()
    .default({}),
});
