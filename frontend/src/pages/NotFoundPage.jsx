import { Link } from 'react-router-dom';

export const NotFoundPage = () => (
  <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: '1.5rem' }}>
    <div className="card" style={{ padding: '2rem', maxWidth: 420, textAlign: 'center' }}>
      <h1 style={{ marginTop: 0 }}>Page not found</h1>
      <p style={{ color: 'var(--text-muted)' }}>
        The page you requested does not exist or has moved.
      </p>
      <Link to="/dashboard" className="btn btn-primary">
        Back to Dashboard
      </Link>
    </div>
  </div>
);
