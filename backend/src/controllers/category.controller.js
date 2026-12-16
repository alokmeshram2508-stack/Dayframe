import {
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
} from '../services/category.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getCategories = asyncHandler(async (req, res) => {
  const categories = await listCategories(req.user._id);
  res.status(200).json({ success: true, data: { categories } });
});

export const postCategory = asyncHandler(async (req, res) => {
  const category = await createCategory(req.user._id, req.body);
  res.status(201).json({ success: true, data: { category } });
});

export const patchCategory = asyncHandler(async (req, res) => {
  const category = await updateCategory(req.user._id, req.params.id, req.body);
  res.status(200).json({ success: true, data: { category } });
});

export const removeCategory = asyncHandler(async (req, res) => {
  const result = await deleteCategory(req.user._id, req.params.id);
  res.status(200).json({ success: true, data: result });
});
