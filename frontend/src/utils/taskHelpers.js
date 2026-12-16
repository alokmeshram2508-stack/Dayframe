export const STATUS_META = {
  todo: { label: 'To Do', badgeClass: 'badge-neutral' },
  in_progress: { label: 'In Progress', badgeClass: 'badge-info' },
  completed: { label: 'Completed', badgeClass: 'badge-success' },
};

export const PRIORITY_META = {
  low: { label: 'Low', badgeClass: 'badge-neutral', color: '#64748b' },
  medium: { label: 'Medium', badgeClass: 'badge-info', color: '#0284c7' },
  high: { label: 'High', badgeClass: 'badge-warning', color: '#d97706' },
  urgent: { label: 'Urgent', badgeClass: 'badge-danger', color: '#dc2626' },
};

export const CATEGORY_COLORS = [
  '#4f46e5',
  '#0d9488',
  '#d97706',
  '#e11d48',
  '#0284c7',
  '#7c3aed',
  '#16a34a',
  '#ea580c',
];

/**
 * Computes step completion stats for a task.
 */
export const getStepProgress = (steps = []) => {
  const total = steps.length;
  const completed = steps.filter((step) => step.completed).length;
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
  return { total, completed, percent };
};

/**
 * Returns a task PATCH payload with automatic status transitions when checklist steps are toggled.
 */
export const computeStepUpdatePayload = (task, nextSteps) => {
  const normalized = nextSteps.map((step) => ({
    text: step.text,
    completed: Boolean(step.completed),
  }));
  const { total, completed } = getStepProgress(normalized);

  let nextStatus = task.status;
  if (total > 0 && completed === total) {
    nextStatus = 'completed';
  } else if (completed > 0 && task.status === 'todo') {
    nextStatus = 'in_progress';
  } else if (completed < total && task.status === 'completed') {
    nextStatus = 'in_progress';
  }

  return nextStatus !== task.status
    ? { steps: normalized, status: nextStatus }
    : { steps: normalized };
};

/**
 * Returns a task PATCH payload when changing status directly (syncing steps when completing).
 */
export const computeStatusTransitionPayload = (task, nextStatus) => {
  const existingSteps = task.steps || [];
  if (nextStatus === 'completed' && existingSteps.length > 0) {
    return {
      status: 'completed',
      steps: existingSteps.map((step) => ({ text: step.text, completed: true })),
    };
  }
  return { status: nextStatus };
};
