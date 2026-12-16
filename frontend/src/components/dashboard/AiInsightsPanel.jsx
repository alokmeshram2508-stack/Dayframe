import { useState } from 'react';
import { ArrowRight, RefreshCw, Sparkles } from 'lucide-react';
import { PRIORITY_META } from '../../utils/taskHelpers.js';
import { Alert } from '../common/Alert.jsx';
import { Spinner } from '../common/Spinner.jsx';

export const AiInsightsPanel = ({
  brief,
  loading,
  error,
  onRefresh,
  onSelectTaskId,
}) => {
  const [focusArea, setFocusArea] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    onRefresh(focusArea.trim());
  };

  return (
    <section className="card ai-panel" aria-label="Daily focus recommendations">
      <div className="section-header">
        <div className="ai-header-title">
          <div className="ai-icon-badge" aria-hidden="true">
            <Sparkles size={16} />
          </div>
          <div>
            <h2>
              <span>Daily Focus</span>
            </h2>
            <p className="section-sub">Recommended priorities based on deadlines &amp; urgency</p>
          </div>
        </div>
        <span className="badge badge-ai">
          <span className="live-pulse-dot" aria-hidden="true" />
          Focus Brief
        </span>
      </div>

      <form className="ai-controls-row" onSubmit={handleSubmit}>
        <input
          id="ai-focus-area"
          name="focusArea"
          type="text"
          className="input"
          value={focusArea}
          onChange={(e) => setFocusArea(e.target.value)}
          placeholder="Focus area (e.g. Q4 report, client work)..."
          aria-label="Focus area"
        />
        <button type="submit" className="btn btn-secondary btn-sm" disabled={loading}>
          {loading ? (
            <Spinner size={14} label="Updating..." />
          ) : (
            <>
              <RefreshCw size={14} />
              <span>Refresh</span>
            </>
          )}
        </button>
      </form>

      {error && (
        <Alert
          variant="error"
          message={error}
          action={
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onRefresh(focusArea.trim())}
            >
              Retry
            </button>
          }
        />
      )}

      {loading && !brief ? (
        <div style={{ display: 'grid', gap: '0.5rem' }}>
          <div className="skeleton" style={{ height: 20, width: '78%' }} />
          <div className="skeleton" style={{ height: 15, width: '92%' }} />
          <div className="skeleton" style={{ height: 42, width: '100%' }} />
        </div>
      ) : brief ? (
        <>
          <div className="ai-brief-callout">
            <p className="ai-headline">{brief.headline}</p>
            <p className="ai-recommendation">{brief.focusRecommendation}</p>
          </div>

          {brief.recommendedTasks?.length > 0 && (
            <div className="ai-rec-tasks">
              {brief.recommendedTasks.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="ai-rec-item"
                  onClick={() => onSelectTaskId(item.id)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0 }}>
                    <span className={`badge ${PRIORITY_META[item.priority]?.badgeClass || 'badge-neutral'}`}>
                      {PRIORITY_META[item.priority]?.label || item.priority}
                    </span>
                    <span
                      style={{
                        fontWeight: 600,
                        fontSize: '0.86rem',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {item.title}
                    </span>
                  </div>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.3rem',
                      fontSize: '0.76rem',
                      color: 'var(--accent)',
                      flexShrink: 0,
                    }}
                  >
                    <span>{item.reason}</span>
                    <ArrowRight size={13} />
                  </span>
                </button>
              ))}
            </div>
          )}

          {brief.tips?.length > 0 && (
            <ul className="ai-tips">
              {brief.tips.map((tip, idx) => (
                <li key={idx}>{tip}</li>
              ))}
            </ul>
          )}
        </>
      ) : null}
    </section>
  );
};
