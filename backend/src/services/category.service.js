import mongoose from 'mongoose';
import { Category } from '../models/Category.js';
import { Task } from '../models/Task.js';
import { AppError } from '../utils/AppError.js';

/**
 * Lists all categories belonging to a user, annotated with each category's task count.
 * @param {string | mongoose.Types.ObjectId} userId
 */
export const listCategories = async (userId) => {
  const ownerId = new mongoose.Types.ObjectId(userId);
  const [categories, counts] = await Promise.all([
    Category.find({ user: ownerId }).sort({ nameNormalized: 1 }),
    Task.aggregate([
      { $match: { user: ownerId, category: { $ne: null } } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]),
  ]);

  const countMap = new Map(counts.map((item) => [item._id.toString(), item.count]));

  return categories.map((cat) => {
    const json = cat.toJSON();
    return {
      ...json,
      taskCount: countMap.get(json.id) || 0,
    };
  });
};

/**
 * Creates a new category scoped to the authenticated user.
 */
export const createCategory = async (userId, input) => {
  const category = await Category.create({
    ...input,
    user: userId,
  });
  return { ...category.toJSON(), taskCount: 0 };
};

/**
 * Updates an owned category.
 */
export const updateCategory = async (userId, categoryId, updates) => {
  const category = await Category.findOne({ _id: categoryId, user: userId });
  if (!category) {
    throw new AppError('Category not found.', 404, 'CATEGORY_NOT_FOUND');
  }

  if (updates.name !== undefined) category.name = updates.name;
  if (updates.color !== undefined) category.color = updates.color;
  if (updates.icon !== undefined) category.icon = updates.icon;

  await category.save();
  const taskCount = await Task.countDocuments({ user: userId, category: category._id });
  return { ...category.toJSON(), taskCount };
};

/**
 * Deletes an owned category and clears category references on affected tasks.
 */
export const deleteCategory = async (userId, categoryId) => {
  const category = await Category.findOne({ _id: categoryId, user: userId });
  if (!category) {
    throw new AppError('Category not found.', 404, 'CATEGORY_NOT_FOUND');
  }

  await Task.updateMany({ user: userId, category: category._id }, { $set: { category: null } });
  await category.deleteOne();
  return { deletedId: categoryId };
};
