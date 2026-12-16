import { BarChart3 } from 'lucide-react';
import { PRIORITY_META } from '../../utils/taskHelpers.js';

export const ProgressBreakdown = ({ stats }) => {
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

  return (
    <section className="card progress-card" aria-label="Progress and breakdown">
      <div className="section-header">
        <h2>
          <BarChart3 size={17} />
          <span>Progress &amp; Status Analysis</span>
        </h2>
        <span className="badge badge-accent">{summary.completionRate}% completed</span>
      </div>

      <div style={{ display: 'grid', gap: '0.75rem' }}>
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
              style={{ width: `${stepRate}%`, backgroundColor: 'var(--accent)' }}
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
                    <span>{meta?.label || item.priority}</span>
                    <span>
                      {item.completed}/{item.total}
                    </span>
                  </div>
                  <div className="mini-track">
                    <div
                      className="mini-fill"
                      style={{
                        width: `${item.total > 0 ? Math.max(pct, item.total > 0 ? 8 : 0) : 0}%`,
                        backgroundColor: meta?.color || 'var(--accent)',
                        opacity: item.completed > 0 ? 1 : 0.3,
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
                      <span>{cat.name}</span>
                      <span>
                        {cat.completed}/{cat.total}
                      </span>
                    </div>
                    <div className="mini-track">
                      <div
                        className="mini-fill"
                        style={{
                          width: `${pct > 0 ? pct : cat.total > 0 ? 8 : 0}%`,
                          backgroundColor: cat.color,
                          opacity: cat.completed > 0 ? 1 : 0.3,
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
