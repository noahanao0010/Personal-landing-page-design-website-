import React, { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, Loader2, ShieldAlert } from 'lucide-react';
import { useStudio } from '../../context/StudioContext';
import { adminLoginSchema } from '../../lib/validation';
import { BrandLogo } from '../../components/ui/BrandLogo';

export function AdminLoginPage() {
  const { adminUser, loginDemoAdmin } = useStudio();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTarget = (location.state as { from?: string } | null)?.from || '/admin';

  const [email, setEmail] = useState('director@rytnao.example');
  const [passphrase, setPassphrase] = useState('');
  const [showPassphrase, setShowPassphrase] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');

  if (adminUser) {
    return <Navigate to={redirectTarget} replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setFormError('');

    const parsed = adminLoginSchema.safeParse({ email, passphrase });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || 'form');
        if (!next[key]) next[key] = issue.message;
      }
      setErrors(next);
      return;
    }

    setErrors({});
    setLoading(true);
    await new Promise((resolve) => window.setTimeout(resolve, 300));
    loginDemoAdmin(parsed.data.email);
    setLoading(false);
    navigate(redirectTarget, { replace: true });
  };

  const handleQuickDemoAccess = async () => {
    if (loading) return;
    setErrors({});
    setFormError('');
    setLoading(true);
    await new Promise((resolve) => window.setTimeout(resolve, 250));
    loginDemoAdmin('director@rytnao.example');
    setLoading(false);
    navigate(redirectTarget, { replace: true });
  };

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
        <p className="font-mono-tech text-xs uppercase tracking-widest text-[#9D8BFF]">
          Ryt_Nao Control Room · Demo Access Mode
        </p>
        <h1 className="mt-2 font-heading text-2xl font-semibold text-[#E9E9ED]">
          Studio Administration
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-[#777B89]">
          Public registration is disabled. This preview provides a labelled local Demo Access Mode;
          no real credentials are verified or stored.
        </p>

        <div className="mt-5 rounded-xl border border-[#E8B65D]/35 bg-[#E8B65D]/10 p-4">
          <div className="flex items-start gap-2.5">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#E8B65D]" aria-hidden="true" />
            <p className="text-xs leading-relaxed text-[#E9E9ED]/90">
              Production security notice: Live deployments must replace this demo gate with
              server-verified authentication, HTTP-only session cookies, RBAC authorization, and
              protected backend API endpoints.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
          {formError && (
            <div
              role="alert"
              className="rounded-lg border border-[#ED777F]/40 bg-[#ED777F]/10 px-3.5 py-2.5 text-xs text-[#ED777F]"
            >
              {formError}
            </div>
          )}

          <div>
            <label htmlFor="admin-email" className="block text-xs font-medium text-[#E9E9ED]">
              Studio Operator Email
            </label>
            <input
              id="admin-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={Boolean(errors.email)}
              className="mt-1.5 min-h-11 w-full rounded-lg border border-white/12 bg-[#08090D] px-3.5 py-2 text-sm text-[#E9E9ED] focus:border-[#9D8BFF] focus:outline-none"
            />
            {errors.email && <p className="mt-1 text-xs text-[#ED777F]">{errors.email}</p>}
          </div>

          <div>
            <label htmlFor="admin-passphrase" className="block text-xs font-medium text-[#E9E9ED]">
              Demo Access Key (any 4+ chars for preview validation)
            </label>
            <div className="relative mt-1.5">
              <input
                id="admin-passphrase"
                type={showPassphrase ? 'text' : 'password'}
                value={passphrase}
                onChange={(e) => setPassphrase(e.target.value)}
                aria-invalid={Boolean(errors.passphrase)}
                placeholder="Enter demo key (e.g. demo)"
                className="min-h-11 w-full rounded-lg border border-white/12 bg-[#08090D] py-2 pl-3.5 pr-11 text-sm text-[#E9E9ED] placeholder:text-[#777B89] focus:border-[#9D8BFF] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassphrase((v) => !v)}
                aria-label={showPassphrase ? 'Hide access key' : 'Show access key'}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-2 text-[#777B89] hover:text-[#E9E9ED]"
              >
                {showPassphrase ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
            {errors.passphrase && (
              <p className="mt-1 text-xs text-[#ED777F]">{errors.passphrase}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#9D8BFF] px-4 py-2.5 text-xs font-semibold tracking-wider text-[#08090D] transition-colors hover:bg-[#b1a2ff] disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            <span>SIGN IN (DEMO MODE)</span>
          </button>
        </form>

        <div className="mt-4 border-t border-white/10 pt-4">
          <button
            type="button"
            disabled={loading}
            onClick={handleQuickDemoAccess}
            className="flex min-h-11 w-full items-center justify-center rounded-lg border border-white/15 bg-[#1B1E29] px-4 py-2 text-xs font-semibold text-[#E9E9ED] transition-colors hover:bg-white/10"
          >
            One-Click Demo Access Mode
          </button>
        </div>
      </main>

      <footer className="mx-auto w-full max-w-md text-center text-xs text-[#777B89]">
        Private Environment Preview · Public registration disabled
      </footer>
    </div>
  );
}
