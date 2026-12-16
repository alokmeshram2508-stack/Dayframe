import { useEffect, useState } from 'react';
import { ListChecks, Plus, Sparkles, Trash2, Wand2 } from 'lucide-react';
import { aiApi } from '../../api/ai.api.js';
import { toDateInputValue } from '../../utils/date.js';
import { Alert } from '../common/Alert.jsx';
import { Modal } from '../common/Modal.jsx';
import { Spinner } from '../common/Spinner.jsx';

const buildInitialState = (task, defaultStatus = 'todo') => ({
  title: task?.title || '',
  description: task?.description || '',
  status: task?.status || defaultStatus,
  priority: task?.priority || 'medium',
  dueDate: toDateInputValue(task?.dueDate),
  category: task?.category?.id || task?.category || '',
  steps: (task?.steps || []).map((s) => ({
    text: s.text,
    completed: Boolean(s.completed),
  })),
  aiAssisted: Boolean(task?.aiAssisted),
});

const mergeUniqueSteps = (existingSteps, incomingSteps) => {
  const seen = new Set(existingSteps.map((s) => s.text.trim().toLowerCase()));
  const uniqueNew = incomingSteps.filter((step) => {
    const norm = step.text.trim().toLowerCase();
    if (!norm || seen.has(norm)) return false;
    seen.add(norm);
    return true;
  });
  return {
    merged: [...existingSteps, ...uniqueNew].slice(0, 30),
    addedCount: uniqueNew.length,
  };
};

