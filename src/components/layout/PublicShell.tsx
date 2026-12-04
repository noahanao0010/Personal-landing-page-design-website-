import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowUp, Menu, X } from 'lucide-react';
import { useStudio } from '../../context/StudioContext';
import { BrandLogo } from '../ui/BrandLogo';
import { EncryptedContactActions } from '../ui/EncryptedContactActions';
import { ScrollProgressRail } from '../motion/StudioMotionPrimitives';

const NAV_ITEMS = [
  { label: 'WORKS', to: '/works' },
  { label: 'STUDIO', to: '/studio' },
  { label: 'PLAYGROUND', to: '/playground' },
  { label: 'JOURNAL', to: '/journal' },
  { label: 'ABOUT', to: '/about' },
];

export function PublicShell({ children }: { children: React.ReactNode }) {
  const { db } = useStudio();
  const location = useLocation();
  const shouldReduceMotion = useReducedMotion();
  const [scrolled, setScrolled] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close drawer on route change
  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  // Focus management, Escape key, and background scroll locking for mobile drawer
  useEffect(() => {
    if (!drawerOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDrawerOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [drawerOpen]);

  const isHeroTop = location.pathname === '/' && !scrolled;

  return (
    <div className="flex min-h-screen flex-col bg-[#08090D] text-[#E9E9ED]">
      <ScrollProgressRail />

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[#9D8BFF] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#08090D]"
      >
        Skip to main content
      </a>

      <header
        className={`fixed inset-x-0 top-0 z-40 h-20 transition-colors duration-200 ${
          isHeroTop
            ? 'border-b border-transparent bg-transparent'
            : 'border-b border-white/10 bg-[#08090D]/95 backdrop-blur-md'
        }`}
      >
        <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-8 px-5 sm:px-8 lg:px-12">
          <Link
            to="/"
            aria-label="Ryt_Nao Home"
            className="whitespace-nowrap shrink-0 rounded-lg py-1"
          >
            <BrandLogo />
          </Link>

          <nav aria-label="Primary navigation" className="hidden items-center gap-7 lg:flex">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `relative whitespace-nowrap shrink-0 py-2 font-mono-tech text-xs tracking-[0.12em] transition-colors ${
                    isActive ? 'text-[#E9E9ED]' : 'text-[#777B89] hover:text-[#E9E9ED]'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span>{item.label}</span>
                    {isActive && (
                      <motion.span
                        layoutId="public-nav-indicator"
                        transition={
                          shouldReduceMotion
                            ? { duration: 0 }
                            : { type: 'spring', stiffness: 420, damping: 34 }
                        }
                        className="absolute inset-x-0 bottom-0 h-[2px] bg-[#9D8BFF]"
                      />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/contact"
              className="hidden min-h-11 items-center rounded-[10px] bg-[#9D8BFF] px-5 py-2.5 text-xs font-semibold tracking-wider text-[#08090D] transition-transform duration-150 hover:-translate-y-0.5 hover:bg-[#b1a2ff] whitespace-nowrap shrink-0 lg:inline-flex"
            >
              LET&apos;S TALK
            </Link>

            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={drawerOpen}
              aria-controls="mobile-navigation-drawer"
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-white/12 bg-[#11131B] text-[#E9E9ED] transition-colors hover:border-white/25 lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Full-Height Navigation Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            id="mobile-navigation-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 z-50 flex flex-col justify-between bg-[#08090D] px-6 py-6 lg:hidden"
          >
            <div className="flex items-center justify-between">
              <Link to="/" onClick={() => setDrawerOpen(false)}>
                <BrandLogo />
              </Link>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  menuButtonRef.current?.focus();
                }}
                aria-label="Close navigation menu"
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-white/12 bg-[#11131B] text-[#E9E9ED]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <nav aria-label="Mobile links" className="my-auto flex flex-col gap-3">
              {NAV_ITEMS.map((item, idx) => (
                <motion.div
                  key={item.to}
                  initial={shouldReduceMotion ? false : { opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: shouldReduceMotion ? 0 : idx * 0.04, duration: 0.25 }}
                >
                  <NavLink
                    to={item.to}
                    onClick={() => setDrawerOpen(false)}
                    className={({ isActive }) =>
                      `flex min-h-12 items-center justify-between border-b border-white/8 py-3 font-display text-2xl font-semibold tracking-tight ${
                        isActive ? 'text-[#9D8BFF]' : 'text-[#E9E9ED]'
                      }`
                    }
                  >
                    <span>{item.label}</span>
                  </NavLink>
                </motion.div>
              ))}
              <Link
                to="/contact"
                onClick={() => setDrawerOpen(false)}
                className="mt-4 inline-flex min-h-12 items-center justify-center rounded-xl bg-[#9D8BFF] px-6 py-3 font-display text-sm font-semibold tracking-wider text-[#08090D]"
              >
                LET&apos;S TALK
              </Link>
            </nav>

            <div className="flex items-center justify-between border-t border-white/10 pt-4 text-xs text-[#777B89]">
              <span>{db.siteSettings.tagline}</span>
              <Link
                to="/admin/login"
                onClick={() => setDrawerOpen(false)}
                className="font-mono-tech text-[#9D8BFF] underline underline-offset-4"
              >
                Control Room
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <main id="main-content" className="flex-1 pt-20">
        {children}
      </main>

      <footer className="border-t border-white/10 bg-[#08090D]">
        <div className="mx-auto max-w-[1440px] px-5 py-16 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 gap-12 md:grid-cols-12">
            <div className="md:col-span-5">
              <BrandLogo />
              <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#777B89]">
                {db.siteSettings.tagline} {db.siteSettings.positioning} crafting websites,
                applications, interactive worlds, 3D systems, and digital publications.
              </p>
              <EncryptedContactActions variant="footer" />
            </div>

            <div className="md:col-span-2">
              <h2 className="font-mono-tech text-xs uppercase tracking-widest text-[#E9E9ED]">
                Exhibition
              </h2>
              <ul className="mt-4 space-y-2.5 text-sm text-[#777B89]">
                <li>
                  <Link to="/works" className="hover:text-[#E9E9ED]">
                    Works
                  </Link>
                </li>
                <li>
                  <Link to="/studio" className="hover:text-[#E9E9ED]">
                    Studio
                  </Link>
                </li>
                <li>
                  <Link to="/studio/assets" className="hover:text-[#E9E9ED]">
                    Asset Library
                  </Link>
                </li>
                <li>
                  <Link to="/playground" className="hover:text-[#E9E9ED]">
                    Playground
                  </Link>
                </li>
                <li>
                  <Link to="/journal" className="hover:text-[#E9E9ED]">
                    Journal
                  </Link>
                </li>
              </ul>
            </div>

            <div className="md:col-span-3">
              <h2 className="font-mono-tech text-xs uppercase tracking-widest text-[#E9E9ED]">
                Departments
              </h2>
              <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm text-[#777B89]">
                {db.departments
                  .filter((d) => d.visible)
                  .map((dept) => (
                    <li key={dept.id}>
                      <Link to={dept.route} className="hover:text-[#E9E9ED]">
                        {dept.shortName}
                      </Link>
                    </li>
                  ))}
              </ul>
            </div>

            <div className="md:col-span-2">
              <h2 className="font-mono-tech text-xs uppercase tracking-widest text-[#E9E9ED]">
                Platform
              </h2>
              <ul className="mt-4 space-y-2.5 text-sm text-[#777B89]">
                <li>
                  <Link to="/about" className="hover:text-[#E9E9ED]">
                    About Studio
                  </Link>
                </li>
                <li>
                  <Link to="/contact" className="hover:text-[#E9E9ED]">
                    Contact
                  </Link>
                </li>
                <li>
                  <Link to="/pay" className="hover:text-[#9D8BFF]">
                    Payments / Settle
                  </Link>
                </li>
                <li>
                  <Link to="/admin/login" className="hover:text-[#9D8BFF]">
                    Control Room
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-white/8 pt-6 text-xs text-[#777B89]">
            <p>
              © {new Date().getFullYear()} Ryt_Nao®. Independent Creative Technology Studio.
            </p>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-white/10 px-3.5 py-2 text-xs font-medium text-[#E9E9ED] transition-colors hover:border-white/25"
            >
              <span>Back to top</span>
              <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
