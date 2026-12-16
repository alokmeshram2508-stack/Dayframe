import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { CATEGORY_COLORS } from '../../utils/taskHelpers.js';
import { Alert } from '../common/Alert.jsx';
import { Modal } from '../common/Modal.jsx';
import { Spinner } from '../common/Spinner.jsx';

export const CategoryManagerModal = ({
  isOpen,
  onClose,
  categories,
  onCreate,
  onDelete,
}) => {
  const [name, setName] = useState('');
  const [color, setColor] = useState(CATEGORY_COLORS[0]);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState('');

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter a category name.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      await onCreate({ name: name.trim(), color });
      setName('');
    } catch (err) {
      setError(err.message || 'Could not create category.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemove = async (catId) => {
    setError('');
    setDeletingId(catId);
    try {
      await onDelete(catId);
    } catch (err) {
      setError(err.message || 'Could not delete category.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Manage Categories" size="sm">
      {error && <Alert variant="error" message={error} onDismiss={() => setError('')} />}

      <form onSubmit={handleAdd} style={{ display: 'grid', gap: '0.75rem' }}>
        <div className="field">
          <label className="field-label" htmlFor="new-category-name">
            New category
          </label>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <input
              id="new-category-name"
              type="text"
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Design, Finance, Sprint 4"
              maxLength={40}
            />
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? <Spinner size={15} /> : <Plus size={16} />}
              <span>Add</span>
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
          <span className="field-label" style={{ marginRight: '0.25rem' }}>
            Color:
          </span>
          {CATEGORY_COLORS.map((swatch) => (
            <button
              key={swatch}
              type="button"
              onClick={() => setColor(swatch)}
              aria-label={`Select color ${swatch}`}
              style={{
                width: 24,
                height: 24,
                borderRadius: '50%',
                border: color === swatch ? '2px solid var(--text-primary)' : '2px solid transparent',
                backgroundColor: swatch,
              }}
            />
          ))}
        </div>
      </form>

      <div style={{ display: 'grid', gap: '0.45rem', marginTop: '0.35rem' }}>
        <div className="field-label">Your categories ({categories.length})</div>
        {categories.length === 0 ? (
          <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            No categories yet. Add one above to organize tasks.
          </p>
        ) : (
          categories.map((cat) => (
            <div key={cat.id} className="step-row" style={{ justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                <span className="cat-dot" style={{ backgroundColor: cat.color }} />
                <span style={{ fontWeight: 600, fontSize: '0.88rem' }}>{cat.name}</span>
                <span className="nav-count">{cat.taskCount ?? 0}</span>
              </div>
              <button
                type="button"
                className="icon-btn danger"
                disabled={deletingId === cat.id}
                onClick={() => handleRemove(cat.id)}
                aria-label={`Delete category ${cat.name}`}
                title="Delete category (tasks become Uncategorized)"
              >
                {deletingId === cat.id ? <Spinner size={14} /> : <Trash2 size={14} />}
              </button>
            </div>
          ))
        )}
      </div>
    </Modal>
  );
};
