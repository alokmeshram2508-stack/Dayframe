import { AlertTriangle, CheckCircle2, Clock, ListTodo } from 'lucide-react';

export const StatsOverview = ({ stats, loading, activeView, onSelectView }) => {
  if (loading && !stats) {
    return (
      <section className="stats-grid" aria-label="Task statistics loading">
        {[1, 2, 3, 4].map((idx) => (
          <div key={idx} className="card stat-card">
            <div style={{ width: '100%', display: 'grid', gap: '0.5rem' }}>
              <div className="skeleton" style={{ height: 14, width: '55%' }} />
              <div className="skeleton" style={{ height: 28, width: '35%' }} />
              <div className="skeleton" style={{ height: 12, width: '70%' }} />
            </div>
          </div>
        ))}
      </section>
    );
  }

  const s = stats?.summary || {
    total: 0,
    todo: 0,
    inProgress: 0,
    completed: 0,
    overdue: 0,
    dueSoon: 0,
    completionRate: 0,
  };

  const totalBase = s.total || 0;
  const activeShare = totalBase > 0 ? Math.round((s.inProgress / totalBase) * 100) : 0;
  const overdueShare = totalBase > 0 ? Math.round((s.overdue / totalBase) * 100) : 0;

  const cards = [
    {
      viewId: 'all',
      tone: 'tone-indigo',
      label: 'Total Tasks',
      value: s.total,
      sub: `${s.todo} queued to start`,
      icon: ListTodo,
      bg: 'var(--accent-soft)',
      color: 'var(--accent)',
      barPct: totalBase > 0 ? 100 : 0,
    },
    {
      viewId: 'in_progress',
      tone: 'tone-info',
      label: 'In Progress',
      value: s.inProgress,
      sub: s.inProgress > 0 ? `${s.dueSoon} due within 48h` : 'Click Start on any task',
      icon: Clock,
      bg: 'var(--info-soft)',
      color: 'var(--info)',
      barPct: activeShare,
    },
    {
      viewId: 'completed',
      tone: 'tone-success',
      label: 'Completed',
      value: s.completed,
      sub: `${s.completionRate}% completion rate`,
      icon: CheckCircle2,
      bg: 'var(--success-soft)',
      color: 'var(--success)',
      barPct: s.completionRate || 0,
    },
    {
      viewId: 'overdue',
      tone: s.overdue > 0 ? 'tone-danger' : 'tone-slate',
      label: 'Overdue',
      value: s.overdue,
      sub: s.overdue > 0 ? 'Click to review overdue' : 'All deadlines on track',
      icon: AlertTriangle,
      bg: s.overdue > 0 ? 'var(--danger-soft)' : 'var(--bg-subtle)',
      color: s.overdue > 0 ? 'var(--danger)' : 'var(--text-muted)',
      barPct: overdueShare,
    },
  ];

  return (
    <section className="stats-grid" aria-label="Task statistics">
      {cards.map((card) => {
        const Icon = card.icon;
        const isActive = activeView === card.viewId;
        return (
          <button
            key={card.label}
            type="button"
            className={`card stat-card stat-card-btn ${card.tone} ${isActive ? 'active' : ''}`}
            onClick={() => onSelectView?.(card.viewId)}
            aria-pressed={isActive}
          >
            <div className="stat-card-top">
              <div>
                <div className="stat-label">{card.label}</div>
                <div className="stat-value">{card.value}</div>
                <div className="stat-sub">{card.sub}</div>
              </div>
              <div className="stat-icon" style={{ background: card.bg, color: card.color }}>
                <Icon size={20} />
              </div>
            </div>
            <div className="stat-meter-track" aria-hidden="true">
              <div
                className="stat-meter-fill"
                style={{ width: `${card.barPct}%`, backgroundColor: card.color }}
              />
            </div>
          </button>
        );
      })}
    </section>
  );
};
