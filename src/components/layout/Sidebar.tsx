import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { Logo } from './Logo';
import { useApp } from '../../context/AppContext';
import { HostSessionDialog } from '../sessions/HostSessionDialog';
import {
  LayoutDashboard,
  Compass,
  CalendarDays,
  MessageSquare,
  User,
  Wallet,
  Settings,
  Coins,
  PlusCircle,
} from 'lucide-react';

interface SidebarProps {
  onItemClick?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ onItemClick }) => {
  const { currentUser, sessions, conversations } = useApp();
  const [hostModalOpen, setHostModalOpen] = useState(false);

  // Calculate unread / pending badges
  const pendingRequestsCount = sessions.filter(
    (s) => s.status === 'requested' && s.teacherId === currentUser.id
  ).length;

  const totalUnreadMessages = conversations.reduce((acc, c) => acc + (c.unreadCount || 0), 0);

  const mainNavItems = [
    { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
    { label: 'Explore Skills', to: '/explore', icon: Compass },
    {
      label: 'My Sessions',
      to: '/sessions',
      icon: CalendarDays,
      badge: pendingRequestsCount > 0 ? pendingRequestsCount : undefined,
    },
    {
      label: 'Messages',
      to: '/messages',
      icon: MessageSquare,
      badge: totalUnreadMessages > 0 ? totalUnreadMessages : undefined,
    },
    { label: 'Credits & Wallet', to: '/credits', icon: Wallet },
    { label: 'My Profile', to: '/profile', icon: User },
    { label: 'Settings', to: '/settings', icon: Settings },
  ];

  return (
    <aside className="w-64 bg-white border-r border-[#E2EAE6] flex flex-col justify-between h-full select-none">
      {/* Top Section: Logo & Quick Wallet Pill */}
      <div>
        <div className="h-16 px-6 py-4 border-b border-[#E2EAE6] flex items-center justify-between">
          <Logo size="sm" to="/dashboard" />
        </div>

        {/* Credit Balance Snapshot Widget */}
        <div className="p-4 mx-3 my-3 rounded-2xl bg-[#EAF6F0] border border-[#C5E9DC]">
          <div className="flex items-center justify-between text-xs text-[#063F83]">
            <span className="font-semibold uppercase tracking-wider text-[10px]">Your Wallet</span>
            <span className="flex items-center gap-1 font-bold">
              <Coins className="w-3.5 h-3.5 text-[#16845B]" />
              {currentUser.creditsAvailable} Available
            </span>
          </div>
          {currentUser.creditsHeld > 0 && (
            <div className="mt-1 text-[11px] text-amber-700 bg-amber-50 px-2 py-0.5 rounded-lg flex items-center justify-between">
              <span>Held in escrow:</span>
              <span className="font-bold">{currentUser.creditsHeld} credit</span>
            </div>
          )}
        </div>

        {/* Primary Action: Host a Skill Session */}
        <div className="px-3 mb-3">
          <button
            type="button"
            onClick={() => setHostModalOpen(true)}
            className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold text-white bg-[#16845B] hover:bg-[#126b4a] shadow-sm transition-all cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Host a Session</span>
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="px-3 space-y-1">
          {mainNavItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onItemClick}
                className={({ isActive }) =>
                  `flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                    isActive
                      ? 'bg-[#063F83] text-white shadow-sm'
                      : 'text-[#152238] hover:bg-[#F7FAF8] hover:text-[#063F83]'
                  }`
                }
              >
                <div className="flex items-center gap-3">
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  <span>{item.label}</span>
                </div>
                {item.badge !== undefined && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#16845B] text-white">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Bottom Section: User Card */}
      <div className="p-3 border-t border-[#E2EAE6]">
        {/* User Profile Mini Card */}
        <div className="flex items-center p-2 rounded-xl bg-[#F7FAF8] border border-[#E2EAE6]">
          <div className="flex items-center gap-2.5 min-w-0">
            {currentUser.avatar ? (
              <img
                src={currentUser.avatar}
                alt={currentUser.name}
                className="w-8 h-8 rounded-full object-cover ring-1 ring-[#063F83] flex-shrink-0"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-[#EAF6F0] text-[#063F83] flex items-center justify-center ring-1 ring-[#063F83] flex-shrink-0">
                <User className="w-4 h-4" />
              </div>
            )}
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#152238] truncate">{currentUser.name}</div>
              <div className="text-[10px] text-[#64748B] truncate">
                {currentUser.major || 'Complete your profile'}
              </div>
            </div>
          </div>
        </div>
      </div>
      <HostSessionDialog
        isOpen={hostModalOpen}
        onClose={() => setHostModalOpen(false)}
        onSuccess={onItemClick}
      />
    </aside>
  );
};
