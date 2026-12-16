import { AlertTriangle, CheckCircle2, Clock, ListTodo } from 'lucide-react';

export const StatsOverview = ({ stats, loading }) => {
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

  const cards = [
    {
      label: 'Total Tasks',
      value: s.total,
      sub: `${s.todo} queued to start`,
      icon: ListTodo,
      bg: 'var(--accent-soft)',
      color: 'var(--accent)',
    },
    {
      label: 'In Progress',
      value: s.inProgress,
      sub: `${s.dueSoon} due within 48h`,
      icon: Clock,
      bg: 'var(--info-soft)',
      color: 'var(--info)',
    },
    {
      label: 'Completed',
      value: s.completed,
      sub: `${s.completionRate}% completion rate`,
      icon: CheckCircle2,
      bg: 'var(--success-soft)',
      color: 'var(--success)',
    },
    {
      label: 'Overdue',
      value: s.overdue,
      sub: s.overdue > 0 ? 'Needs immediate review' : 'All deadlines on track',
      icon: AlertTriangle,
      bg: s.overdue > 0 ? 'var(--danger-soft)' : 'var(--bg-subtle)',
      color: s.overdue > 0 ? 'var(--danger)' : 'var(--text-muted)',
    },
  ];

  return (
    <section className="stats-grid" aria-label="Task statistics">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <article key={card.label} className="card stat-card">
            <div>
              <div className="stat-label">{card.label}</div>
              <div className="stat-value">{card.value}</div>
              <div className="stat-sub">{card.sub}</div>
            </div>
            <div className="stat-icon" style={{ background: card.bg, color: card.color }}>
              <Icon size={19} />
            </div>
          </article>
        );
      })}
    </section>
  );
};
