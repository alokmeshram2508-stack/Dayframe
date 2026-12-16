import { Task } from '../../models/Task.js';
import { getTaskStats } from '../task.service.js';
import { invokeExternalAiJson } from './external.provider.js';
import { mockAiProvider } from './mock.provider.js';

const shouldUseExternalAi = (aiConfig) =>
  Boolean(aiConfig?.apiKey) && (aiConfig.provider === 'openai' || aiConfig.provider === 'gemini');

const extractStepText = (item) => {
  if (typeof item === 'string') return item;
  if (item && typeof item === 'object') {
    return item.text || item.step || item.title || item.description || '';
  }
  return '';
};

/**
 * Generates an actionable task description, suggested priority, and time estimate.
 */
export const generateTaskDescription = async (input, aiConfig) => {
  if (!shouldUseExternalAi(aiConfig)) {
    return mockAiProvider.generateDescription(input);
  }

  const parsed = await invokeExternalAiJson(aiConfig, {
    systemPrompt:
      'You are a concise productivity coach. Respond ONLY with valid JSON: {"description": string, "suggestedPriority": "low"|"medium"|"high"|"urgent", "estimatedMinutes": number}.',
    userPrompt: `Create a clear, actionable task description with a short "Checklist:" bullet list for:
Title: ${input.title}
Category: ${input.categoryName || 'General'}
Current Priority: ${input.priority || 'unspecified'}
Extra Context: ${input.context || 'none'}`,
  });

  const validPriorities = new Set(['low', 'medium', 'high', 'urgent']);
  const description = String(parsed.description || '').trim().slice(0, 4000);
  if (!description) {
    return mockAiProvider.generateDescription(input);
  }

  return {
    description,
    suggestedPriority: validPriorities.has(parsed.suggestedPriority)
      ? parsed.suggestedPriority
      : input.priority || 'medium',
    estimatedMinutes: Number(parsed.estimatedMinutes) > 0 ? Number(parsed.estimatedMinutes) : 45,
    provider: aiConfig.provider,
    mode: 'live',
    notice: `Drafted via ${aiConfig.provider}.`,
  };
};

/**
 * Breaks a task down into smaller sequential checklist steps.
 */
export const breakdownTaskIntoSteps = async (input, aiConfig) => {
  if (!shouldUseExternalAi(aiConfig)) {
    return mockAiProvider.breakdownTask(input);
  }

  const maxSteps = input.maxSteps || 5;
  const parsed = await invokeExternalAiJson(aiConfig, {
    systemPrompt:
      'You break large tasks into concrete sequential action steps. Respond ONLY with valid JSON: {"summary": string, "steps": string[]}.',
    userPrompt: `Break this task into ${maxSteps} concrete, concise action steps (each under 120 chars):
Title: ${input.title}
Description: ${input.description || 'none'}`,
  });

  const rawSteps = Array.isArray(parsed.steps) ? parsed.steps : [];
  const steps = rawSteps
    .map((item) => String(extractStepText(item) || '').trim().slice(0, 240))
    .filter(Boolean)
    .slice(0, maxSteps)
    .map((text) => ({ text, completed: false }));

  if (steps.length === 0) {
    return mockAiProvider.breakdownTask(input);
  }

  return {
    steps,
    summary: String(parsed.summary || `Generated ${steps.length} action steps.`).trim(),
    provider: aiConfig.provider,
    mode: 'live',
    notice: `Suggested ${steps.length} steps via ${aiConfig.provider}.`,
  };
};

/**
 * Generates personalized daily productivity focus suggestions based on the user's tasks in MongoDB.
 */
export const generateDailyFocusBrief = async (userId, { focusArea }, aiConfig) => {
  const [taskDocs, stats] = await Promise.all([
    Task.find({ user: userId, status: { $ne: 'completed' } })
      .populate('category', 'name')
      .sort({ priorityRank: -1, dueDate: 1, createdAt: -1 })
      .limit(25),
    getTaskStats(userId),
  ]);

  const tasks = taskDocs.map((doc) => doc.toJSON());

  if (!shouldUseExternalAi(aiConfig)) {
    return mockAiProvider.generateDailyBrief({ tasks, stats, focusArea });
  }

  const compactTasks = tasks.slice(0, 12).map((t) => ({
    id: t.id,
    title: t.title,
    priority: t.priority,
    status: t.status,
    category: t.category?.name || 'Uncategorized',
    dueDate: t.dueDate,
  }));

  const parsed = await invokeExternalAiJson(aiConfig, {
    systemPrompt:
      'You are a practical productivity assistant. Respond ONLY with valid JSON: {"headline": string, "focusRecommendation": string, "recommendedTaskIds": string[], "tips": string[]}.',
    userPrompt: `Analyze these open tasks and suggest top priorities:
Focus area: ${focusArea || 'general'}
Stats: ${JSON.stringify(stats.summary)}
Tasks: ${JSON.stringify(compactTasks)}`,
  });

  const taskMap = new Map(tasks.map((task) => [task.id, task]));
  const ids = Array.isArray(parsed.recommendedTaskIds) ? parsed.recommendedTaskIds : [];
  let recommendedTasks = ids
    .map((id) => taskMap.get(String(id)))
    .filter(Boolean)
    .slice(0, 3)
    .map((task) => ({
      id: task.id,
      title: task.title,
      priority: task.priority,
      status: task.status,
      reason: `${task.priority} priority`,
    }));

  if (recommendedTasks.length === 0 && tasks.length > 0) {
    recommendedTasks = tasks.slice(0, 3).map((task) => ({
      id: task.id,
      title: task.title,
      priority: task.priority,
      status: task.status,
      reason: `${task.priority} priority`,
    }));
  }

  return {
    headline: String(parsed.headline || 'Focus on your highest-impact task first.').trim(),
    focusRecommendation: String(parsed.focusRecommendation || '').trim(),
    recommendedTasks,
    tips: Array.isArray(parsed.tips) ? parsed.tips.map(String).filter(Boolean).slice(0, 3) : [],
    provider: aiConfig.provider,
    mode: 'live',
    notice: '',
  };
};
