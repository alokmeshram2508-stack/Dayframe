import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { verifyAuthToken } from '../utils/jwt.js';

/**
 * Creates JWT authentication middleware bound to runtime JWT secret config.
 * @param {string} jwtSecret
 * @returns {import('express').RequestHandler}
 */
export const createAuthMiddleware = (jwtSecret) =>
  asyncHandler(async (req, _res, next) => {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      throw new AppError('Authentication required. Please sign in.', 401, 'UNAUTHORIZED');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new AppError('Authentication token is missing.', 401, 'UNAUTHORIZED');
    }

    let decoded;
    try {
      decoded = verifyAuthToken(token, jwtSecret);
    } catch {
      throw new AppError('Your session is invalid or has expired. Please sign in again.', 401, 'INVALID_TOKEN');
    }

    const user = await User.findById(decoded.sub);
    if (!user) {
      throw new AppError('User account no longer exists.', 401, 'UNAUTHORIZED');
    }

    req.user = user;
    next();
  });
