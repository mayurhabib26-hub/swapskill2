import { ArrowLeft } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { AuthLayout } from '../components/auth/AuthLayout';

export function ForgotPasswordPage() {
  const { state } = useLocation();

  return (
    <AuthLayout title="Forgot your password?" description="Password reset by email is currently unavailable.">
      <div className="auth-return">
        <Link className="auth-submit" to="/login" state={state}>
          <ArrowLeft size={18} aria-hidden="true" />
          Back to sign in
        </Link>
      </div>
    </AuthLayout>
  );
}
