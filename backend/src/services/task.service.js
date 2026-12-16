import mongoose from 'mongoose';
import { Category } from '../models/Category.js';
import { Task } from '../models/Task.js';
import { AppError } from '../utils/AppError.js';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Normalizes dueDate inputs so date-only strings (YYYY-MM-DD) expire at end-of-day UTC
 * rather than marking same-day tasks overdue at 00:01.
 */
const normalizeDueDate = (value) => {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Date(`${value}T23:59:59.999Z`);
  }
  return new Date(value);
};

const verifyUserCategory = async (userId, categoryId) => {
  if (categoryId === undefined || categoryId === null) return categoryId;
  const exists = await Category.exists({ _id: categoryId, user: userId });
  if (!exists) {
    throw new AppError(
      'Selected category does not exist or does not belong to your account.',
      400,
      'INVALID_CATEGORY'
    );
  }
  return categoryId;
};

const populateCategory = (query) => query.populate('category', 'name color icon');

/**
 * Lists user tasks with filtering, search, sorting, and pagination.
 */
export const listTasks = async (userId, queryParams) => {
  const ownerId = new mongoose.Types.ObjectId(userId);
  const { search, status, priority, category, overdue, sortBy, sortOrder, page, limit } =
    queryParams;

  const filter = { user: ownerId };

  if (status && status !== 'all') {
    filter.status = status;
  }
  if (priority && priority !== 'all') {
    filter.priority = priority;
  }
  if (category === 'uncategorized') {
    filter.category = null;
  } else if (category && category !== 'all') {
    filter.category = new mongoose.Types.ObjectId(category);
  }
  if (overdue === 'true') {
    filter.dueDate = { $lt: new Date(), $ne: null };
    if (!filter.status) {
      filter.status = { $ne: 'completed' };
    }
  }
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ title: pattern }, { description: pattern }];
  }

  const direction = sortOrder === 'asc' ? 1 : -1;
  const skip = (page - 1) * limit;

  let tasks;
  let total;

  if (sortBy === 'dueDate') {
    // Keep tasks with explicit deadlines before tasks without deadlines when sorting by due date.
    const [result] = await Task.aggregate([
      { $match: filter },
      {
        $addFields: {
          hasDueDateRank: { $cond: [{ $ifNull: ['$dueDate', false] }, 0, 1] },
        },
      },
      {
        $facet: {
          items: [
            { $sort: { hasDueDateRank: 1, dueDate: direction, createdAt: -1 } },
            { $skip: skip },
            { $limit: limit },
          ],
          meta: [{ $count: 'total' }],
        },
      },
    ]);

    total = result?.meta?.[0]?.total || 0;
    const rawIds = (result?.items || []).map((item) => item._id);
    const fetchedDocs = await populateCategory(Task.find({ _id: { $in: rawIds } }));
    const docMap = new Map(fetchedDocs.map((doc) => [doc._id.toString(), doc]));
    tasks = rawIds.map((id) => docMap.get(id.toString())).filter(Boolean);
  } else {
    const sortFieldMap = {
      createdAt: { createdAt: direction },
      updatedAt: { updatedAt: direction },
      priority: { priorityRank: direction, createdAt: -1 },
      title: { title: direction, createdAt: -1 },
    };

    const sortSpec = sortFieldMap[sortBy] || { createdAt: -1 };
    const [docs, count] = await Promise.all([
      populateCategory(Task.find(filter).sort(sortSpec).skip(skip).limit(limit)),
      Task.countDocuments(filter),
    ]);

    tasks = docs;
    total = count;
  }

  return {
    tasks: tasks.map((task) => task.toJSON()),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

/**
 * Fetches a single task owned by the user.
 */
export const getTaskById = async (userId, taskId) => {
  const task = await populateCategory(Task.findOne({ _id: taskId, user: userId }));
  if (!task) {
    throw new AppError('Task not found.', 404, 'TASK_NOT_FOUND');
  }
  return task.toJSON();
};

/**
 * Creates a task owned by the user after verifying category ownership.
 */
export const createTask = async (userId, input) => {
  await verifyUserCategory(userId, input.category);

  const task = await Task.create({
    ...input,
    dueDate: normalizeDueDate(input.dueDate),
    user: userId,
  });

  await task.populate('category', 'name color icon');
  return task.toJSON();
};

/**
 * Updates an owned task, preserving user isolation and derived status timestamps.
 */
export const updateTask = async (userId, taskId, updates) => {
  const task = await Task.findOne({ _id: taskId, user: userId });
  if (!task) {
    throw new AppError('Task not found.', 404, 'TASK_NOT_FOUND');
  }

  if (updates.category !== undefined) {
    await verifyUserCategory(userId, updates.category);
    task.category = updates.category;
  }
  if (updates.title !== undefined) task.title = updates.title;
  if (updates.description !== undefined) task.description = updates.description;
  if (updates.status !== undefined) task.status = updates.status;
  if (updates.priority !== undefined) task.priority = updates.priority;
  if (updates.dueDate !== undefined) task.dueDate = normalizeDueDate(updates.dueDate);
  if (updates.steps !== undefined) task.steps = updates.steps;
  if (updates.aiAssisted !== undefined) task.aiAssisted = updates.aiAssisted;

  await task.save();
  await task.populate('category', 'name color icon');
  return task.toJSON();
};

/**
 * Deletes an owned task.
 */
export const deleteTask = async (userId, taskId) => {
  const deleted = await Task.findOneAndDelete({ _id: taskId, user: userId });
  if (!deleted) {
    throw new AppError('Task not found.', 404, 'TASK_NOT_FOUND');
  }
  return { deletedId: taskId };
};

/**
 * Computes full-dataset productivity metrics and category/priority breakdowns for a user.
 */
export const getTaskStats = async (userId) => {
  const ownerId = new mongoose.Types.ObjectId(userId);
  const now = new Date();
  const soonCutoff = new Date(now.getTime() + 48 * 60 * 60 * 1000);

  const [aggregated] = await Task.aggregate([
    { $match: { user: ownerId } },
    {
      $facet: {
        summary: [
          {
            $group: {
              _id: null,
              total: { $sum: 1 },
              todo: { $sum: { $cond: [{ $eq: ['$status', 'todo'] }, 1, 0] } },
              inProgress: { $sum: { $cond: [{ $eq: ['$status', 'in_progress'] }, 1, 0] } },
              completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
              overdue: {
                $sum: {
                  $cond: [
                    {
                      $and: [
                        { $ne: ['$status', 'completed'] },
                        { $ne: ['$dueDate', null] },
                        { $lt: ['$dueDate', now] },
                      ],
                    },
                    1,
                    0,
                  ],
                },
              },
              dueSoon: {
                $sum: {
                  $cond: [
                    {
                      $and: [
                        { $ne: ['$status', 'completed'] },
                        { $ne: ['$dueDate', null] },
                        { $gte: ['$dueDate', now] },
                        { $lte: ['$dueDate', soonCutoff] },
                      ],
                    },
                    1,
                    0,
                  ],
                },
              },
              aiAssistedCount: { $sum: { $cond: ['$aiAssisted', 1, 0] } },
              totalSteps: { $sum: { $size: { $ifNull: ['$steps', []] } } },
              completedSteps: {
                $sum: {
                  $size: {
                    $filter: {
                      input: { $ifNull: ['$steps', []] },
                      as: 'step',
                      cond: { $eq: ['$$step.completed', true] },
                    },
                  },
                },
              },
            },
          },
        ],
        byPriority: [
          {
            $group: {
              _id: '$priority',
              total: { $sum: 1 },
              completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
            },
          },
        ],
        byCategory: [
          {
            $group: {
              _id: '$category',
              total: { $sum: 1 },
              completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
            },
          },
          {
            $lookup: {
              from: 'categories',
              localField: '_id',
              foreignField: '_id',
              as: 'categoryInfo',
            },
          },
        ],
      },
    },
  ]);

  const rawSummary = aggregated?.summary?.[0] || {
    total: 0,
    todo: 0,
    inProgress: 0,
    completed: 0,
    overdue: 0,
    dueSoon: 0,
    aiAssistedCount: 0,
    totalSteps: 0,
    completedSteps: 0,
  };

  const completionRate =
    rawSummary.total > 0 ? Math.round((rawSummary.completed / rawSummary.total) * 100) : 0;

  const priorityOrder = ['urgent', 'high', 'medium', 'low'];
  const priorityMap = new Map(
    (aggregated?.byPriority || []).map((item) => [item._id, item])
  );
  const byPriority = priorityOrder.map((priority) => {
    const entry = priorityMap.get(priority);
    return {
      priority,
      total: entry?.total || 0,
      completed: entry?.completed || 0,
    };
  });

  const byCategory = (aggregated?.byCategory || [])
    .map((item) => {
      const cat = item.categoryInfo?.[0];
      return {
        categoryId: item._id ? item._id.toString() : null,
        name: cat?.name || 'Uncategorized',
        color: cat?.color || '#64748b',
        total: item.total,
        completed: item.completed,
      };
    })
    .sort((a, b) => b.total - a.total);

  return {
    summary: {
      total: rawSummary.total,
      todo: rawSummary.todo,
      inProgress: rawSummary.inProgress,
      completed: rawSummary.completed,
      overdue: rawSummary.overdue,
      dueSoon: rawSummary.dueSoon,
      aiAssistedCount: rawSummary.aiAssistedCount,
      totalSteps: rawSummary.totalSteps,
      completedSteps: rawSummary.completedSteps,
      completionRate,
    },
    byPriority,
    byCategory,
  };
};
