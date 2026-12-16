import { useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  ListChecks,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import { aiApi } from '../../api/ai.api.js';
import { getDueDateMeta } from '../../utils/date.js';
import {
  computeStatusTransitionPayload,
  computeStepUpdatePayload,
  getStepProgress,
  PRIORITY_META,
  STATUS_META,
} from '../../utils/taskHelpers.js';
import { Alert } from '../common/Alert.jsx';
import { Modal } from '../common/Modal.jsx';
import { Spinner } from '../common/Spinner.jsx';

export const TaskDetailModal = ({
  task,
  isOpen,
  onClose,
  onEdit,
  onDelete,
  onUpdateTask,
}) => {
  const [aiAction, setAiAction] = useState(null);
  const [aiError, setAiError] = useState('');
  const [aiNotice, setAiNotice] = useState('');
  const [updating, setUpdating] = useState(false);
  const [quickStep, setQuickStep] = useState('');

  useEffect(() => {
    if (isOpen) {
      setAiError('');
      setAiNotice('');
      setAiAction(null);
      setQuickStep('');
    }
  }, [isOpen, task?.id]);

  if (!task) return null;

  const priorityMeta = PRIORITY_META[task.priority] || PRIORITY_META.medium;
  const statusMeta = STATUS_META[task.status] || STATUS_META.todo;
  const dueMeta = getDueDateMeta(task.dueDate, task.status);
  const { total: totalSteps, completed: completedSteps, percent: stepPercent } = getStepProgress(
    task.steps
  );

  const handleStatusChange = async (nextStatus) => {
    setUpdating(true);
    try {
      await onUpdateTask(task.id, computeStatusTransitionPayload(task, nextStatus));
    } finally {
      setUpdating(false);
    }
  };

  const handleStepToggle = async (index) => {
    const nextSteps = (task.steps || []).map((step, idx) =>
      idx === index
        ? { text: step.text, completed: !step.completed }
        : { text: step.text, completed: step.completed }
    );
    await onUpdateTask(task.id, computeStepUpdatePayload(task, nextSteps));
  };

  const handleQuickAddStep = async (e) => {
    e.preventDefault();
    const trimmed = quickStep.trim();
    if (!trimmed) return;
    const existing = (task.steps || []).map((s) => ({
      text: s.text,
      completed: Boolean(s.completed),
    }));
    const nextSteps = [...existing, { text: trimmed, completed: false }].slice(0, 30);
    await onUpdateTask(task.id, computeStepUpdatePayload(task, nextSteps));
    setQuickStep('');
  };

  const handleDraftDescription = async () => {
    setAiError('');
    setAiNotice('');
    setAiAction('description');
    try {
      const result = await aiApi.generateDescription({
        title: task.title,
        categoryName: task.category?.name || undefined,
        priority: task.priority,
      });
      await onUpdateTask(task.id, {
        description: result.description,
        aiAssisted: true,
      });
      setAiNotice('Description drafted.');
    } catch (err) {
      setAiError(err.message || 'Could not draft description right now.');
    } finally {
      setAiAction(null);
    }
  };

  const handleGenerateAiSteps = async () => {
    setAiError('');
    setAiNotice('');
    setAiAction('breakdown');
    try {
      const result = await aiApi.breakdown({
        title: task.title,
        description: task.description || '',
        maxSteps: 5,
      });
      const existing = (task.steps || []).map((s) => ({
        text: s.text,
        completed: Boolean(s.completed),
      }));
      const seen = new Set(existing.map((s) => s.text.trim().toLowerCase()));
      const uniqueIncoming = (result.steps || []).filter((step) => {
        const norm = step.text.trim().toLowerCase();
        if (!norm || seen.has(norm)) return false;
        seen.add(norm);
        return true;
      });

      if (uniqueIncoming.length === 0) {
        setAiNotice('Suggested steps are already in this checklist.');
        return;
      }

      const nextSteps = [...existing, ...uniqueIncoming].slice(0, 30);
      await onUpdateTask(task.id, {
        ...computeStepUpdatePayload(task, nextSteps),
        aiAssisted: true,
      });
      setAiNotice(
        `Added ${uniqueIncoming.length} suggested ${uniqueIncoming.length === 1 ? 'step' : 'steps'}.`
      );
    } catch (err) {
      setAiError(err.message || 'Could not suggest action steps.');
    } finally {
      setAiAction(null);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={task.title}
      footer={
        <>
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => {
              onClose();
              onDelete(task);
            }}
          >
            <Trash2 size={14} />
            <span>Delete</span>
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => {
              onClose();
              onEdit(task);
            }}
          >
            <Pencil size={14} />
            <span>Edit Task</span>
          </button>
        </>
      }
    >
      <div className="task-meta-row">
        <span className={`badge ${statusMeta.badgeClass}`}>{statusMeta.label}</span>
        <span className={`badge ${priorityMeta.badgeClass}`}>{priorityMeta.label} Priority</span>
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
      </div>

      <div className="detail-workflow-bar">
        {task.status === 'todo' && (
          <button
            type="button"
            className="btn btn-soft btn-sm"
            disabled={updating}
            onClick={() => handleStatusChange('in_progress')}
          >
            <Play size={14} />
            <span>Start Task</span>
          </button>
        )}
        {task.status !== 'completed' ? (
          <button
            type="button"
            className="btn btn-complete btn-sm"
            disabled={updating}
            onClick={() => handleStatusChange('completed')}
          >
            <CheckCircle2 size={14} />
            <span>Complete Task</span>
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={updating}
            onClick={() => handleStatusChange(totalSteps > 0 ? 'in_progress' : 'todo')}
          >
            <RotateCcw size={14} />
            <span>Reopen Task</span>
          </button>
        )}

        <select
          id="detail-status-select"
          name="status"
          className="select"
          style={{ width: 'auto', marginLeft: 'auto' }}
          value={task.status}
          disabled={updating}
          aria-label="Change task status"
          onChange={(e) => handleStatusChange(e.target.value)}
        >
          <option value="todo">To Do</option>
          <option value="in_progress">In Progress</option>
          <option value="completed">Completed</option>
        </select>
      </div>

      <div>
        <div className="field-header-row" style={{ marginBottom: '0.35rem' }}>
          <span className="field-label">Description</span>
          {!task.description && (
            <button
              type="button"
              className="btn btn-soft btn-sm"
              onClick={handleDraftDescription}
              disabled={aiAction !== null}
            >
              {aiAction === 'description' ? (
                <Spinner size={13} label="Drafting..." />
              ) : (
                <>
                  <Wand2 size={13} />
                  <span>Draft description</span>
                </>
              )}
            </button>
          )}
        </div>
        {task.description ? (
          <p
            style={{
              margin: 0,
              whiteSpace: 'pre-line',
              fontSize: '0.92rem',
              color: 'var(--text-secondary)',
            }}
          >
            {task.description}
          </p>
        ) : (
          <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-muted)' }}>
            No description added yet.
          </p>
        )}
      </div>

      <div style={{ display: 'grid', gap: '0.6rem' }}>
        <div className="section-header">
          <span
            className="field-label"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
          >
            <ListChecks size={15} />
            Action Steps ({completedSteps}/{totalSteps})
            {totalSteps > 0 && <span className="badge badge-accent">{stepPercent}%</span>}
          </span>
          <button
            type="button"
            className="btn btn-soft btn-sm"
            onClick={handleGenerateAiSteps}
            disabled={aiAction !== null}
          >
            {aiAction === 'breakdown' ? (
              <Spinner size={13} label="Suggesting..." />
            ) : (
              <>
                <Sparkles size={13} />
                <span>Suggest steps</span>
              </>
            )}
          </button>
        </div>

        {totalSteps > 0 && (
          <div className="progress-track">
            <div
              className="progress-fill"
              style={{ width: `${stepPercent}%` }}
            />
          </div>
        )}

        {aiError && <Alert variant="error" message={aiError} onDismiss={() => setAiError('')} />}
        {aiNotice && (
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{aiNotice}</div>
        )}

        <form onSubmit={handleQuickAddStep} style={{ display: 'flex', gap: '0.5rem' }}>
          <input
            id="detail-quick-step"
            name="quickStep"
            type="text"
            className="input"
            value={quickStep}
            onChange={(e) => setQuickStep(e.target.value)}
            placeholder="Add a step..."
            maxLength={240}
          />
          <button type="submit" className="btn btn-secondary btn-sm">
            <Plus size={14} />
            <span>Add</span>
          </button>
        </form>

        {totalSteps === 0 ? (
          <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-muted)' }}>
            No steps yet. Add one above or click &ldquo;Suggest steps&rdquo;.
          </p>
        ) : (
          <div className="steps-list">
            {task.steps.map((step, index) => (
              <label key={step.id || index} className="step-row" style={{ cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={step.completed}
                  onChange={() => handleStepToggle(index)}
                />
                <span className={`step-text ${step.completed ? 'done' : ''}`}>{step.text}</span>
              </label>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
};
