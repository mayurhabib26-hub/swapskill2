import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { Eye, EyeOff } from 'lucide-react';
import { MercuryAuthShell } from '@/components/ui/neural-access-login';

export const SignupPage: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const navigate = useNavigate();
  const { addToast, registerStudent, isAuthenticated } = useApp();

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name || !email || !password || !confirmPassword) {
      setError('Please fill in all required fields.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setIsLoading(true);
    try {
      await registerStudent(name, email, password);
      addToast(
        'Account created & saved to database!',
        'Welcome to SwapSkill! 2 starter credits added to your wallet.',
        'success'
      );
      navigate('/dashboard', { replace: true });
    } catch (err: any) {
      setError(err?.message || 'Could not create account. Check database connection.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <MercuryAuthShell
      brandId="SWAPSKILL // 2 STARTER CREDITS"
      title={
        <>
          CREATE
          <br />
          ACCOUNT
        </>
      }
      subtitle="Join your campus skill exchange and claim 2 free starter credits."
      footer={
        <>
          <Link to="/login">Already have an account? Sign in</Link>
          <Link to="/">← Home</Link>
        </>
      }
    >
      {error && (
        <div className="mercury-alert mercury-alert--error" role="alert">
          {error}
        </div>
      )}

      <form onSubmit={handleSignup}>
        <div className="form-group">
          <label htmlFor="signup-name">Full Name</label>
          <div className="input-row">
            <input
              id="signup-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Alex Chen"
              autoComplete="name"
              required
            />
            <div className="input-glow" />
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="signup-email">E-mail</label>
          <div className="input-row">
            <input
              id="signup-email"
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
          <label htmlFor="signup-password">Password</label>
          <div className="input-row">
            <input
              id="signup-password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="new-password"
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

        <div className="form-group">
          <label htmlFor="signup-confirm-password">Confirm Password</label>
          <div className="input-row">
            <input
              id="signup-confirm-password"
              type={showPassword ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="new-password"
              required
            />
            <div className="input-glow" />
          </div>
        </div>

        <div className="submit-wrap">
          <div className="mercury-drop" />
          <button type="submit" disabled={isLoading} className="btn-base">
            {isLoading ? (
              <>
                <span className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                <span>Creating Account...</span>
              </>
            ) : (
              <span>Sign Up</span>
            )}
          </button>
        </div>
      </form>
    </MercuryAuthShell>
  );
};
