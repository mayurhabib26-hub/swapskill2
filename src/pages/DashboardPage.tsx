import { ArrowRight, BookOpen, CalendarDays, Coins, GraduationCap, Plus, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { GuestDashboard } from '../components/layout/GuestDashboard';
import { SessionCard } from '../components/sessions/SessionCard';
import { useApp } from '../context/AppContext';
import type { SessionStatus } from '../types';

const activeStatuses = new Set<SessionStatus>(['accepted', 'awaiting_confirmation', 'completed']);

export function DashboardPage() {
  const { isAuthenticated } = useApp();
  return isAuthenticated ? <AccountDashboard /> : <GuestDashboard />;
}

function AccountDashboard() {
  const { currentUser, sessions, transactions } = useApp();
  const firstName = currentUser.name.trim().split(/\s+/)[0];
  const mySessions = sessions.filter((session) =>
    currentUser.id && (session.teacherId === currentUser.id || session.learnerId === currentUser.id),
  );
  const active = mySessions.filter((session) => activeStatuses.has(session.status));
  const requests = mySessions.filter((session) => session.status === 'requested');
  const sessionsToReview = requests.filter((session) => session.teacherId === currentUser.id);
  const sessionPreview = [
    ...sessionsToReview,
    ...active,
    ...requests.filter((session) => session.learnerId === currentUser.id),
  ].slice(0, 2);
  const recentTransactions = transactions.slice(0, 3);
  const skillGroups = [
    { label: 'I teach', skills: currentUser.skillsTeaching, Icon: GraduationCap },
    { label: 'I want to learn', skills: currentUser.skillsLearning, Icon: BookOpen },
  ];

  return (
    <AppShell pageTitle="Dashboard" showSkillSearch={false}>
      <div className="space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#DCE8E3] pb-6 sm:pb-7">
          <h1 className="font-heading text-3xl font-extrabold tracking-tight text-[#152238] sm:text-4xl">
            {firstName ? `Welcome back, ${firstName}` : 'Welcome back'}
          </h1>
          <Link to="/host?create=1"
            className="inline-flex items-center gap-2 rounded-xl bg-[#137453] px-4 py-2.5 text-sm font-bold text-white shadow-soft transition-colors hover:bg-[#0D5D42]">
            <Plus aria-hidden="true" className="h-4 w-4" />
            Host a Session
          </Link>
        </header>

        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <section aria-labelledby="dashboard-sessions" className="min-w-0 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="dashboard-sessions" className="font-heading text-xl font-extrabold text-[#152238]">My sessions</h2>
              <Link to={requests.length > 0 && (sessionsToReview.length > 0 || active.length === 0) ? '/sessions?tab=requests' : '/sessions'}
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[#063F83] hover:underline">
                View sessions <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
            </div>

            <dl className="grid grid-cols-2 divide-x divide-[#E2EAE6] overflow-hidden rounded-2xl border border-[#E2EAE6] bg-white shadow-soft">
              <div className="p-4 sm:p-5">
                <dt className="text-sm font-medium text-[#51647B]">Active sessions</dt>
                <dd className="mt-1 font-heading text-2xl font-extrabold tabular-nums text-[#152238]">{active.length}</dd>
              </div>
              <div className="p-4 sm:p-5">
                <dt className="text-sm font-medium text-[#51647B]">Pending requests</dt>
                <dd className="mt-1 font-heading text-2xl font-extrabold tabular-nums text-[#152238]">{requests.length}</dd>
              </div>
            </dl>

            {sessionPreview.length > 0 ? (
              <div className="grid gap-3">
                {sessionPreview.map((session) => <SessionCard key={session.id} session={session} />)}
              </div>
            ) : (
              <div className="flex min-h-48 flex-col items-center justify-center rounded-2xl border border-dashed border-[#C8DAD1] bg-white/60 p-6 text-center">
                <div className="rounded-xl bg-[#EAF3EF] p-2.5 text-[#137453]">
                  <CalendarDays aria-hidden="true" className="h-5 w-5" />
                </div>
                <p className="mt-3 text-sm font-bold text-[#152238]">No active sessions or requests</p>
                <p className="mt-1 text-sm text-[#51647B]">Your bookings will show up here.</p>
              </div>
            )}
          </section>

          <section aria-labelledby="dashboard-wallet" className="min-w-0 rounded-3xl border border-[#E2EAE6] bg-white shadow-soft">
            <div className="space-y-4 p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 id="dashboard-wallet" className="font-heading text-lg font-extrabold text-[#152238]">Credit wallet</h2>
                <Link to="/credits" className="inline-flex items-center gap-1.5 text-sm font-bold text-[#063F83] hover:underline">
                  View wallet <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </Link>
              </div>
              <div className="rounded-2xl bg-[#102942] p-5 text-white">
                <div className="flex items-start justify-between gap-3">
                  <dl>
                    <dt className="text-sm text-[#C8DCEE]">Available credits</dt>
                    <dd className="mt-1 font-heading text-4xl font-extrabold leading-none tabular-nums">{currentUser.creditsAvailable}</dd>
                  </dl>
                  <Wallet aria-hidden="true" className="h-5 w-5 text-[#BFEADA]" />
                </div>
                <p className="mt-4 border-t border-white/20 pt-3 text-xs font-semibold text-[#DCECE6]">
                  {currentUser.creditsHeld} held for bookings
                </p>
              </div>
            </div>

            <div className="border-t border-[#E2EAE6] px-5 pb-3 pt-4 sm:px-6">
              <h3 className="text-sm font-bold text-[#152238]">Recent credit activity</h3>
              {recentTransactions.length > 0 ? (
                <ul className="divide-y divide-[#EAF0ED]">
                  {recentTransactions.map((transaction) => {
                    const incoming = transaction.amount > 0;
                    return (
                      <li key={transaction.id} className="flex items-start gap-3 py-3">
                        <span className="mt-0.5 rounded-lg bg-[#EEF4F1] p-2 text-[#137453]">
                          <Coins aria-hidden="true" className="h-4 w-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="break-words text-sm font-medium leading-snug text-[#152238]">{transaction.description}</p>
                          <p className="mt-1 text-xs text-[#51647B]">{transaction.date}</p>
                        </div>
                        <span aria-label={`${incoming ? 'Plus ' : ''}${transaction.amount} credits`}
                          className={`shrink-0 text-sm font-bold tabular-nums ${incoming ? 'text-[#137453]' : 'text-[#51647B]'}`}>
                          {incoming ? '+' : ''}{transaction.amount}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="py-3 text-sm text-[#51647B]">No credit activity yet.</p>
              )}
            </div>
          </section>
        </div>

        <section aria-labelledby="dashboard-skills" className="rounded-2xl border border-[#E2EAE6] bg-white p-5 shadow-soft sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 id="dashboard-skills" className="font-heading text-lg font-extrabold text-[#152238]">My skills</h2>
            <Link to="/profile" className="text-sm font-bold text-[#063F83] hover:underline">Edit skills</Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 sm:divide-x sm:divide-[#E2EAE6]">
            {skillGroups.map(({ label, skills, Icon }) => (
              <div key={label} className="sm:[&+div]:pl-4">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-[#152238]">
                  <Icon aria-hidden="true" className="h-4 w-4 text-[#137453]" /> {label}
                </h3>
                {skills.length > 0 ? (
                  <ul className="mt-2 flex flex-wrap gap-1.5 text-xs text-[#28445D]">
                    {skills.slice(0, 4).map((skill) => <li key={skill.id} className="max-w-full break-words rounded-md bg-[#EEF4F1] px-2.5 py-1.5">{skill.skillName}</li>)}
                    {skills.length > 4 && <li className="px-2 py-1.5 text-[#51647B]">+{skills.length - 4} more</li>}
                  </ul>
                ) : (
                  <p className="mt-2 text-sm text-[#51647B]">No skills added yet.</p>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
