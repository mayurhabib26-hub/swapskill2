import { CalendarDays, ChevronRight, Compass, LayoutDashboard, MessageSquare, Plus, Settings2, UserRound, Wallet, X } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { Logo } from './Logo';

interface SidebarProps {
  onItemClick?: () => void;
}

const navRow = 'relative flex min-w-0 items-center gap-3 rounded-xl border px-3 py-2.5 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#137453]';
const rowColor = (active: boolean) => active
  ? 'border-[#D5E6DE] bg-[#EAF3EF] text-[#0C5B41]'
  : 'border-transparent text-[#28445D] hover:bg-[#F1F6F3] hover:text-[#152238]';

export function Sidebar({ onItemClick }: SidebarProps) {
  const { currentUser, sessions, conversations } = useApp();
  const pendingRequests = sessions.filter((session) =>
    session.status === 'requested' && session.teacherId === currentUser.id,
  ).length;
  const unreadMessages = conversations.reduce((total, conversation) => total + (conversation.unreadCount || 0), 0);
  const links = [
    { label: 'Dashboard', to: '/dashboard', Icon: LayoutDashboard },
    { label: 'Explore Skills', to: '/explore', Icon: Compass },
    { label: 'My Sessions', to: '/sessions', Icon: CalendarDays, count: pendingRequests, countLabel: pendingRequests === 1 ? ' request to review' : ' requests to review' },
    { label: 'Messages', to: '/messages', Icon: MessageSquare, count: unreadMessages, countLabel: unreadMessages === 1 ? ' unread message' : ' unread messages' },
    { label: 'Credits & Wallet', to: '/credits', Icon: Wallet },
  ];

  return (
    <aside className="flex h-full w-full flex-col border-r border-[#DCE9E3] bg-white">
      <div className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-[#E2EAE6] px-5">
        <Logo size="sm" to="/dashboard" onClick={onItemClick} />
        {onItemClick && <button type="button" onClick={onItemClick} aria-label="Close sidebar"
          className="rounded-lg p-2 text-[#51647B] hover:bg-[#EEF4F1] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#137453]">
          <X aria-hidden="true" className="h-5 w-5" />
        </button>}
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-3.5 py-4">
        <NavLink to="/host?create=1" onClick={onItemClick}
          className="mb-5 inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#137453] px-3 py-2.5 text-sm font-bold text-white shadow-soft transition-colors hover:bg-[#0D5D42] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#137453]">
          <Plus aria-hidden="true" className="h-4 w-4" /> Host a Session
        </NavLink>

        <nav aria-label="Main navigation" className="space-y-1">
          {links.map(({ label, to, Icon, count, countLabel }) => (
            <NavLink key={to} to={to} onClick={onItemClick}
              className={({ isActive }) => `${navRow} ${rowColor(isActive)}`}>
              <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />
              <span className="min-w-0 flex-1 truncate">{label}</span>
              {!!count && <span className="shrink-0 rounded-full bg-[#DCEEE4] px-1.5 py-0.5 text-xs font-bold leading-none tabular-nums text-[#0C5B41]">
                {count}<span className="sr-only">{countLabel}</span>
              </span>}
            </NavLink>
          ))}
        </nav>

        <nav aria-label="Account navigation" className="mt-auto space-y-1 pt-5">
          <div className="mb-2 border-t border-[#E2EAE6]" />
          <NavLink to="/settings" onClick={onItemClick}
            className={({ isActive }) => `${navRow} ${rowColor(isActive)}`}>
            <Settings2 aria-hidden="true" className="h-4 w-4 shrink-0" /> Settings
          </NavLink>
          <NavLink to="/profile" onClick={onItemClick}
            className={({ isActive }) => `${navRow} ${rowColor(isActive)}`}>
            {currentUser.avatar
              ? <img src={currentUser.avatar} alt="" className="h-8 w-8 shrink-0 rounded-full object-cover" />
              : <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EAF3EF] text-[#137453]">
                <UserRound aria-hidden="true" className="h-4 w-4" />
              </span>}
            <span className="min-w-0 flex-1">
              <span className="block truncate leading-tight">My Profile</span>
              <span className="mt-0.5 block truncate text-xs font-medium text-[#51647B]">{currentUser.name}</span>
            </span>
            <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-[#51647B]" />
          </NavLink>
        </nav>
      </div>
    </aside>
  );
}
