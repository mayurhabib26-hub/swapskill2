import { useState } from 'react';
import { ArrowRight, CalendarDays, History, Inbox, Search, X } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { SessionCard } from '../components/sessions/SessionCard';
import { useApp } from '../context/AppContext';
import type { SessionStatus } from '../types';

const tabs = [
  { id: 'active', label: 'Active', Icon: CalendarDays, empty: 'No active sessions', hint: 'Accepted bookings will appear here.' },
  { id: 'requests', label: 'Requests', Icon: Inbox, empty: 'No pending requests', hint: 'Requests you send or receive will appear here.' },
  { id: 'history', label: 'History', Icon: History, empty: 'No past sessions', hint: 'Completed, declined, and cancelled sessions will appear here.' },
] as const;

type SessionTab = (typeof tabs)[number]['id'];

const statusTab: Record<SessionStatus, SessionTab | null> = {
  open: null,
  accepted: 'active',
  awaiting_confirmation: 'active',
  completed: 'active',
  requested: 'requests',
  settled: 'history',
  declined: 'history',
  cancelled: 'history',
};

export function SessionsPage() {
  const { sessions, currentUser, isDbLoading } = useApp();
  const [params, setParams] = useSearchParams();
  const [searchQuery, setSearchQuery] = useState('');

  const tabParam = params.get('tab');
  const currentTab = tabs.find((tab) => tab.id === (tabParam === 'pending' ? 'requests' : tabParam)) || tabs[0];
  const query = searchQuery.trim().toLowerCase();
  const mySessions = sessions.filter((session) =>
    currentUser.id && statusTab[session.status] !== null &&
    (session.teacherId === currentUser.id || session.learnerId === currentUser.id),
  );
  const requests = mySessions.filter((session) => session.status === 'requested');
  const incomingRequests = requests.filter((session) => session.teacherId === currentUser.id).length;
  const visibleSessions = mySessions.filter((session) =>
    statusTab[session.status] === currentTab.id &&
    (!query || [session.skillName, session.title, session.teacherName, session.learnerName]
      .some((value) => value?.toLowerCase().includes(query))),
  );
  const EmptyIcon = query ? Search : currentTab.Icon;
  const selectTab = (tab: SessionTab) => setParams(tab === 'active' ? {} : { tab });

  return (
    <AppShell pageTitle="My Sessions" showSkillSearch={false}>
      <div className="space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#D5E6DE] bg-gradient-to-br from-[#EEF4FA] via-[#F3F8F7] to-[#E9F4EE] p-5 sm:p-7">
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            <span className="shrink-0 rounded-2xl border border-white bg-white/80 p-3 text-[#137453] shadow-soft">
              <CalendarDays aria-hidden="true" className="h-5 w-5 sm:h-6 sm:w-6" />
            </span>
            <div>
              <h1 className="font-heading text-2xl font-extrabold tracking-tight text-[#152238] sm:text-4xl">My Sessions</h1>
              <p className="mt-1 text-sm text-[#435970]">Manage your bookings and requests.</p>
            </div>
          </div>
          <Link to="/explore" className="inline-flex items-center gap-2 rounded-xl bg-[#137453] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#0D5D42]">
            Find a session <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </Link>
        </header>

        <div className="flex flex-col-reverse justify-between gap-3 border-b border-[#DCE9E3] sm:flex-row sm:items-end">
          <div role="group" aria-label="Session views" className="flex gap-2 sm:gap-5">
            {tabs.map(({ id, label, Icon }) => (
              <button type="button" key={id} aria-pressed={currentTab.id === id} onClick={() => selectTab(id)}
                className={`inline-flex flex-1 items-center justify-center gap-1.5 border-b-2 px-1.5 pb-3 text-sm font-bold transition-colors sm:flex-none ${
                  currentTab.id === id ? 'border-[#137453] text-[#0C5B41]' : 'border-transparent text-[#51647B] hover:text-[#152238]'
                }`}>
                <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />{label}
                {id === 'requests' && incomingRequests > 0 && (
                  <span className="rounded-full bg-[#E1F0E8] px-1.5 text-xs text-[#0C5B41]">
                    {incomingRequests}<span className="sr-only"> to review</span>
                  </span>
                )}
              </button>
            ))}
          </div>
          {(mySessions.length > 1 || searchQuery) && <div className="relative w-full sm:mb-2 sm:max-w-xs">
            <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#137453]" />
            <input type="search" aria-label="Search sessions" placeholder="Search sessions"
              value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)}
              className="w-full rounded-xl border border-[#D5E6DE] bg-white py-2 pl-9 pr-3 text-sm text-[#152238] focus:outline-none focus:ring-2 focus:ring-[#137453]" />
          </div>}
        </div>

        {isDbLoading && mySessions.length === 0 ? (
          <p role="status" className="py-4 text-sm text-[#51647B]">Loading your sessions…</p>
        ) : visibleSessions.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2">
            {visibleSessions.map((session) => <SessionCard key={session.id} session={session} />)}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-[#C8DAD1] bg-white/70 px-5 py-8 text-center">
            <span className="mb-1 rounded-xl bg-[#EAF3EF] p-2.5 text-[#137453]">
              <EmptyIcon aria-hidden="true" className="h-5 w-5" />
            </span>
            <h2 className="font-heading text-base font-extrabold text-[#152238]">
              {query ? 'No sessions match your search' : currentTab.empty}
            </h2>
            {query ? (
              <button type="button" onClick={() => setSearchQuery('')} className="inline-flex items-center gap-1 text-sm font-bold text-[#063F83] hover:underline">
                <X aria-hidden="true" className="h-4 w-4" /> Clear search
              </button>
            ) : (
              <>
                <p className="text-sm text-[#51647B]">{currentTab.hint}</p>
                {currentTab.id === 'active' && requests.length > 0 && (
                  <button type="button" onClick={() => selectTab('requests')} className="mt-1 inline-flex items-center gap-1.5 text-sm font-bold text-[#063F83] hover:underline">
                    View pending requests <ArrowRight aria-hidden="true" className="h-4 w-4" />
                  </button>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
