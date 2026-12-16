import { useState } from 'react';
import {
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  GripVertical,
  ListChecks,
  Pencil,
  Play,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { getDueDateMeta } from '../../utils/date.js';
import { getStepProgress, PRIORITY_META, STATUS_META } from '../../utils/taskHelpers.js';

export const TaskCard = ({
  task,
  variant = 'list',
  draggable = false,
  isDragging = false,
  onDragStart,
  onDragEnd,
  onStatusChange,
  onToggleStep,
  onView,
  onEdit,
  onDelete,
}) => {
  const [stepsExpanded, setStepsExpanded] = useState(false);

  const statusMeta = STATUS_META[task.status] || STATUS_META.todo;
  const priorityMeta = PRIORITY_META[task.priority] || PRIORITY_META.medium;
  const dueMeta = getDueDateMeta(task.dueDate, task.status);
  const { total: totalSteps, completed: completedSteps, percent: stepPercent } = getStepProgress(
    task.steps
  );
  const previewDescription = task.description
    ? task.description.replace(/\s*\n+\s*/g, ' · ').trim()
    : '';

  const handlePrimaryCircleClick = () => {
    const nextStatus = task.status === 'completed' ? 'todo' : 'completed';
    onStatusChange(task, nextStatus);
  };

  const isBoard = variant === 'board';

  return (
    <article
      className={`card task-card ${isBoard ? 'task-card-board' : ''} priority-${
        task.priority || 'medium'
      } ${task.status === 'completed' ? 'is-completed' : ''} ${isDragging ? 'is-dragging' : ''}`}
      draggable={draggable}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
    >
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
          onClick={handlePrimaryCircleClick}
          aria-label={
            task.status === 'completed'
              ? `Reopen "${task.title}"`
              : `Mark "${task.title}" as completed`
          }
          title={task.status === 'completed' ? 'Reopen task' : 'Complete task'}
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
            {isBoard && draggable && (
              <span className="kanban-drag-handle" aria-hidden="true" title="Drag to move column">
                <GripVertical size={14} />
              </span>
            )}
          </div>

          {previewDescription && <p className="task-desc">{previewDescription}</p>}

          <div className="task-meta-row">
            {!isBoard && <span className={`badge ${statusMeta.badgeClass}`}>{statusMeta.label}</span>}
            <span className={`badge ${priorityMeta.badgeClass}`}>{priorityMeta.label}</span>

            {task.aiAssisted && (
              <span className="badge badge-ai" title="Planned with AI assistance">
                <Sparkles size={11} />
                AI Plan
              </span>
            )}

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
              <button
                type="button"
                className="badge badge-neutral step-toggle-pill"
                onClick={() => setStepsExpanded((prev) => !prev)}
                aria-expanded={stepsExpanded}
                title="Show or hide checklist steps"
              >
                <ListChecks size={12} />
                <span>
                  {completedSteps}/{totalSteps} steps ({stepPercent}%)
                </span>
                {stepsExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
              </button>
            )}
          </div>

          {totalSteps > 0 && (
            <div className="task-inline-progress" aria-label={`Task progress ${stepPercent}%`}>
              <div className="mini-track" style={{ flex: 1 }}>
                <div
                  className="mini-fill mini-fill-gradient"
                  style={{
                    width: `${stepPercent}%`,
                    background:
                      stepPercent === 100
                        ? 'var(--success)'
                        : 'linear-gradient(90deg, var(--accent), #06b6d4)',
                  }}
                />
              </div>
              <span className="task-inline-pct">{stepPercent}%</span>
            </div>
          )}

          {totalSteps > 0 && stepsExpanded && (
            <div className="task-inline-steps">
              {task.steps.map((step, index) => (
                <label key={step.id || index} className="inline-step-item">
                  <input
                    type="checkbox"
                    checked={Boolean(step.completed)}
                    onChange={() => onToggleStep(task, index)}
                  />
                  <span className={`step-text ${step.completed ? 'done' : ''}`}>{step.text}</span>
                </label>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className={`task-actions ${isBoard ? 'task-actions-board' : ''}`}>
        <div className="task-actions-primary">
          {task.status === 'todo' && (
            <button
              type="button"
              className="btn btn-soft btn-sm"
              onClick={() => onStatusChange(task, 'in_progress')}
              title="Start working on this task"
            >
              <Play size={13} />
              <span>Start</span>
            </button>
          )}

          {task.status !== 'completed' ? (
            <button
              type="button"
              className="btn btn-complete btn-sm"
              onClick={() => onStatusChange(task, 'completed')}
              title="Mark task complete"
            >
              <CheckCircle2 size={14} />
              <span>Complete</span>
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onStatusChange(task, totalSteps > 0 ? 'in_progress' : 'todo')}
              title="Reopen task"
            >
              <RotateCcw size={13} />
              <span>Reopen</span>
            </button>
          )}
        </div>

        <div className="task-actions-icons">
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
      </div>
    </article>
  );
};
