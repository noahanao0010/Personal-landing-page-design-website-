import React, { useState } from 'react';
import { RotateCcw, Save } from 'lucide-react';
import { AdminShell } from '../../components/layout/AdminShell';
import { useStudio } from '../../context/StudioContext';
import { studioRepo } from '../../services/studioRepository';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';

export function AdminSettingsPage() {
  const { db, adminUser, pushToast, resetDemoData } = useStudio();
  const [brandName, setBrandName] = useState(db.siteSettings.brandName);
  const [tagline, setTagline] = useState(db.siteSettings.tagline);
  const [studioEmail, setStudioEmail] = useState(db.siteSettings.studioEmail);
  const [aboutIntro, setAboutIntro] = useState(db.siteSettings.aboutIntro);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const handleSaveBrand = (e: React.FormEvent) => {
    e.preventDefault();
    studioRepo.updateSiteSettings({
      brandName,
      tagline,
      studioEmail,
      aboutIntro,
    });
    pushToast({ tone: 'success', title: 'Brand settings updated' });
  };

  return (
    <AdminShell title="Settings & Security">
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Brand Information */}
        <form
          onSubmit={handleSaveBrand}
          className="space-y-4 rounded-xl border border-white/10 bg-[#11131B] p-6 xl:col-span-6"
        >
          <h2 className="font-heading text-base font-semibold text-[#E9E9ED]">
            Brand Information
          </h2>
          <div>
            <label htmlFor="set-brand" className="block text-xs text-[#777B89]">
              Brand Name
            </label>
            <input
              id="set-brand"
              type="text"
              value={brandName}
              onChange={(e) => setBrandName(e.target.value)}
              className="mt-1 min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-sm text-[#E9E9ED]"
            />
          </div>
          <div>
            <label htmlFor="set-tagline" className="block text-xs text-[#777B89]">
              Tagline
            </label>
            <input
              id="set-tagline"
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="mt-1 min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-sm text-[#E9E9ED]"
            />
          </div>
          <div>
            <label htmlFor="set-email" className="block text-xs text-[#777B89]">
              Public Placeholder Email
            </label>
            <input
              id="set-email"
              type="email"
              value={studioEmail}
              onChange={(e) => setStudioEmail(e.target.value)}
              className="mt-1 min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-sm text-[#E9E9ED]"
            />
          </div>
          <div>
            <label htmlFor="set-about" className="block text-xs text-[#777B89]">
              Studio Introduction Copy
            </label>
            <textarea
              id="set-about"
              rows={3}
              value={aboutIntro}
              onChange={(e) => setAboutIntro(e.target.value)}
              className="mt-1 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-sm text-[#E9E9ED]"
            />
          </div>
          <button
            type="submit"
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#9D8BFF] px-4 py-2 text-xs font-semibold text-[#08090D]"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Save Brand Info</span>
          </button>
        </form>

        {/* Admin Profile, Session & Honest Integration/Backup Status */}
        <div className="space-y-6 xl:col-span-6">
          <section className="rounded-xl border border-white/10 bg-[#11131B] p-6">
            <h2 className="font-heading text-base font-semibold text-[#E9E9ED]">
              Admin Profile &amp; Session
            </h2>
            <dl className="mt-4 space-y-2.5 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-[#777B89]">Operator</dt>
                <dd className="text-[#E9E9ED]">{adminUser?.displayName}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#777B89]">Session Email</dt>
                <dd className="font-mono-tech text-xs text-[#E9E9ED]">{adminUser?.email}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#777B89]">Authentication Mode</dt>
                <dd className="text-xs font-medium text-[#E8B65D]">
                  Demo Access Mode (Preview Only)
                </dd>
              </div>
            </dl>
            <p className="mt-4 text-xs leading-relaxed text-[#777B89]">
              Security note: Production operation requires server-verified authentication, HTTP-only
              session tokens, role-based access control, and protected backend API endpoints.
              Passwords are never stored in browser storage.
            </p>
          </section>

          <section className="rounded-xl border border-white/10 bg-[#11131B] p-6">
            <h2 className="font-heading text-base font-semibold text-[#E9E9ED]">
              Integration &amp; Backup Status
            </h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-[#777B89]">Database / Persistence</dt>
                <dd className="text-xs text-[#78A9F8]">Local Browser Repository (Preview)</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#777B89]">External Email Service</dt>
                <dd className="text-xs text-[#777B89]">Not Configured</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#777B89]">Cloud Storage / Hub</dt>
                <dd className="text-xs text-[#777B89]">Not Configured</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#777B89]">Automated Backups</dt>
                <dd className="text-xs text-[#777B89]">No backup system configured</dd>
              </div>
            </dl>

            <div className="mt-6 border-t border-white/10 pt-5">
              <button
                type="button"
                onClick={() => setResetConfirmOpen(true)}
                className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#E8B65D]/40 bg-[#E8B65D]/10 px-4 py-2 text-xs font-semibold text-[#E8B65D] hover:bg-[#E8B65D]/20"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset Demo Data to Seed</span>
              </button>
            </div>
          </section>
        </div>

        {/* Full Audit / Activity Log */}
        <section className="rounded-xl border border-white/10 bg-[#11131B] p-6 xl:col-span-12">
          <h2 className="font-heading text-base font-semibold text-[#E9E9ED]">
            Activity &amp; Audit Log ({db.activityLogs.length})
          </h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-[#777B89]">
                  <th className="py-2.5 pr-4 font-medium">Timestamp</th>
                  <th className="py-2.5 pr-4 font-medium">Actor</th>
                  <th className="py-2.5 pr-4 font-medium">Action</th>
                  <th className="py-2.5 font-medium">Entity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8">
                {db.activityLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="py-2.5 pr-4 font-mono-tech tabular-nums text-[#777B89]">
                      {log.timestamp.slice(0, 19).replace('T', ' ')}
                    </td>
                    <td className="py-2.5 pr-4 text-[#E9E9ED]/85">{log.actor}</td>
                    <td className="py-2.5 pr-4 text-[#E9E9ED]">{log.action}</td>
                    <td className="py-2.5 text-[#9D8BFF]">{log.entityTitle}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <ConfirmDialog
        open={resetConfirmOpen}
        title="Reset demonstration workspace?"
        description="This restores all demo projects, assets, categories, publications, and homepage settings back to their initial seeded values."
        confirmLabel="Reset Demo Data"
        tone="danger"
        onConfirm={() => {
          resetDemoData();
          setResetConfirmOpen(false);
        }}
        onCancel={() => setResetConfirmOpen(false)}
      />
    </AdminShell>
  );
}
