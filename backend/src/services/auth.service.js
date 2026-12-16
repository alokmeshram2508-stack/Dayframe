import { Category } from '../models/Category.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { signAuthToken } from '../utils/jwt.js';

const DEFAULT_CATEGORIES = [
  { name: 'Work', color: '#4f46e5', icon: 'briefcase' },
  { name: 'Personal', color: '#0d9488', icon: 'user' },
  { name: 'Learning', color: '#d97706', icon: 'book-open' },
  { name: 'Health', color: '#e11d48', icon: 'heart' },
];

/**
 * Registers a new user account, seeds starter categories, and issues a JWT.
 * @param {{ name: string, email: string, password: string }} input
 * @param {{ jwtSecret: string, jwtExpiresIn: string }} config
 */
export const registerUser = async ({ name, email, password }, config) => {
  const existing = await User.exists({ email });
  if (existing) {
    throw new AppError('An account with this email already exists.', 409, 'EMAIL_IN_USE');
  }

  const user = await User.create({ name, email, password });

  await Category.insertMany(
    DEFAULT_CATEGORIES.map((category) => ({
      ...category,
      user: user._id,
    }))
  );

  const token = signAuthToken(
    { userId: user._id.toString(), email: user.email },
    config.jwtSecret,
    config.jwtExpiresIn
  );

  return { token, user: user.toJSON() };
};

/**
 * Authenticates an existing user and issues a JWT.
 * @param {{ email: string, password: string }} input
 * @param {{ jwtSecret: string, jwtExpiresIn: string }} config
 */
export const loginUser = async ({ email, password }, config) => {
  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  const token = signAuthToken(
    { userId: user._id.toString(), email: user.email },
    config.jwtSecret,
    config.jwtExpiresIn
  );

  return { token, user: user.toJSON() };
};
