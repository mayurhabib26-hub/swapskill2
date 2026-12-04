import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { Eye, EyeOff } from 'lucide-react';
import { MercuryAuthShell } from '@/components/ui/neural-access-login';

export const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const navigate = useNavigate();
  const location = useLocation();
  const { addToast, loginWithCredentials, isAuthenticated } = useApp();

  const redirectTo =
    (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/dashboard';
  const redirectedFromProtected = Boolean(
    (location.state as { from?: unknown } | null)?.from
  );

  useEffect(() => {
    if (isAuthenticated) {
      navigate(redirectTo, { replace: true });
    }
  }, [isAuthenticated, navigate, redirectTo]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email || !password) {
      setError('Please enter both email and password.');
      return;
    }

    setIsLoading(true);
    try {
      const user = await loginWithCredentials(email, password);
      addToast(
        `Welcome back, ${user.name.split(' ')[0]}!`,
        `Signed in (${user.creditsAvailable} credits available).`,
        'success'
      );
      navigate(redirectTo, { replace: true });
    } catch (err: any) {
      setError(err?.message || 'Invalid email or password.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <MercuryAuthShell
      brandId="SWAPSKILL // STUDENT ACCESS"
      title={
        <>
          SIGN IN
          <br />
          SWAPSKILL
        </>
      }
      subtitle="Exchange skills across 350+ campuses with zero cash fees."
      footer={
        <>
          <button
            type="button"
            onClick={() =>
              addToast(
                'Password Reset',
                'Password reset instructions sent to your campus email.',
                'info'
              )
            }
          >
            Forgot password
          </button>
          <Link to="/signup">Create account</Link>
          <Link to="/">← Home</Link>
        </>
      }
    >
      {redirectedFromProtected && !error && (
        <div className="mercury-alert mercury-alert--info" role="status">
          Please sign in or create a student account to access this section.
        </div>
      )}

      {error && (
        <div className="mercury-alert mercury-alert--error" role="alert">
          {error}
        </div>
      )}

      <form onSubmit={handleLogin}>
        <div className="form-group">
          <label htmlFor="login-email">E-mail</label>
          <div className="input-row">
            <input
              id="login-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="example@email.com"
              autoComplete="email"
              required
            />
            <div className="input-glow" />
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="login-password">Password</label>
          <div className="input-row">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="input-toggle"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
            <div className="input-glow" />
          </div>
        </div>

        <div className="submit-wrap">
          <div className="mercury-drop" />
          <button type="submit" disabled={isLoading} className="btn-base">
            {isLoading ? (
              <>
                <span className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                <span>Signing In...</span>
              </>
            ) : (
              <span>Sign In</span>
            )}
          </button>
        </div>
      </form>
    </MercuryAuthShell>
  );
};
