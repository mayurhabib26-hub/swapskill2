import { Link, useSearchParams } from 'react-router-dom';
import { PlusCircle } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { HostSessionDialog } from '../components/sessions/HostSessionDialog';
import { SessionCard } from '../components/sessions/SessionCard';
import { useApp } from '../context/AppContext';

export function HostSessionPage() {
  const { currentUser, sessions } = useApp();
  const [params, setParams] = useSearchParams();
  const creating = params.get('create') === '1';
  const slots = sessions.filter((session) => session.teacherId === currentUser.id && session.status === 'open')
    .sort((a, b) => (a.startsAt || '').localeCompare(b.startsAt || ''));
  const pending = sessions.filter((session) => session.teacherId === currentUser.id && session.status === 'requested');

  return (
    <AppShell pageTitle="Host a Session">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#E2EAE6] bg-white p-6 shadow-card">
          <div>
            <h1 className="font-heading text-2xl font-extrabold text-[#152238]">Host a Session</h1>
            <p className="mt-1 text-sm text-[#64748B]">Publish a lesson and choose the times learners can request.</p>
          </div>
          <button type="button" onClick={() => setParams({ create: '1' })}
            className="inline-flex items-center gap-2 rounded-xl bg-[#16845B] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#126b4a]">
            <PlusCircle className="h-4 w-4" /> Create Session
          </button>
        </div>
        {pending.length > 0 && (
          <section className="space-y-3">
            <h2 className="font-heading text-lg font-bold text-[#152238]">Requests to review</h2>
            <div className="grid gap-4 md:grid-cols-2">
              {pending.map((session) => <SessionCard key={session.id} session={session} />)}
            </div>
          </section>
        )}
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-heading text-lg font-bold text-[#152238]">Published time slots</h2>
            <Link to="/sessions" className="text-sm font-bold text-[#063F83] hover:underline">View confirmed sessions</Link>
          </div>
          {slots.length
            ? <div className="grid gap-4 md:grid-cols-2">{slots.map((session) => <SessionCard key={session.id} session={session} />)}</div>
            : <p className="rounded-2xl border border-[#E2EAE6] bg-white p-5 text-sm text-[#64748B]">You haven’t published any time slots yet.</p>}
        </section>
      </div>
      <HostSessionDialog isOpen={creating} onClose={() => setParams({}, { replace: true })} />
    </AppShell>
  );
}
