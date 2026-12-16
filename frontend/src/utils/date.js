/**
 * Formats an ISO date string into YYYY-MM-DD for HTML date inputs.
 */
export const toDateInputValue = (isoString) => {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
};

/**
 * Classifies a task deadline relative to the current time.
 * @returns {{ label: string, tone: 'danger' | 'warning' | 'neutral' | 'success', isOverdue: boolean } | null}
 */
export const getDueDateMeta = (dueDate, status) => {
  if (!dueDate) return null;
  const due = new Date(dueDate);
  if (Number.isNaN(due.getTime())) return null;

  const formatted = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(due);

  if (status === 'completed') {
    return { label: `Due ${formatted}`, tone: 'neutral', isOverdue: false };
  }

  const now = new Date();
  const todayUtc = now.toISOString().slice(0, 10);
  const dueUtc = due.toISOString().slice(0, 10);

  if (due.getTime() < now.getTime()) {
    return { label: `Overdue (${formatted})`, tone: 'danger', isOverdue: true };
  }
  if (dueUtc === todayUtc) {
    return { label: 'Due today', tone: 'warning', isOverdue: false };
  }

  const hoursLeft = (due.getTime() - now.getTime()) / (1000 * 60 * 60);
  if (hoursLeft <= 48) {
    return { label: `Due soon (${formatted})`, tone: 'warning', isOverdue: false };
  }

  return { label: `Due ${formatted}`, tone: 'neutral', isOverdue: false };
};

export const getTimeGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
};
