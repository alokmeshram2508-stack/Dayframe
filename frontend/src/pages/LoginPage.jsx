import { useState } from 'react';
import { CheckSquare, Eye, EyeOff } from 'lucide-react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { getStoredEmail } from '../api/client.js';
import { AuthShowcase } from '../components/auth/AuthShowcase.jsx';
import { Alert } from '../components/common/Alert.jsx';
import { Spinner } from '../components/common/Spinner.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export const LoginPage = () => {
  const { user, login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState(() => getStoredEmail());
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  const handlePasswordKeyEvent = (e) => {
    if (typeof e.getModifierState === 'function') {
      setCapsLockOn(e.getModifierState('CapsLock'));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      setError('Enter both your email address and password.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      await login({ email: cleanEmail, password });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const msg = err.message || 'Sign in failed. Please check your credentials.';
      setError(
        err.status === 401
          ? `${msg} Check Caps Lock or create an account if you haven't registered yet.`
          : msg
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <AuthShowcase />
      <main className="auth-form-panel">
        <div className="card auth-card">
          <div className="auth-mobile-brand">
            <div className="brand-mark">
              <CheckSquare size={17} />
            </div>
            <span>Dayframe</span>
          </div>
          <div className="auth-card-header">
            <h2>Welcome back</h2>
            <p>Sign in to manage your tasks and daily schedule.</p>
          </div>

          <form className="auth-form" onSubmit={handleSubmit}>
            {error && <Alert variant="error" message={error} onDismiss={() => setError('')} />}

            <div className="field">
              <label className="field-label" htmlFor="login-email">
                Email address
              </label>
              <input
                id="login-email"
                name="email"
                type="email"
                className="input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                required
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="login-password">
                Password
              </label>
              <div className="password-wrap">
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  className="input"
                  style={{ paddingRight: '2.4rem' }}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyUp={handlePasswordKeyEvent}
                  onKeyDown={handlePasswordKeyEvent}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
              {capsLockOn && (
                <div style={{ fontSize: '0.78rem', color: 'var(--warning)' }}>
                  Caps Lock is on
                </div>
              )}
            </div>

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? <Spinner size={16} label="Signing in..." /> : 'Sign in'}
            </button>
          </form>

          <p className="auth-footer">
            New to Dayframe? <Link to="/register">Create an account</Link>
          </p>
        </div>
      </main>
    </div>
  );
};
