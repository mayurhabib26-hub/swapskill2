import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { LockKeyhole, Mail } from 'lucide-react';
import { AuthField, AuthLayout, AuthSubmit } from '../components/auth/AuthLayout';
import { useApp } from '../context/AppContext';

export function LoginPage() {
  const { state } = useLocation();
  const { addToast, loginWithCredentials, isAuthenticated } = useApp();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  const from = (state as { from?: { pathname: string; search?: string; hash?: string } } | null)?.from;
  const destination = from ? `${from.pathname}${from.search ?? ''}${from.hash ?? ''}` : '/dashboard';

  const signIn = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;

    // Read the submitted fields directly so browser autofill and password managers work.
    const fields = new FormData(event.currentTarget);
    const email = String(fields.get('email') ?? '').trim();
    const password = String(fields.get('password') ?? '');
    if (!email || !password) {
      setError('Enter your email and password.');
      return;
    }

    setError('');
    setPending(true);
    try {
      const user = await loginWithCredentials(email, password);
      addToast(`Welcome back, ${user.name.split(' ')[0]}!`, undefined, 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not sign you in. Try again.');
    } finally {
      setPending(false);
    }
  };

  if (isAuthenticated) return <Navigate to={destination} replace />;

  return (
    <AuthLayout
      title="Welcome back"
      description="Sign in to pick up where you left off."
      footer={<>New to SwapSkill? <Link className="auth-link" to="/signup" state={state}>Create an account</Link></>}
    >
      {from && !error && <p className="auth-notice" role="status">Sign in to continue to your requested page.</p>}
      <form className="auth-form" onSubmit={signIn} aria-busy={pending} onInput={() => error && setError('')}>
        {error && <p className="auth-notice auth-notice-error" role="alert">{error}</p>}
        <AuthField
          id="login-email"
          name="email"
          label="Email address"
          icon={Mail}
          type="email"
          autoComplete="username"
          autoCapitalize="none"
          placeholder="you@example.com"
          required
        />
        <AuthField
          id="login-password"
          name="password"
          label="Password"
          icon={LockKeyhole}
          type="password"
          autoComplete="current-password"
          action={<Link className="auth-link" to="/forgot-password" state={state}>Forgot password?</Link>}
          required
        />
        <AuthSubmit label="Sign in" pendingLabel="Signing in…" pending={pending} />
      </form>
    </AuthLayout>
  );
}
