import { useState } from 'react';
import { Plus, Sparkles, Wand2 } from 'lucide-react';
import { aiApi } from '../../api/ai.api.js';
import { Alert } from '../common/Alert.jsx';
import { Spinner } from '../common/Spinner.jsx';

const QUICK_PROMPTS = [
  'Prepare sprint demo slides',
  'Study system design basics',
  'Review overdue invoices',
];

export const QuickAddTask = ({ categories, onCreateTask }) => {
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState('medium');
  const [category, setCategory] = useState('');
  const [priorityTouched, setPriorityTouched] = useState(false);
  const [submitting, setSubmitting] = useState(null); // 'plain' | 'ai' | null
  const [error, setError] = useState('');

  const reset = () => {
    setTitle('');
    setPriority('medium');
    setCategory('');
    setPriorityTouched(false);
  };

  const handleQuickAdd = async (e) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;

    setError('');
    setSubmitting('plain');
    try {
      await onCreateTask({
        title: trimmed,
        priority,
        status: 'todo',
        category: category || null,
      });
      reset();
    } catch (err) {
      setError(err.message || 'Could not add task.');
    } finally {
      setSubmitting(null);
    }
  };

  const handleSmartAdd = async () => {
    const trimmed = title.trim();
    if (trimmed.length < 2) {
      setError('Enter a task title (at least 2 characters) to auto-plan.');
      return;
    }

    setError('');
    setSubmitting('ai');
    try {
      const categoryName = categories.find((c) => c.id === category)?.name;
      const [descRes, stepsRes] = await Promise.all([
        aiApi.generateDescription({
          title: trimmed,
          categoryName: categoryName || undefined,
          ...(priorityTouched ? { priority } : {}),
        }),
        aiApi.breakdown({
          title: trimmed,
          maxSteps: 5,
        }),
      ]);

      await onCreateTask({
        title: trimmed,
        description: descRes.description || '',
        priority: !priorityTouched && descRes.suggestedPriority ? descRes.suggestedPriority : priority,
        status: 'todo',
        category: category || null,
        steps: stepsRes.steps || [],
        aiAssisted: true,
      });
      reset();
    } catch (err) {
      setError(err.message || 'Could not auto-plan task right now.');
    } finally {
      setSubmitting(null);
    }
  };

  return (
    <section className="card quick-add-card" aria-label="Quick add task">
      <div className="quick-add-header">
        <div className="quick-add-label">
          <Wand2 size={14} />
          <span>Quick Capture</span>
        </div>
        <span className="quick-add-hint">
          Press Enter to add directly, or click <strong>Auto-plan</strong> for AI steps &amp; priority
        </span>
      </div>

      <form className="quick-add-row" onSubmit={handleQuickAdd}>
        <input
          id="quick-add-title"
          name="quickTitle"
          type="text"
          className="input quick-add-input"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Quick add a task (e.g. Learn Java collections) and press Enter..."
          maxLength={160}
          disabled={submitting !== null}
        />

        <select
          id="quick-add-priority"
          name="quickPriority"
          className="select filter-select"
          value={priority}
          onChange={(e) => {
            setPriorityTouched(true);
            setPriority(e.target.value);
          }}
          aria-label="Quick add priority"
          disabled={submitting !== null}
        >
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="urgent">Urgent</option>
        </select>

        <select
          id="quick-add-category"
          name="quickCategory"
          className="select filter-select"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-label="Quick add category"
          disabled={submitting !== null}
        >
          <option value="">Uncategorized</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>

        <button
          type="submit"
          className="btn btn-primary"
          disabled={submitting !== null || !title.trim()}
        >
          {submitting === 'plain' ? (
            <Spinner size={15} label="Adding..." />
          ) : (
            <>
              <Plus size={15} />
              <span>Add</span>
            </>
          )}
        </button>

        <button
          type="button"
          className="btn btn-ai-plan"
          onClick={handleSmartAdd}
          disabled={submitting !== null || title.trim().length < 2}
          title="Auto-draft description and action steps, then add task"
        >
          {submitting === 'ai' ? (
            <Spinner size={15} label="Planning..." />
          ) : (
            <>
              <Sparkles size={15} />
              <span>Auto-plan</span>
            </>
          )}
        </button>
      </form>

      {!title && (
        <div className="quick-chips-row">
          <span className="quick-chips-label">Try:</span>
          {QUICK_PROMPTS.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              className="quick-suggestion-chip"
              onClick={() => setTitle(suggestion)}
            >
              {suggestion}
            </button>
          ))}
        </div>
      )}

      {error && <Alert variant="error" message={error} onDismiss={() => setError('')} />}
    </section>
  );
};
