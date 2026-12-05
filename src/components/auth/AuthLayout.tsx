import { useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { ArrowRight, Eye, EyeOff, LoaderCircle, type LucideIcon } from 'lucide-react';
import { Logo } from '../layout/Logo';
import './AuthLayout.css';

export function AuthLayout({ title, description, children, footer }: {
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <main className="auth-page">
      <div className="auth-layout">
        <div className="auth-main">
          <header className="auth-brand"><Logo size="md" /></header>
          <section className="auth-content" aria-labelledby="auth-title">
            <h1 id="auth-title">{title}</h1>
            <p className="auth-description">{description}</p>
            {children}
            {footer && <footer className="auth-footer">{footer}</footer>}
          </section>
        </div>

        <aside className="auth-photo">
          <img src="/swap-study-hero.jpg" alt="" width={1254} height={1254} />
          <p>Teach what you know.<br /><em>Learn what you love.</em></p>
        </aside>
      </div>
    </main>
  );
}

type AuthFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  label: string;
  icon: LucideIcon;
  action?: ReactNode;
  hint?: string;
};

export function AuthField({ id, label, icon: Icon, type = 'text', action, hint, ...input }: AuthFieldProps) {
  const [visible, setVisible] = useState(false);
  const isPassword = type === 'password';

  return (
    <div className="auth-field">
      <div className="auth-field-label">
        <label htmlFor={id}>{label}</label>
        {action}
      </div>
      <div className={isPassword ? 'auth-input-row auth-input-password' : 'auth-input-row'}>
        <Icon className="auth-input-icon" size={18} aria-hidden="true" />
        <input
          {...input}
          id={id}
          type={isPassword && visible ? 'text' : type}
          aria-describedby={[input['aria-describedby'], hint && `${id}-hint`].filter(Boolean).join(' ') || undefined}
        />
        {isPassword && (
          <button
            type="button"
            className="auth-password-toggle"
            aria-label={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
            onClick={() => setVisible(!visible)}
          >
            {visible ? <EyeOff size={19} aria-hidden="true" /> : <Eye size={19} aria-hidden="true" />}
          </button>
        )}
      </div>
      {hint && <p id={`${id}-hint`} className="auth-hint">{hint}</p>}
    </div>
  );
}

export function AuthSubmit({ label, pendingLabel, pending }: { label: string; pendingLabel: string; pending: boolean }) {
  return (
    <button className="auth-submit" type="submit" disabled={pending}>
      {pending && <LoaderCircle className="auth-spinner" size={18} aria-hidden="true" />}
      {pending ? pendingLabel : label}
      {!pending && <ArrowRight size={18} aria-hidden="true" />}
    </button>
  );
}
