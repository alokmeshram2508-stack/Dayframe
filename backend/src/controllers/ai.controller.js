import {
  breakdownTaskIntoSteps,
  generateDailyFocusBrief,
  generateTaskDescription,
} from '../services/ai/ai.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const createAiController = (config) => ({
  generateDescription: asyncHandler(async (req, res) => {
    const result = await generateTaskDescription(req.body, config.ai);
    res.status(200).json({ success: true, data: result });
  }),

  breakdownTask: asyncHandler(async (req, res) => {
    const result = await breakdownTaskIntoSteps(req.body, config.ai);
    res.status(200).json({ success: true, data: result });
  }),

  dailyBrief: asyncHandler(async (req, res) => {
    const result = await generateDailyFocusBrief(req.user._id, req.body || {}, config.ai);
    res.status(200).json({ success: true, data: result });
  }),
});
