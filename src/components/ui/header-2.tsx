import { useEffect, useId, useRef, useState, type MouseEvent } from 'react';
import { motion, useReducedMotion, useScroll, useSpring, useTransform, type MotionStyle } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { Logo } from '@/components/layout/Logo';
import { useLenis } from '@/components/scroll/SmoothScroll';
import { Button, buttonVariants } from '@/components/ui/button';
import { MenuToggleIcon } from '@/components/ui/menu-toggle-icon';
import './header-2.css';

export interface HeaderProps {
  links: ReadonlyArray<{ label: string; href: string }>;
  signedIn: boolean;
}

const desktopBreakpoint = '(min-width: 850px)';

export function Header({ links, signedIn }: HeaderProps) {
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const toggle = useRef<HTMLButtonElement>(null);
  const { scrollTo } = useLenis();
  const navigate = useNavigate();
  const reducedMotion = useReducedMotion();
  const { scrollY } = useScroll();
  const scrollProgress = useTransform(scrollY, [0, 140], [0, 1]);
  const navbarProgress = useSpring(scrollProgress, { stiffness: 210, damping: 31, restDelta: 0.001 });

  useEffect(() => {
    if (!open) return;
    const desktop = window.matchMedia(desktopBreakpoint);
    const closeOnDesktop = () => {
      if (desktop.matches) setOpen(false);
    };
    desktop.addEventListener('change', closeOnDesktop);
    return () => desktop.removeEventListener('change', closeOnDesktop);
  }, [open]);

  const closeMenu = () => setOpen(false);

  const goToSection = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

    const hash = event.currentTarget.hash;
    const section = document.getElementById(hash.slice(1));
    if (!section) return;

    event.preventDefault();
    closeMenu();
    if (window.location.hash !== hash) navigate(hash, { preventScrollReset: true });

    requestAnimationFrame(() => {
      section.focus({ preventScroll: true });
      scrollTo(section, { duration: 1.1, offset: -18, immediate: reducedMotion === true });
    });
  };
  const accountActions = (
    <>
      {!signedIn && (
        <Button asChild variant="outline" className="swap-navbar-signin">
          <Link to="/login" onClick={closeMenu}>Log in</Link>
        </Button>
      )}
      <Button asChild className="swap-navbar-primary">
        <Link to={signedIn ? '/dashboard' : '/signup'} onClick={closeMenu}>
          {signedIn ? 'Dashboard' : 'Join SwapSkill'}
        </Link>
      </Button>
    </>
  );

  return (
    <motion.header
      className="swap-navbar"
      style={{ '--nav-progress': navbarProgress } as MotionStyle}
      data-menu-open={open}
      onBlur={(event) => {
        if (open && !event.currentTarget.contains(event.relatedTarget)) closeMenu();
      }}
      onKeyDown={(event) => {
        if (!open || event.key !== 'Escape') return;
        closeMenu();
        toggle.current?.focus();
      }}
    >
      <nav className="swap-navbar-row" aria-label="Main navigation">
        <Logo size="sm" onClick={() => {
          closeMenu();
          scrollTo(0, { immediate: reducedMotion === true });
        }} />
        <div className="swap-navbar-links">
          {links.map(({ label, href }) => (
            <a key={href} className={buttonVariants({ variant: 'ghost' })} href={href} onClick={goToSection}>{label}</a>
          ))}
        </div>
        <div className="swap-navbar-actions">{accountActions}</div>
        <Button
          ref={toggle}
          type="button"
          size="icon"
          variant="outline"
          className="swap-navbar-toggle"
          aria-expanded={open}
          aria-controls={menuId}
          aria-label={open ? 'Close navigation' : 'Open navigation'}
          onClick={() => setOpen(!open)}
        >
          <MenuToggleIcon open={open} className="size-5" aria-hidden="true" />
        </Button>
      </nav>
      <nav id={menuId} className="swap-navbar-mobile" aria-label="Mobile navigation" hidden={!open} data-lenis-prevent>
        <div className="swap-navbar-mobile-links">
          {links.map(({ label, href }) => (
            <a key={href} className={buttonVariants({ variant: 'ghost' })} href={href} onClick={goToSection}>{label}</a>
          ))}
        </div>
        <div className="swap-navbar-mobile-actions">{accountActions}</div>
      </nav>
    </motion.header>
  );
}
