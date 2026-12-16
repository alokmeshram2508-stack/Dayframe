import { ZodError } from 'zod';
import { AppError } from '../utils/AppError.js';

/**
 * Validates request body, query, and params against a Zod object schema.
 * Stores normalized output in req.validated while updating req.body and req.params.
 * @param {import('zod').ZodTypeAny} schema
 * @returns {import('express').RequestHandler}
 */
export const validate = (schema) => (req, _res, next) => {
  try {
    const parsed = schema.parse({
      body: req.body,
      query: req.query,
      params: req.params,
    });

    req.validated = parsed;
    if (parsed.body !== undefined) req.body = parsed.body;
    if (parsed.params !== undefined) req.params = parsed.params;

    next();
  } catch (error) {
    if (error instanceof ZodError) {
      const details = error.errors.map((issue) => ({
        field: issue.path.filter((part) => part !== 'body' && part !== 'query' && part !== 'params').join('.'),
        message: issue.message,
      }));
      return next(
        new AppError(
          details[0]?.message || 'Request validation failed',
          400,
          'VALIDATION_ERROR',
          details
        )
      );
    }
    return next(error);
  }
};
