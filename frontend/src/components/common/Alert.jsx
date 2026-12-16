import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

const ICONS = {
  error: AlertCircle,
  info: Info,
  success: CheckCircle2,
};

export const Alert = ({ variant = 'error', message, action, onDismiss }) => {
  if (!message) return null;
  const Icon = ICONS[variant] || AlertCircle;

  return (
    <div className={`alert alert-${variant}`} role={variant === 'error' ? 'alert' : 'status'}>
      <div className="alert-content">
        <Icon size={17} style={{ flexShrink: 0, marginTop: '0.15rem' }} />
        <div>{message}</div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
        {action}
        {onDismiss && (
          <button
            type="button"
            className="btn-ghost"
            style={{ border: 'none', padding: '0.2rem' }}
            onClick={onDismiss}
            aria-label="Close alert"
          >
            <X size={15} />
          </button>
        )}
      </div>
    </div>
  );
};
