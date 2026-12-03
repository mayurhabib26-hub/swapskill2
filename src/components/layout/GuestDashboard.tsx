import { BookOpen, CalendarDays, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';
import { STARTER_CREDITS } from '../../lib/credits';
import { Logo } from './Logo';

const sections = [
  { label: 'Sessions', Icon: CalendarDays, description: 'Book lessons, host a session, and track requests.' },
  { label: 'Credit wallet', Icon: Wallet, description: `New accounts start with ${STARTER_CREDITS} credits. Earn more by teaching.` },
  { label: 'Skills', Icon: BookOpen, description: 'Keep track of the skills you teach and want to learn.' },
];

export function GuestDashboard() {
  return (
    <div className="min-h-screen bg-[#F7FAF8]">
      <header className="border-b border-[#DCE9E3] bg-white">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <Logo size="sm" />
          <Link to="/login" className="rounded-xl border border-[#DCE9E3] px-3.5 py-2 text-sm font-bold text-[#0C5B41] hover:bg-[#EEF4F1]">
            Sign in
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-5xl space-y-5 px-4 py-6 sm:px-6 sm:py-8">
        <section className="rounded-3xl border border-[#D5E6DE] bg-gradient-to-br from-[#E9F4EE] to-[#F0F5FA] p-5 sm:p-8">
          <h1 className="font-heading text-3xl font-extrabold tracking-tight text-[#152238] sm:text-4xl">Dashboard</h1>
          <p className="mt-2 max-w-lg text-sm leading-relaxed text-[#435970]">You’re viewing SwapSkill as a guest. Sign in to see your own sessions and credits.</p>
          <Link to="/signup" className="mt-4 inline-flex rounded-xl bg-[#137453] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#0D5D42]">
            Create an account
          </Link>
        </section>
        <div className="grid gap-4 sm:grid-cols-3">
          {sections.map(({ label, Icon, description }) => (
            <section key={label} className="rounded-2xl border border-[#DCE9E3] bg-white p-5 shadow-soft">
              <Icon aria-hidden="true" className="mb-2 h-5 w-5 text-[#137453]" />
              <h2 className="font-heading text-base font-extrabold text-[#152238]">{label}</h2>
              <p className="mt-1 text-sm leading-relaxed text-[#51647B]">{description}</p>
            </section>
          ))}
        </div>
      </main>
    </div>
  );
}
