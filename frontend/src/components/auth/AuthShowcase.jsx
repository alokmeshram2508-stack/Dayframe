import { CheckCircle2, CheckSquare, Kanban, Sparkles } from 'lucide-react';

export const AuthShowcase = () => (
  <aside className="auth-showcase">
    <div className="auth-brand">
      <div className="auth-brand-icon">
        <CheckSquare size={19} />
      </div>
      <span>Dayframe</span>
    </div>

    <div style={{ display: 'grid', gap: '1.65rem' }}>
      <div>
        <span className="auth-eyebrow">
          <Sparkles size={13} />
          <span>AI Task &amp; Kanban Workspace</span>
        </span>
        <h1>
          Stay on top of your work,{' '}
          <span className="auth-title-gradient">without the clutter.</span>
        </h1>
        <p>
          Organize goals on an interactive Kanban board, break big tasks into checklists in one
          click, and track daily momentum effortlessly.
        </p>

        <div className="auth-feature-cards">
          <div className="auth-feature-tile">
            <Kanban size={17} />
            <div>
              <strong>Board &amp; List Views</strong>
              <span>Drag tasks across stages or switch to compact list mode anytime</span>
            </div>
          </div>
          <div className="auth-feature-tile">
            <Sparkles size={17} />
            <div>
              <strong>Instant AI Auto-Plan</strong>
              <span>Generate clear descriptions, steps, and priority tags automatically</span>
            </div>
          </div>
          <div className="auth-feature-tile">
            <CheckCircle2 size={17} />
            <div>
              <strong>Live Progress Analytics</strong>
              <span>Monitor completion rings, category velocity, and overdue alerts</span>
            </div>
          </div>
        </div>
      </div>

      <div className="auth-showcase-preview" aria-hidden="true">
        <div className="auth-mini-board">
          <div className="auth-mini-col">
            <div className="auth-mini-col-head">
              <span className="auth-mini-dot dot-slate" />
              To Do <em>2</em>
            </div>
            <div className="auth-mini-card">
              <span>Prepare sprint slides</span>
              <span className="auth-preview-pill">Medium</span>
            </div>
          </div>
          <div className="auth-mini-col">
            <div className="auth-mini-col-head">
              <span className="auth-mini-dot dot-sky" />
              In Progress <em>1</em>
            </div>
            <div className="auth-mini-card active">
              <span>Finalize Q4 budget</span>
              <div className="auth-preview-bar">
                <div style={{ width: '75%' }} />
              </div>
            </div>
          </div>
          <div className="auth-mini-col">
            <div className="auth-mini-col-head">
              <span className="auth-mini-dot dot-emerald" />
              Done <em>4</em>
            </div>
            <div className="auth-mini-card done">
              <span>Sync API schema ✓</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div style={{ fontSize: '0.82rem', color: 'rgba(248, 250, 252, 0.65)' }}>
      Plan clearly. Track progress. Finish on time.
    </div>
  </aside>
);
