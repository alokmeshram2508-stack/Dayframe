import {
  createTask,
  deleteTask,
  getTaskById,
  getTaskStats,
  listTasks,
  updateTask,
} from '../services/task.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getTasks = asyncHandler(async (req, res) => {
  const result = await listTasks(req.user._id, req.validated.query);
  res.status(200).json({ success: true, data: result });
});

export const getStats = asyncHandler(async (req, res) => {
  const stats = await getTaskStats(req.user._id);
  res.status(200).json({ success: true, data: stats });
});

export const getTask = asyncHandler(async (req, res) => {
  const task = await getTaskById(req.user._id, req.params.id);
  res.status(200).json({ success: true, data: { task } });
});

export const postTask = asyncHandler(async (req, res) => {
  const task = await createTask(req.user._id, req.body);
  res.status(201).json({ success: true, data: { task } });
});

export const patchTask = asyncHandler(async (req, res) => {
  const task = await updateTask(req.user._id, req.params.id, req.body);
  res.status(200).json({ success: true, data: { task } });
});

export const removeTask = asyncHandler(async (req, res) => {
  const result = await deleteTask(req.user._id, req.params.id);
  res.status(200).json({ success: true, data: result });
});
