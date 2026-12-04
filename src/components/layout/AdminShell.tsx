import React, { useEffect, useState } from 'react';
import { Link, NavLink, Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  ExternalLink,
  FolderKanban,
  Home,
  LayoutDashboard,
  Layers,
  LogOut,
  Menu,
  Package,
  Settings,
  Tag,
  X,
} from 'lucide-react';
import { useStudio } from '../../context/StudioContext';
import { BrandLogo } from '../ui/BrandLogo';

const ADMIN_NAV = [
  { label: 'Dashboard', to: '/admin', icon: LayoutDashboard, end: true },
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
  const { adminUser, logoutDemoAdmin } = useStudio();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  if (!adminUser) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }

  const handleLogout = () => {
    logoutDemoAdmin();
    navigate('/admin/login');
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
          <p className="font-mono-tech text-[11px] uppercase tracking-widest text-[#9D8BFF]">
            Control Room · Demo Access
          </p>
        </div>

        <nav aria-label="Control Room navigation" className="flex-1 space-y-1 p-4">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex min-h-11 items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#1B1E29] text-[#E9E9ED] ring-1 ring-[#9D8BFF]/40'
                      : 'text-[#777B89] hover:bg-white/5 hover:text-[#E9E9ED]'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4 space-y-2">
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
            <span>Sign out of Demo Mode</span>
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
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `flex min-h-11 items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium ${
                        isActive ? 'bg-[#1B1E29] text-[#E9E9ED]' : 'text-[#777B89]'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
            <div className="border-t border-white/10 p-4 space-y-2">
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

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden font-mono-tech text-xs text-[#777B89] sm:inline">
              {adminUser.email}
            </span>
            <Link
              to="/admin/projects/new"
              aria-label="Create new project"
              className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#9D8BFF] px-3 sm:px-4 py-2 text-xs font-semibold text-[#08090D] transition-colors hover:bg-[#b1a2ff] whitespace-nowrap"
            >
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              <span>New<span className="hidden sm:inline"> Project</span></span>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-5 pb-16 sm:p-8">{children}</main>
      </div>
    </div>
  );
}
