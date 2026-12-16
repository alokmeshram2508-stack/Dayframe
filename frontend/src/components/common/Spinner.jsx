import { Loader2 } from 'lucide-react';

export const Spinner = ({ size = 16, label }) => (
  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
    <Loader2 size={size} className="spin" />
    {label && <span>{label}</span>}
  </span>
);
