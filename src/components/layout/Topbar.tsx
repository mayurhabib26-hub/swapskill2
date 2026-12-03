import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, Bell, CalendarDays, CheckCircle2, ChevronDown, CircleAlert, LogOut, Menu, Search, Settings2, UserRound, Wallet } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { sessionDateTime } from '../../lib/hostedSessions';

interface TopbarProps {
  onOpenMobileNav: () => void;
  pageTitle?: string;
  showSkillSearch?: boolean;
}

type Popover = 'notifications' | 'account';

const iconButton = 'relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#28445D] transition-colors hover:bg-[#EEF4F1] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#137453]';
const panelClass = 'absolute right-0 top-full mt-2 overflow-hidden rounded-2xl border border-[#DCE9E3] bg-white shadow-elevated';
const accountLink = 'flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-[#152238] hover:bg-[#EEF4F1]';

export function Topbar({ onOpenMobileNav, pageTitle, showSkillSearch = true }: TopbarProps) {
  const { currentUser, sessions, isMongoConnected, isDbLoading, logoutUser, addToast } = useApp();
  const [open, setOpen] = useState<Popover | null>(null);
  const [search, setSearch] = useState('');
  const controls = useRef<HTMLDivElement>(null);
  const notificationsTrigger = useRef<HTMLButtonElement>(null);
  const accountTrigger = useRef<HTMLButtonElement>(null);
  const navigate = useNavigate();

  const notifications = currentUser.id ? sessions.filter((session) =>
    (session.teacherId === currentUser.id || session.learnerId === currentUser.id) &&
    ['requested', 'accepted', 'awaiting_confirmation'].includes(session.status),
  ).slice(0, 5) : [];
  const walletLabel = currentUser.creditsHeld > 0
    ? `Wallet, ${currentUser.creditsAvailable} credits available, ${currentUser.creditsHeld} on hold`
    : `Wallet, ${currentUser.creditsAvailable} credits available`;

  useEffect(() => {
    if (!open) return;
    const dismissOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !controls.current?.contains(event.target)) setOpen(null);
    };
    const dismissWithEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(null);
      (open === 'notifications' ? notificationsTrigger : accountTrigger).current?.focus();
    };
    document.addEventListener('pointerdown', dismissOutside);
    document.addEventListener('keydown', dismissWithEscape);
    return () => {
      document.removeEventListener('pointerdown', dismissOutside);
      document.removeEventListener('keydown', dismissWithEscape);
    };
  }, [open]);

  const toggle = (panel: Popover) => setOpen((previous) => previous === panel ? null : panel);
  const close = () => setOpen(null);

  const searchSkills = (event: FormEvent) => {
    event.preventDefault();
    if (!search.trim()) return;
    close();
    navigate(`/explore?search=${encodeURIComponent(search.trim())}`);
  };

  const signOut = () => {
    close();
    logoutUser();
    addToast('Signed out', undefined, 'info');
    navigate('/login', { replace: true });
  };

  return (
    <header className="sticky top-0 z-30 h-16 border-b border-[#DCE9E3] bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-full w-full max-w-7xl items-center justify-between gap-2 px-3 sm:gap-5 sm:px-6 lg:px-8">
        <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-4">
          <button type="button" onClick={onOpenMobileNav} aria-label="Open sidebar" className={`${iconButton} lg:hidden`}>
            <Menu aria-hidden="true" className="h-5 w-5" />
          </button>
          <p className="min-w-0 truncate font-heading text-sm font-extrabold text-[#152238] sm:text-lg">
            {pageTitle || 'SwapSkill'}
          </p>
          {showSkillSearch && (
            <form onSubmit={searchSkills} className="relative hidden min-w-0 max-w-64 flex-1 sm:block">
              <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#137453]" />
              <input type="search" aria-label="Search skills" placeholder="Search skills"
                className="w-full rounded-xl border border-[#DCE9E3] bg-[#F7FAF8] py-2 pl-9 pr-3 text-sm text-[#152238] focus:outline-none focus:ring-2 focus:ring-[#137453]"
                value={search} onChange={(event) => setSearch(event.target.value)} />
            </form>
          )}
        </div>

        <div ref={controls} className="relative flex shrink-0 items-center gap-1 sm:gap-2">
          {!isDbLoading && !isMongoConnected && (
            <span role="status" title="Connection issue" className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-1.5 text-xs font-semibold text-amber-800">
              <CircleAlert aria-hidden="true" className="h-4 w-4" />
              <span className="sr-only xl:not-sr-only">Connection issue</span>
            </span>
          )}
          <Link to="/credits" aria-label={walletLabel} title={walletLabel} onClick={close}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#EAF3EF] px-2.5 text-sm font-bold text-[#0C5B41] transition-colors hover:bg-[#DCEDE4] sm:px-3">
            <Wallet aria-hidden="true" className="h-4 w-4" />
            <span className="tabular-nums">{currentUser.creditsAvailable}</span>
            <span className="hidden text-xs font-semibold sm:inline">credits</span>
          </Link>

          <button ref={notificationsTrigger} type="button" aria-label="Notifications"
            aria-expanded={open === 'notifications'} aria-controls="topbar-notifications" onClick={() => toggle('notifications')}
            className={`${iconButton} ${open === 'notifications' ? 'bg-[#EEF4F1]' : ''}`}>
            <Bell aria-hidden="true" className="h-5 w-5" />
            {notifications.length > 0 && <span aria-hidden="true" className="absolute right-2 top-1.5 h-2 w-2 rounded-full border border-white bg-[#137453]" />}
          </button>

          <span aria-hidden="true" className="mx-0.5 hidden h-6 w-px bg-[#DCE9E3] sm:block" />
          <button ref={accountTrigger} type="button" aria-label="Account" aria-expanded={open === 'account'}
            aria-controls="topbar-account" onClick={() => toggle('account')}
            className={`flex h-10 items-center gap-1.5 rounded-xl px-1 text-[#51647B] transition-colors hover:bg-[#EEF4F1] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#137453] sm:pr-2 ${open === 'account' ? 'bg-[#EEF4F1]' : ''}`}>
            {currentUser.avatar
              ? <img src={currentUser.avatar} alt="" className="h-8 w-8 rounded-full object-cover" />
              : <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EAF3EF] text-[#0C5B41]">
                <UserRound aria-hidden="true" className="h-4 w-4" />
              </span>}
            <ChevronDown aria-hidden="true" className={`hidden h-3.5 w-3.5 sm:block ${open === 'account' ? 'rotate-180' : ''}`} />
          </button>

          {open === 'notifications' && (
            <section id="topbar-notifications" aria-label="Notifications" className={`${panelClass} w-[min(21rem,calc(100vw_-_1.5rem))]`}>
              <h2 className="border-b border-[#E2EAE6] px-4 py-3 font-heading text-base font-extrabold text-[#152238]">Notifications</h2>
              {notifications.length ? (
                <ul className="max-h-64 divide-y divide-[#EAF0ED] overflow-y-auto">
                  {notifications.map((session) => {
                    const teacher = session.teacherId === currentUser.id;
                    const partner = teacher ? session.learnerName : session.teacherName;
                    const title = session.title || session.skillName;
                    const request = session.status === 'requested';
                    const confirmed = session.status === 'accepted';
                    const Icon = confirmed ? CheckCircle2 : CalendarDays;
                    const label = request ? (teacher ? `${partner} requested ${title}` : `Request pending with ${partner}`)
                      : confirmed ? `${title} confirmed with ${partner}` : `Confirm ${title} with ${partner}`;
                    return (
                      <li key={session.id}>
                        <Link to={request ? '/sessions?tab=requests' : '/sessions'} onClick={close}
                          className="flex items-start gap-3 px-4 py-3 hover:bg-[#F4F8F6]">
                          <span className="shrink-0 rounded-lg bg-[#EAF3EF] p-2 text-[#137453]"><Icon aria-hidden="true" className="h-4 w-4" /></span>
                          <span className="min-w-0">
                            <span className="block break-words text-sm font-semibold text-[#152238]">{label}</span>
                            <span className="mt-0.5 block text-xs text-[#51647B]">{sessionDateTime(session)}</span>
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              ) : <p className="px-4 py-6 text-center text-sm text-[#51647B]">No session notifications yet.</p>}
              <Link to="/sessions" onClick={close} className="flex items-center justify-between border-t border-[#E2EAE6] px-4 py-3 text-sm font-bold text-[#063F83] hover:bg-[#F4F8F6]">
                View sessions <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
            </section>
          )}

          {open === 'account' && (
            <section id="topbar-account" aria-label="Account" className={`${panelClass} w-52`}>
              <h2 className="break-words border-b border-[#E2EAE6] px-4 py-3 font-heading text-sm font-extrabold text-[#152238]">{currentUser.name}</h2>
              <div className="p-1.5">
                <Link to="/profile" onClick={close} className={accountLink}><UserRound aria-hidden="true" className="h-4 w-4 text-[#137453]" /> My profile</Link>
                <Link to="/settings" onClick={close} className={accountLink}><Settings2 aria-hidden="true" className="h-4 w-4 text-[#137453]" /> Settings</Link>
                <button type="button" onClick={signOut} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-rose-700 hover:bg-rose-50">
                  <LogOut aria-hidden="true" className="h-4 w-4" /> Sign out
                </button>
              </div>
            </section>
          )}
        </div>
      </div>
    </header>
  );
}
