import { loginUser, registerUser } from '../services/auth.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const createAuthController = (config) => ({
  register: asyncHandler(async (req, res) => {
    const data = await registerUser(req.body, config);
    res.status(201).json({ success: true, data });
  }),

  login: asyncHandler(async (req, res) => {
    const data = await loginUser(req.body, config);
    res.status(200).json({ success: true, data });
  }),

  me: asyncHandler(async (req, res) => {
    res.status(200).json({ success: true, data: { user: req.user.toJSON() } });
  }),
});
