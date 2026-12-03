import { useState } from 'react';
import { ArrowRight, Bell, LogOut, Settings2, ShieldCheck, UserRound } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { useApp } from '../context/AppContext';
import { getNotificationPreferences, saveNotificationPreferences, type NotificationPreferences } from '../lib/notificationPreferences';

const notificationOptions = [
  { id: 'sessionRequests', label: 'New session requests', description: 'When someone asks to book a lesson with you.' },
  { id: 'messages', label: 'New messages', description: 'When a message arrives in a chat you’re away from.' },
  { id: 'credits', label: 'Credit activity', description: 'When you earn credits or get them back.' },
] as const;

function NotificationSettings({ userId }: { userId: string }) {
  const [preferences, setPreferences] = useState(() => getNotificationPreferences(userId));
  const [feedback, setFeedback] = useState('');
  const change = (key: keyof NotificationPreferences, checked: boolean) => {
    const next = { ...preferences, [key]: checked };
    try {
      saveNotificationPreferences(userId, next);
      setPreferences(next);
      setFeedback('Saved on this browser.');
    } catch {
      setFeedback('Couldn’t save your preferences in this browser.');
    }
  };

  return (
    <section aria-labelledby="settings-notifications" className="min-w-0 overflow-hidden rounded-2xl border border-[#DCE9E3] bg-white shadow-soft">
      <div className="flex items-start gap-3 border-b border-[#E2EAE6] p-5 sm:p-6">
        <span className="rounded-xl bg-[#EAF3EF] p-2.5 text-[#137453]"><Bell aria-hidden="true" className="h-4 w-4" /></span>
        <div>
          <h2 id="settings-notifications" className="font-heading text-lg font-extrabold text-[#152238]">Pop-up notifications</h2>
          <p className="mt-0.5 text-sm text-[#51647B]">Choose which alerts appear in this browser.</p>
        </div>
      </div>
      <div className="divide-y divide-[#EAF0ED] px-5 sm:px-6">
        {notificationOptions.map(({ id, label, description }) => (
          <label key={id} className="flex cursor-pointer items-center justify-between gap-3 py-4">
            <span className="min-w-0">
              <span id={`notification-label-${id}`} className="block text-sm font-bold text-[#152238]">{label}</span>
              <span id={`notification-description-${id}`} className="mt-0.5 block text-sm text-[#51647B]">{description}</span>
            </span>
            <span className="relative inline-flex shrink-0 items-center">
              <input type="checkbox" role="switch" checked={preferences[id]}
                onChange={(event) => change(id, event.target.checked)}
                aria-labelledby={`notification-label-${id}`} aria-describedby={`notification-description-${id}`}
                className="peer sr-only" />
              <span aria-hidden="true" className="h-6 w-11 rounded-full bg-[#82968F] transition-colors peer-checked:bg-[#137453] peer-focus-visible:ring-2 peer-focus-visible:ring-[#137453] peer-focus-visible:ring-offset-2 motion-reduce:transition-none" />
              <span aria-hidden="true" className="pointer-events-none absolute left-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform peer-checked:translate-x-5 motion-reduce:transition-none" />
            </span>
          </label>
        ))}
      </div>
      {feedback && <p role="status" className="border-t border-[#EAF0ED] bg-[#F7FAF8] px-5 py-2.5 text-xs font-medium text-[#51647B] sm:px-6">{feedback}</p>}
    </section>
  );
}

export function SettingsPage() {
  const { currentUser, logoutUser, addToast } = useApp();
  const navigate = useNavigate();
  const signOut = () => {
    logoutUser();
    addToast('Signed out', undefined, 'info');
    navigate('/login', { replace: true });
  };

  return (
    <AppShell pageTitle="Settings" showSkillSearch={false}>
      <div className="space-y-6">
        <header className="flex items-center gap-3 rounded-3xl border border-[#D5E6DE] bg-gradient-to-br from-[#E9F4EE] to-[#F0F5FA] p-5 sm:gap-4 sm:p-7">
          <span className="rounded-2xl border border-white bg-white/80 p-3 text-[#137453] shadow-soft">
            <Settings2 aria-hidden="true" className="h-5 w-5 sm:h-6 sm:w-6" />
          </span>
          <h1 className="font-heading text-3xl font-extrabold tracking-tight text-[#152238] sm:text-4xl">Settings</h1>
        </header>

        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <NotificationSettings key={currentUser.id} userId={currentUser.id} />

          <div className="grid min-w-0 gap-5 sm:grid-cols-2 xl:grid-cols-1">
            <section aria-labelledby="settings-privacy" className="space-y-3 rounded-2xl border border-[#DCE9E3] bg-white p-5 shadow-soft">
              <h2 id="settings-privacy" className="flex items-center gap-2 font-heading text-lg font-extrabold text-[#152238]">
                <ShieldCheck aria-hidden="true" className="h-5 w-5 text-[#137453]" /> Profile privacy
              </h2>
              <p className="text-sm leading-relaxed text-[#51647B]">Other members can see the details and skills you add to your profile.</p>
              <Link to="/profile" className="inline-flex items-center gap-1.5 text-sm font-bold text-[#063F83] hover:underline">
                Edit profile details <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
            </section>

            <section aria-labelledby="settings-account" className="space-y-3 rounded-2xl border border-[#DCE9E3] bg-white p-5 shadow-soft">
              <h2 id="settings-account" className="flex items-center gap-2 font-heading text-lg font-extrabold text-[#152238]">
                <UserRound aria-hidden="true" className="h-5 w-5 text-[#137453]" /> Account
              </h2>
              {currentUser.email && (
                <dl>
                  <dt className="text-xs font-semibold text-[#51647B]">Sign-in email</dt>
                  <dd className="mt-0.5 break-words text-sm text-[#152238]">{currentUser.email}</dd>
                </dl>
              )}
              <button type="button" onClick={signOut}
                className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-sm font-bold text-rose-800 hover:bg-rose-100">
                <LogOut aria-hidden="true" className="h-4 w-4" /> Sign out
              </button>
            </section>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
