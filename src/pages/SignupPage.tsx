import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { LockKeyhole, Mail, UserRound } from 'lucide-react';
import { AuthField, AuthLayout, AuthSubmit } from '../components/auth/AuthLayout';
import { useApp } from '../context/AppContext';
import { STARTER_CREDITS } from '../lib/credits';

const passwordMismatch = 'Your passwords don’t match.';

export function SignupPage() {
  const { state } = useLocation();
  const { addToast, registerStudent, isAuthenticated } = useApp();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const mismatch = error === passwordMismatch;

  const signUp = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;

    const fields = new FormData(event.currentTarget);
    const name = String(fields.get('name') ?? '').trim();
    const email = String(fields.get('email') ?? '').trim();
    const password = String(fields.get('password') ?? '');
    const confirmation = String(fields.get('confirmPassword') ?? '');
    if (!name || !email || !password || !confirmation) {
      setError('Complete all four fields to create your account.');
      return;
    }
    if (password.length < 6) {
      setError('Choose a password with at least 6 characters.');
      return;
    }
    if (password !== confirmation) {
      setError(passwordMismatch);
      event.currentTarget.querySelector<HTMLInputElement>('#signup-confirm-password')?.focus();
      return;
    }

    setError('');
    setPending(true);
    try {
      await registerStudent(name, email, password);
      addToast('Welcome to SwapSkill!', `${STARTER_CREDITS} starter credits are ready in your wallet.`, 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create your account. Try again.');
    } finally {
      setPending(false);
    }
  };

  if (isAuthenticated) return <Navigate to="/dashboard" replace />;

  return (
    <AuthLayout
      title="Create your account"
      description={`Join SwapSkill and get ${STARTER_CREDITS} credits to book your first session.`}
      footer={<>Already have an account? <Link className="auth-link" to="/login" state={state}>Sign in</Link></>}
    >
      <form className="auth-form" onSubmit={signUp} aria-busy={pending} onInput={() => error && setError('')}>
        {error && !mismatch && <p className="auth-notice auth-notice-error" role="alert">{error}</p>}
        <AuthField id="signup-name" name="name" label="Full name" icon={UserRound} autoComplete="name" required />
        <AuthField
          id="signup-email"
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
          id="signup-password"
          name="password"
          label="Password"
          icon={LockKeyhole}
          type="password"
          autoComplete="new-password"
          minLength={6}
          hint="Use at least 6 characters."
          required
        />
        <AuthField
          id="signup-confirm-password"
          name="confirmPassword"
          label="Confirm password"
          icon={LockKeyhole}
          type="password"
          autoComplete="new-password"
          aria-invalid={mismatch || undefined}
          aria-describedby={mismatch ? 'signup-password-mismatch' : undefined}
          required
        />
        {mismatch && <p id="signup-password-mismatch" className="auth-notice auth-notice-error" role="alert">{error}</p>}
        <AuthSubmit label="Create account" pendingLabel="Creating your account…" pending={pending} />
      </form>
    </AuthLayout>
  );
}
