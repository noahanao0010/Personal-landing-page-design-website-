import React, { useEffect, useState } from 'react';
import { Link, NavLink, Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  ExternalLink,
  FolderKanban,
  Home,
  Inbox,
  Landmark,
  LayoutDashboard,
  Layers,
  Loader2,
  LogOut,
  Menu,
  Package,
  Settings,
  ShieldCheck,
  Tag,
  X,
} from 'lucide-react';
import { useStudio } from '../../context/StudioContext';
import { BrandLogo } from '../ui/BrandLogo';

const ADMIN_NAV = [
  { label: 'Dashboard', to: '/admin', icon: LayoutDashboard, end: true },
  { label: 'Enquiries', to: '/admin/enquiries', icon: Inbox, end: false },
  { label: 'Payments', to: '/admin/payments', icon: Landmark, end: false },
  { label: 'Projects', to: '/admin/projects', icon: FolderKanban, end: false },
  { label: 'Assets', to: '/admin/assets', icon: Package, end: false },
  { label: 'Categories', to: '/admin/categories', icon: Tag, end: false },
  { label: 'Publications', to: '/admin/publications', icon: BookOpen, end: false },
  { label: 'Homepage', to: '/admin/homepage', icon: Home, end: false },
  { label: 'Settings', to: '/admin/settings', icon: Settings, end: false },
];

export function AdminShell({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const { adminUser, authReady, cloudSynced, db, logoutAdmin } = useStudio();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  if (!authReady) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#08090D] text-[#E9E9ED]">
        <Loader2 className="h-6 w-6 animate-spin text-[#9D8BFF]" aria-hidden="true" />
        <p className="mt-3 font-mono-tech text-xs uppercase tracking-widest text-[#777B89]">
          Verifying Control Room session...
        </p>
      </div>
    );
  }

  if (!adminUser) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }

  const newEnquiryCount = db.enquiries.filter((e) => e.status === 'new').length;
  const awaitingSettlementCount = db.payments.filter(
    (p) => p.status === 'awaiting_settlement',
  ).length;

  const handleLogout = async () => {
    await logoutAdmin();
    navigate('/admin/login', { replace: true });
  };

  return (
    <div className="flex min-h-screen bg-[#08090D] text-[#E9E9ED]">
      {/* Desktop Sidebar (256px) */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-white/10 bg-[#11131B] lg:flex">
        <div className="flex h-[72px] items-center justify-between border-b border-white/10 px-6">
          <Link to="/admin" className="focus-visible:outline-none">
            <BrandLogo />
          </Link>
        </div>

        <div className="border-b border-white/8 px-6 py-3">
          <div className="flex items-center justify-between gap-2">
            <p className="font-mono-tech text-[11px] uppercase tracking-widest text-[#9D8BFF]">
              Control Room · CMS
            </p>
            <ShieldCheck className="h-3.5 w-3.5 text-[#5FC99A]" aria-hidden="true" />
          </div>
          <p className="mt-1 text-[11px] text-[#777B89]">
            {cloudSynced ? 'Cloud Firestore Live' : 'Synchronizing Cloud...'}
          </p>
        </div>

        <nav aria-label="Control Room navigation" className="flex-1 space-y-1 p-4">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            const badgeCount =
              item.to === '/admin/enquiries'
                ? newEnquiryCount
                : item.to === '/admin/payments'
                  ? awaitingSettlementCount
                  : 0;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex min-h-11 items-center justify-between gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#1B1E29] text-[#E9E9ED] ring-1 ring-[#9D8BFF]/40'
                      : 'text-[#777B89] hover:bg-white/5 hover:text-[#E9E9ED]'
                  }`
                }
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </span>
                {badgeCount > 0 && (
                  <span className="rounded-md bg-[#9D8BFF]/20 px-2 py-0.5 font-mono-tech text-[11px] font-semibold text-[#9D8BFF]">
                    {badgeCount}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-white/10 p-4">
          <Link
            to="/"
            className="flex min-h-10 items-center justify-between rounded-lg border border-white/10 bg-[#1B1E29]/60 px-3.5 py-2 text-xs font-medium text-[#E9E9ED] transition-colors hover:bg-[#1B1E29]"
          >
            <span>Public Exhibition</span>
            <ExternalLink className="h-3.5 w-3.5 text-[#777B89]" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex min-h-10 w-full items-center gap-2.5 rounded-lg px-3.5 py-2 text-xs font-medium text-[#ED777F] transition-colors hover:bg-[#ED777F]/10"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Mobile / Tablet Collapsible Sidebar */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-black/75 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Control Room navigation drawer"
        >
          <aside className="flex w-64 flex-col border-r border-white/10 bg-[#11131B]">
            <div className="flex h-[72px] items-center justify-between border-b border-white/10 px-5">
              <BrandLogo />
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close sidebar"
                className="rounded-lg p-2 text-[#777B89] hover:text-[#E9E9ED]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 p-4">
              {ADMIN_NAV.map((item) => {
                const Icon = item.icon;
                const badgeCount =
                  item.to === '/admin/enquiries'
                    ? newEnquiryCount
                    : item.to === '/admin/payments'
                      ? awaitingSettlementCount
                      : 0;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `flex min-h-11 items-center justify-between gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium ${
                        isActive ? 'bg-[#1B1E29] text-[#E9E9ED]' : 'text-[#777B89]'
                      }`
                    }
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </span>
                    {badgeCount > 0 && (
                      <span className="rounded-md bg-[#9D8BFF]/20 px-2 py-0.5 font-mono-tech text-[11px] font-semibold text-[#9D8BFF]">
                        {badgeCount}
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </nav>
            <div className="space-y-2 border-t border-white/10 p-4">
              <Link
                to="/"
                className="flex min-h-10 items-center justify-between rounded-lg border border-white/10 px-3 py-2 text-xs text-[#E9E9ED]"
              >
                <span>Public Exhibition</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="flex min-h-10 w-full items-center gap-2 rounded-lg px-3 py-2 text-xs text-[#ED777F]"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign out</span>
              </button>
            </div>
          </aside>
          <button
            type="button"
            aria-label="Close overlay"
            className="flex-1"
            onClick={() => setSidebarOpen(false)}
          />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-[72px] items-center justify-between gap-4 border-b border-white/10 bg-[#11131B]/90 px-5 sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open Control Room menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-[#1B1E29] text-[#E9E9ED] lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate font-heading text-lg font-semibold text-[#E9E9ED]">
                {title}
              </h1>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <span className="hidden font-mono-tech text-xs text-[#777B89] sm:inline">
              {adminUser.email}
            </span>
            <Link
              to="/admin/projects/new"
              aria-label="Create new project"
              className="inline-flex min-h-10 items-center gap-2 whitespace-nowrap rounded-lg bg-[#9D8BFF] px-3 py-2 text-xs font-semibold text-[#08090D] transition-colors hover:bg-[#b1a2ff] sm:px-4"
            >
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                New<span className="hidden sm:inline"> Project</span>
              </span>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-5 pb-16 sm:p-8">{children}</main>
      </div>
    </div>
  );
}
