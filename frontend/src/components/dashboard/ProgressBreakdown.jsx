import { BarChart3 } from 'lucide-react';
import { PRIORITY_META } from '../../utils/taskHelpers.js';

export const ProgressBreakdown = ({ stats }) => {
  const summary = stats?.summary || {
    total: 0,
    completed: 0,
    completionRate: 0,
    totalSteps: 0,
    completedSteps: 0,
  };
  const byPriority = stats?.byPriority || [];
  const byCategory = stats?.byCategory || [];

  const stepRate =
    summary.totalSteps > 0
      ? Math.round((summary.completedSteps / summary.totalSteps) * 100)
      : 0;

  return (
    <section className="card progress-card" aria-label="Progress and breakdown">
      <div className="section-header">
        <h2>
          <BarChart3 size={17} />
          <span>Productivity Progress</span>
        </h2>
        <span className="badge badge-accent">{summary.completionRate}% overall</span>
      </div>

      <div style={{ display: 'grid', gap: '0.65rem' }}>
        <div>
          <div className="mini-bar-meta" style={{ marginBottom: '0.3rem' }}>
            <span>Task completion</span>
            <strong>
              {summary.completed} / {summary.total} tasks
            </strong>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${summary.completionRate}%` }} />
          </div>
        </div>

        {summary.totalSteps > 0 && (
          <div>
            <div className="mini-bar-meta" style={{ marginBottom: '0.3rem' }}>
              <span>Action steps completed</span>
              <strong>
                {summary.completedSteps} / {summary.totalSteps} steps ({stepRate}%)
              </strong>
            </div>
            <div className="mini-track">
              <div
                className="mini-fill"
                style={{ width: `${stepRate}%`, backgroundColor: 'var(--accent)' }}
              />
            </div>
          </div>
        )}
      </div>

      <div className="breakdown-columns">
        <div>
          <div className="field-label" style={{ marginBottom: '0.55rem' }}>
            By Priority
          </div>
          <div className="mini-bar-list">
            {byPriority.map((item) => {
              const meta = PRIORITY_META[item.priority];
              const pct = summary.total > 0 ? Math.round((item.total / summary.total) * 100) : 0;
              return (
                <div key={item.priority} className="mini-bar-row">
                  <div className="mini-bar-meta">
                    <span>{meta?.label || item.priority}</span>
                    <span>{item.total}</span>
                  </div>
                  <div className="mini-track">
                    <div
                      className="mini-fill"
                      style={{ width: `${pct}%`, backgroundColor: meta?.color || 'var(--accent)' }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div>
          <div className="field-label" style={{ marginBottom: '0.55rem' }}>
            By Category
          </div>
          {byCategory.length === 0 ? (
            <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              Create tasks to see category progress.
            </p>
          ) : (
            <div className="mini-bar-list">
              {byCategory.slice(0, 4).map((cat) => {
                const pct = cat.total > 0 ? Math.round((cat.completed / cat.total) * 100) : 0;
                return (
                  <div key={cat.categoryId || 'uncategorized'} className="mini-bar-row">
                    <div className="mini-bar-meta">
                      <span>{cat.name}</span>
                      <span>
                        {cat.completed}/{cat.total}
                      </span>
                    </div>
                    <div className="mini-track">
                      <div
                        className="mini-fill"
                        style={{ width: `${pct}%`, backgroundColor: cat.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
