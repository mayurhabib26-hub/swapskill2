import React, { useEffect, useRef } from 'react';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

interface AppShellProps {
  children: React.ReactNode;
  pageTitle?: string;
  showSkillSearch?: boolean;
}

export const AppShell: React.FC<AppShellProps> = ({ children, pageTitle, showSkillSearch }) => {
  const mobileNav = useRef<HTMLDialogElement>(null);
  const closeMobileNav = () => mobileNav.current?.close();
  const openMobileNav = () => {
    if (!mobileNav.current?.open) mobileNav.current?.showModal();
  };

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1024px)');
    const closeOnDesktop = (event: MediaQueryListEvent) => {
      if (event.matches) mobileNav.current?.close();
    };
    desktop.addEventListener('change', closeOnDesktop);
    return () => desktop.removeEventListener('change', closeOnDesktop);
  }, []);

  return (
    <div className="min-h-screen bg-[#F7FAF8] flex">
      {/* Desktop Sidebar (Fixed Left) */}
      <div className="hidden lg:block w-64 flex-shrink-0 fixed inset-y-0 left-0 z-30">
        <Sidebar />
      </div>

      <dialog ref={mobileNav} aria-label="Navigation"
        onClick={(event) => { if (event.target === event.currentTarget) closeMobileNav(); }}
        className="fixed inset-y-0 left-0 right-auto m-0 h-dvh max-h-none w-[min(20rem,calc(100vw_-_2rem))] max-w-none overflow-hidden border-0 bg-white p-0 shadow-2xl backdrop:bg-[#152238]/45 lg:hidden">
        <Sidebar onItemClick={closeMobileNav} />
      </dialog>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <Topbar onOpenMobileNav={openMobileNav} pageTitle={pageTitle} showSkillSearch={showSkillSearch} />
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
