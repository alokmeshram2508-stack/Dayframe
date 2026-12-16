import { ClipboardList, Plus, SearchX } from 'lucide-react';
import { Alert } from '../common/Alert.jsx';
import { EmptyState } from '../common/EmptyState.jsx';
import { TaskCard } from './TaskCard.jsx';

export const TaskList = ({
  tasks,
  loading,
  error,
  hasActiveFilters,
  onRetry,
  onResetFilters,
  onNewTask,
  onStatusChange,
  onToggleStep,
  onView,
  onEdit,
  onDelete,
}) => {
  if (error) {
    return (
      <Alert
        variant="error"
        message={error}
        action={
          <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>
            Retry
          </button>
        }
      />
    );
  }

  if (loading && tasks.length === 0) {
    return (
      <div className="task-list" aria-label="Loading tasks">
        {[1, 2, 3].map((item) => (
          <div key={item} className="card task-card">
            <div style={{ width: '100%', display: 'grid', gap: '0.6rem' }}>
              <div className="skeleton" style={{ height: 18, width: '48%' }} />
              <div className="skeleton" style={{ height: 14, width: '78%' }} />
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <div className="skeleton" style={{ height: 22, width: 70 }} />
                <div className="skeleton" style={{ height: 22, width: 70 }} />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (tasks.length === 0) {
    if (hasActiveFilters) {
      return (
        <EmptyState
          icon={SearchX}
          title="No matching tasks found"
          description="Try clearing your search query or adjusting status, priority, or category filters."
          action={
            <button type="button" className="btn btn-secondary" onClick={onResetFilters}>
              Clear all filters
            </button>
          }
        />
      );
    }

    return (
      <EmptyState
        icon={ClipboardList}
        title="No tasks yet"
        description="Add a task above in one click, or open the full form to set a deadline and action steps."
        action={
          <button type="button" className="btn btn-primary" onClick={onNewTask}>
            <Plus size={16} />
            <span>Create your first task</span>
          </button>
        }
      />
    );
  }

  return (
    <div className="task-list" aria-label="Task list">
      {tasks.map((task) => (
        <TaskCard
          key={task.id}
          task={task}
          onStatusChange={onStatusChange}
          onToggleStep={onToggleStep}
          onView={onView}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}
    </div>
  );
};
