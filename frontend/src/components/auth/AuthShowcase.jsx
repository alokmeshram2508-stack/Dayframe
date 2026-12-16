import { CheckCircle2, CheckSquare } from 'lucide-react';

export const AuthShowcase = () => (
  <aside className="auth-showcase">
    <div className="auth-brand">
      <div className="auth-brand-icon">
        <CheckSquare size={19} />
      </div>
      <span>Dayframe</span>
    </div>

    <div style={{ display: 'grid', gap: '1.75rem' }}>
      <div>
        <h1>Stay on top of your work, without the clutter.</h1>
        <p>
          Keep daily tasks, deadlines, and team priorities organized in a fast, calm workspace
          built for getting things done.
        </p>
        <ul className="auth-feature-list">
          <li>
            <CheckCircle2 size={18} />
            <span>Organize tasks by priority, deadline, status, and custom categories</span>
          </li>
          <li>
            <CheckCircle2 size={18} />
            <span>Break bigger goals into trackable step-by-step checklists</span>
          </li>
          <li>
            <CheckCircle2 size={18} />
            <span>Monitor daily progress with real-time completion stats and overdue alerts</span>
          </li>
        </ul>
      </div>

      <div className="auth-preview-card" aria-hidden="true">
        <div className="auth-preview-row">
          <span className="auth-preview-dot" />
          <span style={{ fontWeight: 600, fontSize: '0.88rem' }}>Finalize Q4 budget review</span>
          <span className="auth-preview-pill">High</span>
        </div>
        <div className="auth-preview-meta">Work · Due Dec 20 · 3/4 steps complete</div>
        <div className="auth-preview-bar">
          <div style={{ width: '75%' }} />
        </div>
      </div>
    </div>

    <div style={{ fontSize: '0.82rem', color: 'rgba(248, 250, 252, 0.65)' }}>
      Plan clearly. Track progress. Finish on time.
    </div>
  </aside>
);
