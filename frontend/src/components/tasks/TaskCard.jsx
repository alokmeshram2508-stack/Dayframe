import { Calendar, Check, ListChecks, Pencil, Trash2 } from 'lucide-react';
import { getDueDateMeta } from '../../utils/date.js';
import { PRIORITY_META, STATUS_META } from '../../utils/taskHelpers.js';

export const TaskCard = ({ task, onToggleComplete, onView, onEdit, onDelete }) => {
  const statusMeta = STATUS_META[task.status] || STATUS_META.todo;
  const priorityMeta = PRIORITY_META[task.priority] || PRIORITY_META.medium;
  const dueMeta = getDueDateMeta(task.dueDate, task.status);
  const completedSteps = (task.steps || []).filter((s) => s.completed).length;
  const totalSteps = (task.steps || []).length;

  return (
    <article className={`card task-card ${task.status === 'completed' ? 'is-completed' : ''}`}>
      <div className="task-card-main">
        <button
          type="button"
          className={`task-check-btn ${
            task.status === 'completed'
              ? 'checked'
              : task.status === 'in_progress'
                ? 'in-progress'
                : ''
          }`}
          onClick={() => onToggleComplete(task)}
          aria-label={
            task.status === 'completed'
              ? `Mark "${task.title}" as to do`
              : `Mark "${task.title}" as completed`
          }
          title={task.status === 'completed' ? 'Mark as To Do' : 'Mark as Completed'}
        >
          {task.status === 'completed' && <Check size={14} strokeWidth={3} />}
          {task.status === 'in_progress' && (
            <span
              style={{
                width: 7,
                height: 7,
                borderRadius: '50%',
                backgroundColor: 'currentColor',
              }}
            />
          )}
        </button>

        <div className="task-body">
          <div className="task-title-row">
            <button type="button" className="task-title-btn" onClick={() => onView(task)}>
              {task.title}
            </button>
          </div>

          {task.description && <p className="task-desc">{task.description}</p>}

          <div className="task-meta-row">
            <span className={`badge ${statusMeta.badgeClass}`}>{statusMeta.label}</span>
            <span className={`badge ${priorityMeta.badgeClass}`}>{priorityMeta.label}</span>

            {task.category && (
              <span className="badge badge-neutral">
                <span
                  className="cat-dot"
                  style={{ width: 8, height: 8, backgroundColor: task.category.color }}
                />
                {task.category.name}
              </span>
            )}

            {dueMeta && (
              <span className={`badge badge-${dueMeta.tone}`}>
                <Calendar size={11} />
                {dueMeta.label}
              </span>
            )}

            {totalSteps > 0 && (
              <span className="badge badge-neutral">
                <ListChecks size={12} />
                {completedSteps}/{totalSteps} steps
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="task-actions">
        <button
          type="button"
          className="icon-btn"
          onClick={() => onEdit(task)}
          aria-label={`Edit ${task.title}`}
          title="Edit task"
        >
          <Pencil size={15} />
        </button>
        <button
          type="button"
          className="icon-btn danger"
          onClick={() => onDelete(task)}
          aria-label={`Delete ${task.title}`}
          title="Delete task"
        >
          <Trash2 size={15} />
        </button>
      </div>
    </article>
  );
};