export const TaskFormModal = ({
  isOpen,
  onClose,
  onSave,
  initialTask,
  defaultStatus = 'todo',
  categories,
}) => {
  const [form, setForm] = useState(() => buildInitialState(initialTask, defaultStatus));
  const [priorityTouched, setPriorityTouched] = useState(Boolean(initialTask));
  const [newStepText, setNewStepText] = useState('');
  const [saving, setSaving] = useState(false);
  const [aiAction, setAiAction] = useState(null); // 'description' | 'breakdown' | 'all' | null
  const [descNotice, setDescNotice] = useState('');
  const [stepsNotice, setStepsNotice] = useState('');
  const [error, setError] = useState('');
  const [aiError, setAiError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setForm(buildInitialState(initialTask, defaultStatus));
      setPriorityTouched(Boolean(initialTask));
      setNewStepText('');
      setError('');
      setAiError('');
      setDescNotice('');
      setStepsNotice('');
      setAiAction(null);
    }
  }, [isOpen, initialTask, defaultStatus]);

  const selectedCategoryName =
    categories.find((c) => c.id === form.category)?.name || '';

  const handleAiDescription = async () => {
    if (form.title.trim().length < 2) {
      setAiError('Enter a task title first so a description can be drafted.');
      return;
    }

    setAiError('');
    setDescNotice('');
    setAiAction('description');
    try {
      const result = await aiApi.generateDescription({
        title: form.title.trim(),
        categoryName: selectedCategoryName || undefined,
        ...(priorityTouched ? { priority: form.priority } : {}),
      });

      setForm((prev) => ({
        ...prev,
        description: result.description,
        priority:
          !priorityTouched && result.suggestedPriority ? result.suggestedPriority : prev.priority,
        aiAssisted: true,
      }));
      setDescNotice(
        result.estimatedMinutes
          ? `Description drafted (~${result.estimatedMinutes} min estimated).`
          : 'Description drafted.'
      );
    } catch (err) {
      setAiError(err.message || 'Could not draft description right now. Please try again.');
    } finally {
      setAiAction(null);
    }
  };

  const handleAiBreakdown = async () => {
    if (form.title.trim().length < 2) {
      setAiError('Enter a task title first before generating checklist steps.');
      return;
    }

    setAiError('');
    setStepsNotice('');
    setAiAction('breakdown');
    try {
      const result = await aiApi.breakdown({
        title: form.title.trim(),
        description: form.description.trim(),
        maxSteps: 5,
      });

      const { merged, addedCount } = mergeUniqueSteps(form.steps, result.steps || []);
      setForm((prev) => ({
        ...prev,
        steps: merged,
        aiAssisted: true,
      }));
      setStepsNotice(
        addedCount > 0
          ? `Added ${addedCount} suggested ${addedCount === 1 ? 'step' : 'steps'}.`
          : 'Suggested steps are already in your checklist.'
      );
    } catch (err) {
      setAiError(err.message || 'Could not suggest steps right now. Please try again.');
    } finally {
      setAiAction(null);
    }
  };

  const handleAutoFillAll = async () => {
    if (form.title.trim().length < 2) {
      setAiError('Enter a task title (at least 2 characters) to auto-fill.');
      return;
    }

    setAiError('');
    setDescNotice('');
    setStepsNotice('');
    setAiAction('all');
    try {
      const [descRes, stepsRes] = await Promise.all([
        aiApi.generateDescription({
          title: form.title.trim(),
          categoryName: selectedCategoryName || undefined,
          ...(priorityTouched ? { priority: form.priority } : {}),
        }),
        aiApi.breakdown({
          title: form.title.trim(),
          description: form.description.trim(),
          maxSteps: 5,
        }),
      ]);

      const { merged, addedCount } = mergeUniqueSteps(form.steps, stepsRes.steps || []);
      setForm((prev) => ({
        ...prev,
        description: descRes.description || prev.description,
        priority:
          !priorityTouched && descRes.suggestedPriority ? descRes.suggestedPriority : prev.priority,
        steps: merged,
        aiAssisted: true,
      }));
      setDescNotice(
        descRes.estimatedMinutes
          ? `Description drafted (~${descRes.estimatedMinutes} min estimated).`
          : 'Description drafted.'
      );
      setStepsNotice(
        addedCount > 0
          ? `Added ${addedCount} suggested ${addedCount === 1 ? 'step' : 'steps'}.`
          : 'Suggested steps are already in your checklist.'
      );
    } catch (err) {
      setAiError(err.message || 'Could not auto-fill plan right now. Please try again.');
    } finally {
      setAiAction(null);
    }
  };

  const handleAddStep = () => {
    const trimmed = newStepText.trim();
    if (!trimmed) return;
    setForm((prev) => ({
      ...prev,
      steps: [...prev.steps, { text: trimmed, completed: false }].slice(0, 30),
    }));
    setNewStepText('');
  };

  const handleToggleStep = (index) => {
    setForm((prev) => ({
      ...prev,
      steps: prev.steps.map((step, idx) =>
        idx === index ? { ...step, completed: !step.completed } : step
      ),
    }));
  };

  const handleRemoveStep = (index) => {
    setForm((prev) => ({
      ...prev,
      steps: prev.steps.filter((_, idx) => idx !== index),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setError('Task title is required.');
      return;
    }

    setError('');
    setSaving(true);
    try {
      await onSave({
        title: form.title.trim(),
        description: form.description.trim(),
        status: form.status,
        priority: form.priority,
        dueDate: form.dueDate || null,
        category: form.category || null,
        steps: form.steps,
        aiAssisted: form.aiAssisted,
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save task.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialTask ? 'Edit Task' : 'New Task'}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" form="task-form" className="btn btn-primary" disabled={saving}>
            {saving ? (
              <Spinner size={15} label="Saving..." />
            ) : initialTask ? (
              'Save Changes'
            ) : (
              'Create Task'
            )}
          </button>
        </>
      }
    >
      <form id="task-form" onSubmit={handleSubmit} style={{ display: 'grid', gap: '0.85rem' }}>
        {error && <Alert variant="error" message={error} onDismiss={() => setError('')} />}

        <div className="field">
          <div className="field-header-row">
            <label className="field-label" htmlFor="task-title">
              Task Title *
            </label>
            <button
              type="button"
              className="btn btn-soft btn-sm"
              onClick={handleAutoFillAll}
              disabled={aiAction !== null}
              title="Draft description, priority, and steps in one click"
            >
              {aiAction === 'all' ? (
                <Spinner size={13} label="Planning..." />
              ) : (
                <>
                  <Sparkles size={13} />
                  <span>Auto-fill plan</span>
                </>
              )}
            </button>
          </div>
          <input
            id="task-title"
            name="title"
            type="text"
            className="input"
            value={form.title}
            onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
            placeholder="e.g. Finalize Q4 budget review"
            maxLength={160}
            required
          />
        </div>

        {aiError && <Alert variant="error" message={aiError} onDismiss={() => setAiError('')} />}

        <div className="field">
          <div className="field-header-row">
            <label className="field-label" htmlFor="task-description">
              Description
            </label>
            <button
              type="button"
              className="btn btn-soft btn-sm"
              onClick={handleAiDescription}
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
          </div>
          <textarea
            id="task-description"
            name="description"
            className="textarea textarea-compact"
            value={form.description}
            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
            placeholder="Add notes, links, or details..."
            maxLength={4000}
          />
          {descNotice && (
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{descNotice}</div>
          )}
        </div>

        <div className="form-grid-2">
          <div className="field">
            <label className="field-label" htmlFor="task-priority">
              Priority
            </label>
            <select
              id="task-priority"
              name="priority"
              className="select"
              value={form.priority}
              onChange={(e) => {
                setPriorityTouched(true);
                setForm((p) => ({ ...p, priority: e.target.value }));
              }}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>

          <div className="field">
            <label className="field-label" htmlFor="task-status">
              Status
            </label>
            <select
              id="task-status"
              name="status"
              className="select"
              value={form.status}
              onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
            >
              <option value="todo">To Do</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
            </select>
          </div>

          <div className="field">
            <label className="field-label" htmlFor="task-category">
              Category
            </label>
            <select
              id="task-category"
              name="category"
              className="select"
              value={form.category}
              onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
            >
              <option value="">Uncategorized</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label className="field-label" htmlFor="task-due-date">
              Deadline
            </label>
            <input
              id="task-due-date"
              name="dueDate"
              type="date"
              className="input"
              value={form.dueDate}
              onChange={(e) => setForm((p) => ({ ...p, dueDate: e.target.value }))}
            />
          </div>
        </div>

        <div className="field">
          <div className="field-header-row">
            <label
              className="field-label"
              htmlFor="new-step-input"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
            >
              <ListChecks size={14} />
              <span>Action Steps ({form.steps.length})</span>
            </label>
            <button
              type="button"
              className="btn btn-soft btn-sm"
              onClick={handleAiBreakdown}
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

          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <input
              id="new-step-input"
              name="newStep"
              type="text"
              className="input"
              value={newStepText}
              onChange={(e) => setNewStepText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddStep();
                }
              }}
              placeholder="Add an actionable step..."
              maxLength={240}
            />
            <button type="button" className="btn btn-secondary" onClick={handleAddStep}>
              <Plus size={15} />
              <span>Add</span>
            </button>
          </div>

          {stepsNotice && (
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{stepsNotice}</div>
          )}

          {form.steps.length > 0 && (
            <div className="steps-list" style={{ marginTop: '0.35rem' }}>
              {form.steps.map((step, index) => (
                <div key={index} className="step-row">
                  <input
                    type="checkbox"
                    checked={step.completed}
                    onChange={() => handleToggleStep(index)}
                    aria-label={`Mark step "${step.text}" complete`}
                  />
                  <span className={`step-text ${step.completed ? 'done' : ''}`}>{step.text}</span>
                  <button
                    type="button"
                    className="icon-btn danger"
                    style={{ width: 28, height: 28 }}
                    onClick={() => handleRemoveStep(index)}
                    aria-label={`Remove step ${step.text}`}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </form>
    </Modal>
  );
};
