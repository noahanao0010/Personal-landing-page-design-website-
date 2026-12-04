import React from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { ArrowLeft, Loader2, Lock, LogOut, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useStudio } from '../../context/StudioContext';
import { BrandLogo } from '../../components/ui/BrandLogo';

export function AdminLoginPage() {
  const {
    adminUser,
    authReady,
    authLoading,
    unauthorizedEmail,
    signInWithGoogle,
    logoutAdmin,
  } = useStudio();
  const location = useLocation();
  const redirectTarget = (location.state as { from?: string } | null)?.from || '/admin';

  if (!authReady) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#08090D] text-[#E9E9ED]">
        <Loader2 className="h-6 w-6 animate-spin text-[#9D8BFF]" aria-hidden="true" />
        <p className="mt-3 font-mono-tech text-xs uppercase tracking-widest text-[#777B89]">
          Checking Control Room session...
        </p>
      </div>
    );
  }

  if (adminUser) {
    return <Navigate to={redirectTarget} replace />;
  }

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[#08090D] px-5 py-8 text-[#E9E9ED]">
      <div className="mx-auto flex w-full max-w-md items-center justify-between">
        <Link to="/">
          <BrandLogo />
        </Link>
        <Link
          to="/"
          className="inline-flex min-h-10 items-center gap-1.5 text-xs text-[#777B89] hover:text-[#E9E9ED]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Public Exhibition</span>
        </Link>
      </div>

      <main className="mx-auto my-8 w-full max-w-md rounded-2xl border border-white/12 bg-[#11131B] p-6 sm:p-8">
        <div className="flex items-center justify-between gap-3">
          <p className="font-mono-tech text-xs uppercase tracking-widest text-[#9D8BFF]">
            Ryt_Nao Control Room
          </p>
          <Lock className="h-4 w-4 text-[#9D8BFF]" aria-hidden="true" />
        </div>

        <h1 className="mt-2 font-heading text-2xl font-semibold text-[#E9E9ED]">
          Studio Administration
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-[#777B89]">
          Sign in with your verified Google studio operator account to manage projects, assets,
          publications, enquiries, and exhibition settings. Public registration is disabled.
        </p>

        {unauthorizedEmail ? (
          <div
            role="alert"
            className="mt-6 rounded-xl border border-[#ED777F]/40 bg-[#ED777F]/10 p-4"
          >
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#ED777F]" aria-hidden="true" />
              <div>
                <p className="text-xs font-semibold text-[#E9E9ED]">
                  Unauthorized Google Account
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#E9E9ED]/85">
                  <span className="font-mono-tech">{unauthorizedEmail}</span> does not have
                  Control Room operator permissions. Sign in with an authorized studio account or
                  ask a Studio Director to add your UID in Settings.
                </p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={authLoading}
                onClick={signInWithGoogle}
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-[#9D8BFF] px-4 py-2 text-xs font-semibold text-[#08090D] hover:bg-[#b1a2ff] disabled:opacity-60"
              >
                {authLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                <span>Switch Google Account</span>
              </button>
              <button
                type="button"
                onClick={logoutAdmin}
                className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-white/15 px-3.5 py-2 text-xs text-[#E9E9ED] hover:bg-white/5"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-6 space-y-5">
            <div className="rounded-xl border border-white/10 bg-[#08090D] p-4">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#5FC99A]" aria-hidden="true" />
                <p className="text-xs leading-relaxed text-[#777B89]">
                  Protected by Firebase Authentication and Cloud Firestore security rules. Only
                  verified studio directors and delegated administrators are permitted.
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={authLoading}
              onClick={signInWithGoogle}
              className="flex min-h-12 w-full items-center justify-center gap-3 rounded-lg bg-[#E9E9ED] px-4 py-2.5 text-sm font-semibold text-[#08090D] transition-colors hover:bg-white disabled:opacity-60"
            >
              {authLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.09.73-2.48 1.16-4.22 1.16-3.24 0-5.99-2.19-6.97-5.13H1.03v3.14C3.05 21.18 7.21 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.03 14.02c-.25-.73-.39-1.51-.39-2.32s.14-1.59.39-2.32V6.24H1.03C.37 7.55 0 9.03 0 11.7s.37 4.15 1.03 5.46l4-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.55c1.8 0 3.41.62 4.68 1.84l3.51-3.51C18.07 1.09 15.3 0 12 0 7.21 0 3.05 2.82 1.03 6.24l4 3.14C6.01 6.74 8.76 4.55 12 4.55Z"
                  />
                </svg>
              )}
              <span>{authLoading ? 'Authenticating...' : 'Continue with Google'}</span>
            </button>
          </div>
        )}
      </main>

      <footer className="mx-auto w-full max-w-md text-center text-xs text-[#777B89]">
        Ryt_Nao® Private Control Room · Single-Owner &amp; Delegated Team Access
      </footer>
    </div>
  );
}
