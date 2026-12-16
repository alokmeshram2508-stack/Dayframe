import { useId } from 'react';
import { BarChart3 } from 'lucide-react';
import { PRIORITY_META } from '../../utils/taskHelpers.js';

const RING_RADIUS = 25;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export const ProgressBreakdown = ({ stats }) => {
  const gradientId = useId();
  const summary = stats?.summary || {
    total: 0,
    todo: 0,
    inProgress: 0,
    completed: 0,
    completionRate: 0,
    totalSteps: 0,
    completedSteps: 0,
  };
  const byPriority = stats?.byPriority || [];
  const byCategory = stats?.byCategory || [];

  const total = summary.total || 0;
  const completedPct = total > 0 ? Math.round((summary.completed / total) * 100) : 0;
  const inProgressPct = total > 0 ? Math.round((summary.inProgress / total) * 100) : 0;
  const todoPct = total > 0 ? Math.max(0, 100 - completedPct - inProgressPct) : 0;

  const stepRate =
    summary.totalSteps > 0
      ? Math.round((summary.completedSteps / summary.totalSteps) * 100)
      : 0;

  const ringOffset =
    RING_CIRCUMFERENCE - (summary.completionRate / 100) * RING_CIRCUMFERENCE;

  return (
    <section className="card progress-card" aria-label="Progress and breakdown">
      <div className="section-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem' }}>
          <div className="completion-ring-wrap" aria-hidden="true">
            <svg width="64" height="64" viewBox="0 0 64 64">
              <defs>
                <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#6366f1" />
                  <stop offset="55%" stopColor="#06b6d4" />
                  <stop offset="100%" stopColor="#10b981" />
                </linearGradient>
              </defs>
              <circle
                className="ring-bg"
                cx="32"
                cy="32"
                r={RING_RADIUS}
                strokeWidth="5.5"
                fill="none"
              />
              <circle
                className="ring-fg"
                cx="32"
                cy="32"
                r={RING_RADIUS}
                strokeWidth="5.5"
                fill="none"
                stroke={`url(#${gradientId})`}
                strokeDasharray={RING_CIRCUMFERENCE}
                strokeDashoffset={ringOffset}
                strokeLinecap="round"
              />
            </svg>
            <span className="ring-label">{summary.completionRate}%</span>
          </div>
          <div>
            <h2>
              <BarChart3 size={16} />
              <span>Progress &amp; Status Analysis</span>
            </h2>
            <p className="section-sub">
              {summary.completed} of {total} {total === 1 ? 'task' : 'tasks'} finished
            </p>
          </div>
        </div>
        <span className="badge badge-accent">{summary.completionRate}% completed</span>
      </div>

      <div style={{ display: 'grid', gap: '0.85rem' }}>
        <div>
          <div className="mini-bar-meta" style={{ marginBottom: '0.35rem' }}>
            <span>Workflow status</span>
            <strong>
              {summary.completed} done · {summary.inProgress} active · {summary.todo} to do
            </strong>
          </div>
          <div className="pipeline-track" role="img" aria-label="Workflow status distribution">
            {completedPct > 0 && (
              <div
                className="pipeline-seg"
                style={{ width: `${completedPct}%`, backgroundColor: 'var(--success)' }}
                title={`Completed: ${summary.completed}`}
              />
            )}
            {inProgressPct > 0 && (
              <div
                className="pipeline-seg"
                style={{ width: `${inProgressPct}%`, backgroundColor: 'var(--info)' }}
                title={`In Progress: ${summary.inProgress}`}
              />
            )}
            {todoPct > 0 && (
              <div
                className="pipeline-seg"
                style={{ width: `${todoPct}%`, backgroundColor: 'var(--border-strong)' }}
                title={`To Do: ${summary.todo}`}
              />
            )}
          </div>
          <div className="pipeline-legend">
            <span>
              <i style={{ backgroundColor: 'var(--success)' }} /> Completed ({completedPct}%)
            </span>
            <span>
              <i style={{ backgroundColor: 'var(--info)' }} /> In Progress ({inProgressPct}%)
            </span>
            <span>
              <i style={{ backgroundColor: 'var(--border-strong)' }} /> To Do ({todoPct}%)
            </span>
          </div>
        </div>

        <div>
          <div className="mini-bar-meta" style={{ marginBottom: '0.3rem' }}>
            <span>Checklist steps completed</span>
            <strong>
              {summary.totalSteps > 0
                ? `${summary.completedSteps} / ${summary.totalSteps} steps (${stepRate}%)`
                : 'No checklist steps yet'}
            </strong>
          </div>
          <div className="mini-track">
            <div
              className="mini-fill"
              style={{
                width: `${stepRate}%`,
                background: 'linear-gradient(90deg, var(--accent), #06b6d4, var(--success))',
              }}
            />
          </div>
        </div>
      </div>

      <div className="breakdown-columns">
        <div>
          <div className="field-label" style={{ marginBottom: '0.55rem' }}>
            By Priority (done / total)
          </div>
          <div className="mini-bar-list">
            {byPriority.map((item) => {
              const meta = PRIORITY_META[item.priority];
              const pct = item.total > 0 ? Math.round((item.completed / item.total) * 100) : 0;
              return (
                <div key={item.priority} className="mini-bar-row">
                  <div className="mini-bar-meta">
                    <span className="mini-bar-label-dot">
                      <i style={{ backgroundColor: meta?.color || 'var(--accent)' }} />
                      {meta?.label || item.priority}
                    </span>
                    <span>
                      {item.completed}/{item.total}
                    </span>
                  </div>
                  <div className="mini-track">
                    <div
                      className="mini-fill"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: meta?.color || 'var(--accent)',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div>
          <div className="field-label" style={{ marginBottom: '0.55rem' }}>
            By Category (done / total)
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
                      <span className="mini-bar-label-dot">
                        <i style={{ backgroundColor: cat.color || 'var(--accent)' }} />
                        {cat.name}
                      </span>
                      <span>
                        {cat.completed}/{cat.total}
                      </span>
                    </div>
                    <div className="mini-track">
                      <div
                        className="mini-fill"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: cat.color,
                        }}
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
