import { useEffect, useRef, useState } from 'react';
import { CalendarDays, Search, SlidersHorizontal, Users } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { OpenSessionCard } from '../components/skills/OpenSessionCard';
import { PeerCard } from '../components/skills/PeerCard';
import { useApp } from '../context/AppContext';
import { SKILL_CATEGORIES } from '../data/mockData';
import { HOST_LEVELS, hostedOfferingId, isAvailableSlot } from '../lib/hostedSessions';
import type { Session } from '../types';

const selectClass = 'w-full rounded-xl border border-[#C9DCD3] bg-white px-3 py-2.5 text-sm text-[#152238] focus:outline-none focus:ring-2 focus:ring-[#137453]';

const tabOptions = [
  { id: 'sessions', label: 'Sessions', Icon: CalendarDays },
  { id: 'mentors', label: 'Mentors', Icon: Users },
] as const;

const levels = [...HOST_LEVELS, 'Expert'];

export function ExploreSkillsPage() {
  const { users, sessions, currentUser, isDbLoading } = useApp();
  const [params, setParams] = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const resultsRef = useRef<HTMLElement>(null);

  const view = params.get('view') === 'mentors' ? 'mentors' : 'sessions';
  const search = params.get('search') || '';
  const query = search.trim().toLowerCase();
  const category = params.get('category') || '';
  const level = params.get('level') || '';
  const format = params.get('format') || '';
  const sort = params.get('sort') || '';
  const publishedId = params.get('published');

  const advancedCount = [level, format, view === 'mentors' && sort].filter(Boolean).length;
  const hasFilters = Boolean(query || category || advancedCount);
  const matchesText = (...values: (string | undefined)[]) =>
    !query || values.some((value) => value?.toLowerCase().includes(query));
  const matchesCategory = (value: string) => !category || value.toLowerCase() === category.toLowerCase();
  const matchesFormat = (value: string) => !format || value === format || value === 'Both';
  const matchesSession = (session: Session) =>
    matchesCategory(session.skillCategory) &&
    (!level || session.skillLevel === level) &&
    matchesFormat(session.meetingMode) &&
    matchesText(session.title, session.skillName, session.teacherName, session.description, session.learningGoal, ...(session.topics || []));

  const byOffering = new Map<string, { session: Session; slotCount: number }>();
  const mentorSlots = new Map<string, Session[]>();
  const profiles = new Map(users.map((user) => [user.id, user]));
  const available = sessions.filter((session) => isAvailableSlot(session))
    .sort((a, b) => (a.startsAt || '').localeCompare(b.startsAt || ''));
  for (const slot of available) {
    const teacher = profiles.get(slot.teacherId);
    const session = teacher ? { ...slot, teacherName: teacher.name, teacherAvatar: teacher.avatar } : slot;
    if (!matchesSession(session)) continue;
    const id = hostedOfferingId(session);
    const listing = byOffering.get(id);
    if (listing) listing.slotCount += 1;
    else byOffering.set(id, { session, slotCount: 1 });

    const hosted = mentorSlots.get(session.teacherId);
    if (hosted) hosted.push(session);
    else mentorSlots.set(session.teacherId, [session]);
  }

  const listings = [...byOffering.entries()].sort(([a], [b]) => Number(b === publishedId) - Number(a === publishedId));
  const mentors = users.flatMap((peer) => {
    if (peer.id === currentUser.id) return [];
    const identityMatches = matchesText(peer.name, peer.major, peer.university);
    const canTeachInFormat = !format || peer.availability.some((slot) => matchesFormat(slot.mode));
    const teaching = canTeachInFormat ? peer.skillsTeaching.filter((skill) =>
      matchesCategory(skill.category) && (!level || skill.proficiency === level) &&
      (identityMatches || matchesText(skill.skillName, skill.description)),
    ) : [];
    const hosted = mentorSlots.get(peer.id) || [];
    const skills = [...new Set([...teaching.map((skill) => skill.skillName), ...hosted.map((slot) => slot.skillName)])];
    return skills.length ? [{ peer, skills, taught: peer.skillsTeaching.reduce((sum, skill) => sum + skill.sessionCount, 0) }] : [];
  }).sort((a, b) => {
    if (sort === 'rating') return b.peer.rating - a.peer.rating || b.peer.reviewCount - a.peer.reviewCount;
    if (sort === 'taught') return b.taught - a.taught;
    return 0;
  });

  const publishedVisible = Boolean(publishedId && view === 'sessions' && byOffering.has(publishedId));
  useEffect(() => {
    if (!publishedVisible) return;
    const frame = requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ block: 'start' }));
    return () => cancelAnimationFrame(frame);
  }, [publishedId, publishedVisible]);

  const change = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete('published');
    setParams(next, { replace: key !== 'view' });
  };

  const reset = () => setParams(view === 'mentors' ? { view } : {}, { replace: true });
  const count = view === 'sessions' ? listings.length : mentors.length;
  const loading = isDbLoading && count === 0;

  return (
    <AppShell pageTitle="Explore Skills" showSkillSearch={false}>
      <div className="space-y-6">
        <section className="relative overflow-hidden rounded-3xl border border-[#D5E6DE] bg-gradient-to-br from-[#E9F4EE] via-[#F3F8F5] to-[#EDF4FA] px-5 py-6 sm:px-8 sm:py-8">
          <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-40 hidden h-[27rem] w-[27rem] rounded-full border-[28px] border-[#BBDAC9]/45 ring-[2.5rem] ring-[#DEEBF3]/60 md:block" />
          <div className="relative">
            <h1 className="font-heading text-3xl font-extrabold tracking-tight text-[#152238] sm:text-4xl">Explore Skills</h1>
            <p className="mt-2 text-sm text-[#435970] sm:text-base">Find a session or a student mentor.</p>

            <div className="mt-5 grid grid-cols-[minmax(0,1fr)_auto] gap-2.5 sm:grid-cols-[minmax(0,1fr)_minmax(0,12rem)_auto]">
              <div className="relative col-span-2 sm:col-span-1">
                <Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#137453]" />
                <input type="search" aria-label="Search skills and mentors" placeholder="Search a skill or mentor"
                  value={search} onChange={(event) => change('search', event.target.value)}
                  className="w-full rounded-xl border border-[#C9DCD3] bg-white py-2.5 pl-10 pr-3 text-sm text-[#152238] placeholder:text-[#66788A] focus:outline-none focus:ring-2 focus:ring-[#137453]" />
              </div>
              <select aria-label="Category" className={selectClass} value={category} onChange={(event) => change('category', event.target.value)}>
                <option value="">All categories</option>
                {SKILL_CATEGORIES.map((item) => <option key={item.id}>{item.name}</option>)}
              </select>
              <button type="button" aria-expanded={filtersOpen} aria-controls="explore-filters" onClick={() => setFiltersOpen(!filtersOpen)}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#C9DCD3] bg-white px-3.5 text-sm font-bold text-[#152238] hover:bg-[#F7FAF8]">
                <SlidersHorizontal aria-hidden="true" className="h-4 w-4 text-[#137453]" />
                Filters{advancedCount > 0 && <span className="rounded-full bg-[#E4F1EA] px-1.5 text-xs text-[#0C5B41]">{advancedCount}</span>}
              </button>
            </div>

            <div id="explore-filters" hidden={!filtersOpen} className="mt-3 rounded-xl border border-[#D5E6DE] bg-white/75 p-3">
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="space-y-1 text-xs font-semibold text-[#28445D]">
                  <span>Level</span>
                  <select className={selectClass} value={level} onChange={(event) => change('level', event.target.value)}>
                    <option value="">All levels</option>
                    {levels.map((option) => <option key={option}>{option}</option>)}
                  </select>
                </label>
                <label className="space-y-1 text-xs font-semibold text-[#28445D]">
                  <span>Meeting format</span>
                  <select className={selectClass} value={format} onChange={(event) => change('format', event.target.value)}>
                    <option value="">Any format</option>
                    <option value="Online">Online</option>
                    <option value="On-Campus">On campus</option>
                  </select>
                </label>
                {view === 'mentors' && <label className="space-y-1 text-xs font-semibold text-[#28445D]">
                  <span>Sort mentors by</span>
                  <select className={selectClass} value={sort} onChange={(event) => change('sort', event.target.value)}>
                    <option value="">Recommended</option>
                    <option value="rating">Highest rated</option>
                    <option value="taught">Most sessions taught</option>
                  </select>
                </label>}
              </div>
            </div>
          </div>
        </section>

        <section ref={resultsRef} aria-label={view === 'sessions' ? 'Open sessions' : 'Mentors'} className="scroll-mt-20 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DCE9E3]">
            <div role="group" aria-label="Explore results" className="flex gap-4 sm:gap-6">
              {tabOptions.map(({ id, label, Icon }) => (
                <button key={id} type="button" aria-pressed={view === id}
                  onClick={() => change('view', id === 'sessions' ? '' : id)}
                  className={`inline-flex items-center gap-2 border-b-2 px-1 pb-3 text-sm font-bold transition-colors ${
                    view === id ? 'border-[#137453] text-[#0C5B41]' : 'border-transparent text-[#51647B] hover:text-[#152238]'
                  }`}>
                  <Icon aria-hidden="true" className="h-4 w-4" />{label}
                </button>
              ))}
            </div>
            {hasFilters && <button type="button" onClick={reset} className="pb-3 text-xs font-bold text-[#063F83] hover:underline">Clear filters</button>}
          </div>

          {loading ? (
            <p role="status" className="py-6 text-sm text-[#51647B]">Loading {view}…</p>
          ) : count === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#C8DAD1] bg-white/70 p-8 text-center">
              <Search aria-hidden="true" className="mx-auto mb-3 h-5 w-5 text-[#137453]" />
              <h2 className="font-heading text-base font-extrabold text-[#152238]">
                {view === 'sessions' ? 'No open sessions found' : 'No mentors found'}
              </h2>
              {view === 'sessions' && mentors.length > 0 && (
                <button type="button" onClick={() => change('view', 'mentors')} className="mt-3 text-sm font-bold text-[#063F83] hover:underline">See mentors</button>
              )}
            </div>
          ) : view === 'sessions' ? (
            <div className="grid gap-4 md:grid-cols-2">
              {listings.map(([id, { session, slotCount }]) => (
                <OpenSessionCard key={id} session={session} slotCount={slotCount} owned={session.teacherId === currentUser.id} />
              ))}
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
              {mentors.map(({ peer, skills }) => <PeerCard key={peer.id} peer={peer} skills={skills} />)}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
