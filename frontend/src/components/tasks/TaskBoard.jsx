import { useState } from 'react';
import { CheckCircle2, CircleDot, ClipboardList, Clock, Plus, SearchX } from 'lucide-react';
import { Alert } from '../common/Alert.jsx';
import { EmptyState } from '../common/EmptyState.jsx';
import { TaskCard } from './TaskCard.jsx';

const COLUMNS = [
  {
    id: 'todo',
    label: 'To Do',
    toneClass: 'kanban-col-todo',
    icon: CircleDot,
    emptyText: 'Drag a task here or add a new item.',
  },
  {
    id: 'in_progress',
    label: 'In Progress',
    toneClass: 'kanban-col-progress',
    icon: Clock,
    emptyText: 'Click Start or drag a task here to begin.',
  },
  {
    id: 'completed',
    label: 'Completed',
    toneClass: 'kanban-col-done',
    icon: CheckCircle2,
    emptyText: 'Finished tasks appear here.',
  },
];

export const TaskBoard = ({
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
  const [draggingId, setDraggingId] = useState(null);
  const [dragOverCol, setDragOverCol] = useState(null);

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
      <div className="kanban-board" aria-label="Loading task board">
        {COLUMNS.map((col) => (
          <div key={col.id} className={`kanban-column ${col.toneClass}`}>
            <div className="kanban-col-header">
              <div className="skeleton" style={{ height: 18, width: 110 }} />
              <div className="skeleton" style={{ height: 22, width: 28, borderRadius: 999 }} />
            </div>
            <div className="kanban-col-body">
              {[1, 2].map((item) => (
                <div key={item} className="card task-card task-card-board">
                  <div style={{ display: 'grid', gap: '0.55rem', width: '100%' }}>
                    <div className="skeleton" style={{ height: 16, width: '70%' }} />
                    <div className="skeleton" style={{ height: 12, width: '90%' }} />
                    <div className="skeleton" style={{ height: 20, width: '50%' }} />
                  </div>
                </div>
              ))}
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
          <button type="button" className="btn btn-primary" onClick={() => onNewTask('todo')}>
            <Plus size={16} />
            <span>Create your first task</span>
          </button>
        }
      />
    );
  }

  const grouped = {
    todo: [],
    in_progress: [],
    completed: [],
  };
  for (const task of tasks) {
    const bucket = grouped[task.status] ? task.status : 'todo';
    grouped[bucket].push(task);
  }

  const handleDragStart = (e, task) => {
    setDraggingId(task.id);
    if (e.dataTransfer) {
      e.dataTransfer.setData('text/plain', task.id);
      e.dataTransfer.effectAllowed = 'move';
    }
  };

  const handleDragEnd = () => {
    setDraggingId(null);
    setDragOverCol(null);
  };

  const handleDrop = (e, columnId) => {
    e.preventDefault();
    const droppedId = e.dataTransfer?.getData('text/plain') || draggingId;
    setDragOverCol(null);
    setDraggingId(null);
    if (!droppedId) return;
    const task = tasks.find((item) => item.id === droppedId);
    if (task && task.status !== columnId) {
      onStatusChange(task, columnId);
    }
  };

  return (
    <section className="kanban-board" aria-label="Task Kanban board">
      {COLUMNS.map((col) => {
        const Icon = col.icon;
        const colTasks = grouped[col.id] || [];
        const isOver = dragOverCol === col.id;

        return (
          <div
            key={col.id}
            className={`kanban-column ${col.toneClass} ${isOver ? 'is-drag-over' : ''}`}
            onDragOver={(e) => {
              e.preventDefault();
              if (dragOverCol !== col.id) setDragOverCol(col.id);
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) {
                setDragOverCol(null);
              }
            }}
            onDrop={(e) => handleDrop(e, col.id)}
            aria-label={`${col.label} column`}
          >
            <header className="kanban-col-header">
              <div className="kanban-col-title-wrap">
                <span className="kanban-col-icon">
                  <Icon size={15} />
                </span>
                <h3>{col.label}</h3>
                <span className="kanban-col-count">{colTasks.length}</span>
              </div>
              <button
                type="button"
                className="icon-btn kanban-add-btn"
                onClick={() => onNewTask(col.id)}
                title={`Add task to ${col.label}`}
                aria-label={`Add task to ${col.label}`}
              >
                <Plus size={14} />
              </button>
            </header>

            <div className="kanban-col-body">
              {colTasks.length === 0 ? (
                <div className="kanban-col-empty">
                  <p>{col.emptyText}</p>
                </div>
              ) : (
                colTasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    variant="board"
                    draggable={true}
                    isDragging={draggingId === task.id}
                    onDragStart={(e) => handleDragStart(e, task)}
                    onDragEnd={handleDragEnd}
                    onStatusChange={onStatusChange}
                    onToggleStep={onToggleStep}
                    onView={onView}
                    onEdit={onEdit}
                    onDelete={onDelete}
                  />
                ))
              )}
            </div>
          </div>
        );
      })}
    </section>
  );
};
