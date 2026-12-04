import React, { useEffect, useMemo, useRef } from 'react';
import { cn } from '@/lib/utils';
import './neural-access-login.css';

export interface MercuryAuthShellProps {
  brandId?: string;
  title: React.ReactNode;
  subtitle?: string;
  className?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

/**
 * Liquid-mercury authentication shell featuring an SVG gooey filter,
 * mouse-parallax floating mercury blobs, and high-contrast Space Mono / Inter styling.
 */
export const MercuryAuthShell: React.FC<MercuryAuthShellProps> = ({
  brandId = 'SwapSkill // Access',
  title,
  subtitle,
  className,
  children,
  footer,
}) => {
  // Generate static random values once per mount to prevent hydration mismatches
  const blobsData = useMemo(
    () =>
      Array.from({ length: 6 }).map((_, idx) => ({
        size: ((idx * 37) % 180) + 160,
        left: ((idx * 17 + 12) % 75) + 8,
        top: ((idx * 23 + 10) % 75) + 8,
        animationDelay: -(idx * 3.5),
        animationDuration: 16 + (idx % 4) * 4,
      })),
    []
  );

  const blobRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const x = e.clientX / window.innerWidth;
      const y = e.clientY / window.innerHeight;

      blobRefs.current.forEach((blob, index) => {
        if (blob) {
          const speed = (index + 1) * 20;
          blob.style.marginLeft = `${x * speed}px`;
          blob.style.marginTop = `${y * speed}px`;
        }
      });
    };

    document.addEventListener('mousemove', handleMouseMove);
    return () => document.removeEventListener('mousemove', handleMouseMove);
  }, []);

  return (
    <div className={cn('mercury-wrapper', className)}>
      <svg className="svg-filter-hidden" aria-hidden="true" focusable="false">
        <defs>
          <filter id="gooey">
            <feGaussianBlur in="SourceGraphic" stdDeviation="12" result="blur" />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 19 -9"
              result="goo"
            />
            <feComposite in="SourceGraphic" in2="goo" operator="atop" />
          </filter>
        </defs>
      </svg>

      <div className="stage" id="stage" aria-hidden="true">
        {blobsData.map((data, index) => (
          <div
            key={index}
            ref={(el) => {
              blobRefs.current[index] = el;
            }}
            className="blob"
            style={{
              width: `${data.size}px`,
              height: `${data.size}px`,
              left: `${data.left}%`,
              top: `${data.top}%`,
              animationDelay: `${data.animationDelay}s`,
              animationDuration: `${data.animationDuration}s`,
            }}
          />
        ))}
      </div>

      <main className="auth-container">
        <header className="header">
          <span className="brand-id">{brandId}</span>
          <h1>{title}</h1>
          {subtitle && <p className="header-sub">{subtitle}</p>}
        </header>

        {children}

        {footer && <footer className="footer-nav">{footer}</footer>}
      </main>
    </div>
  );
};

export const MercuryLogin: React.FC = () => (
  <MercuryAuthShell
    brandId="System Node: 0x992"
    title={
      <>
        NEURAL
        <br />
        ACCESS
      </>
    }
    footer={
      <>
        <a href="#encrypted">ENCRYPTED RECOVERY</a>
        <a href="#archive">NEW ARCHIVE</a>
      </>
    }
  >
    <form autoComplete="off" onSubmit={(e) => e.preventDefault()}>
      <div className="form-group">
        <label htmlFor="mercury-user-id">User Identity</label>
        <div className="input-row">
          <input id="mercury-user-id" type="text" placeholder="ID-492-BASE" required />
          <div className="input-glow" />
        </div>
      </div>

      <div className="form-group">
        <label htmlFor="mercury-sequence-key">Sequence Key</label>
        <div className="input-row">
          <input id="mercury-sequence-key" type="password" placeholder="••••••••" required />
          <div className="input-glow" />
        </div>
      </div>

      <div className="submit-wrap">
        <div className="mercury-drop" />
        <button type="submit" className="btn-base">
          Initialize Stream
        </button>
      </div>
    </form>
  </MercuryAuthShell>
);

export const Component = MercuryLogin;
export default MercuryLogin;
