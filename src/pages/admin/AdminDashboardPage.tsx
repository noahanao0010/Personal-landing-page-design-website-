import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Cloud, Loader2 } from 'lucide-react';
import { AdminShell } from '../../components/layout/AdminShell';
import { useStudio } from '../../context/StudioContext';
import { updateEnquiryStatusInFirestore } from '../../services/firestoreStudioService';

export function AdminDashboardPage() {
  const { db, cloudSynced, pushToast, syncDefaultCatalog } = useStudio();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);

  const totalProjects = db.projects.length;
  const publishedProjects = db.projects.filter((p) => p.status === 'published').length;
  const draftProjects = db.projects.filter((p) => p.status === 'draft').length;
  const assetCount = db.assets.length;
  const articleCount = db.articles.length;
  const newEnquiries = db.enquiries.filter((e) => e.status === 'new').length;

  const metrics = [
    { label: 'Total Projects', value: totalProjects, note: 'Cloud Firestore catalog' },
    { label: 'Published Projects', value: publishedProjects, note: 'Live on Public Exhibition' },
    { label: 'Draft Projects', value: draftProjects, note: 'Private staging' },
    { label: 'Asset Catalog', value: assetCount, note: 'Curated creative resources' },
    { label: 'Publications', value: articleCount, note: `${db.books.length} digital books` },
    { label: 'Client Enquiries', value: db.enquiries.length, note: `${newEnquiries} awaiting review` },
  ];

  const handleMarkReviewed = async (id: string) => {
    setBusyId(id);
    try {
      await updateEnquiryStatusInFirestore(id, 'reviewed');
      pushToast({ tone: 'success', title: 'Enquiry marked reviewed' });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Failed to update enquiry',
        description: err instanceof Error ? err.message : 'Please retry.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleInitializeCloud = async () => {
    setSyncing(true);
    await syncDefaultCatalog(false);
    setSyncing(false);
  };

  return (
    <AdminShell title="Control Room Overview">
      {!cloudSynced && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#9D8BFF]/35 bg-[#9D8BFF]/10 p-5">
          <div className="flex items-start gap-3">
            <Cloud className="mt-0.5 h-5 w-5 shrink-0 text-[#9D8BFF]" aria-hidden="true" />
            <div>
              <h2 className="font-heading text-sm font-semibold text-[#E9E9ED]">
                Initialize Cloud Firestore Studio Catalog
              </h2>
              <p className="mt-1 text-xs text-[#777B89]">
                Your Firestore database is ready. Sync the default Ryt_Nao® works, departments,
                assets, and publications so edits persist across all visitors.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={syncing}
            onClick={handleInitializeCloud}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#9D8BFF] px-4 py-2 text-xs font-semibold text-[#08090D] hover:bg-[#b1a2ff] disabled:opacity-60"
          >
            {syncing && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
            <span>Sync Default Catalog</span>
          </button>
        </div>
      )}

      <section aria-label="Workspace metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {metrics.map((metric) => (
          <div
            key={metric.label}
            className="rounded-xl border border-white/10 bg-[#11131B] p-5"
          >
            <p className="text-xs text-[#777B89]">{metric.label}</p>
            <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#E9E9ED]">
              {metric.value}
            </p>
            <p className="mt-1 text-xs text-[#777B89]">{metric.note}</p>
          </div>
        ))}
      </section>

      <div className="mt-8 grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Recent Activity */}
        <section className="rounded-xl border border-white/10 bg-[#11131B] p-6 xl:col-span-7">
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <h2 className="font-heading text-base font-semibold text-[#E9E9ED]">
              Recent Activity Log
            </h2>
            <Link to="/admin/settings" className="text-xs text-[#9D8BFF] hover:underline">
              View full log
            </Link>
          </div>

          {db.activityLogs.length === 0 ? (
            <p className="mt-4 text-sm text-[#777B89]">No activity events logged yet.</p>
          ) : (
            <ul className="mt-4 divide-y divide-white/8">
              {db.activityLogs.slice(0, 8).map((log) => (
                <li key={log.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                  <div>
                    <span className="font-medium text-[#E9E9ED]">{log.action}</span>
                    <span className="mx-2 text-[#777B89]">·</span>
                    <span className="text-[#9D8BFF]">{log.entityTitle}</span>
                  </div>
                  <span className="font-mono-tech text-xs tabular-nums text-[#777B89]">
                    {log.timestamp.slice(0, 16).replace('T', ' ')}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Live Contact Enquiries */}
        <section className="rounded-xl border border-white/10 bg-[#11131B] p-6 xl:col-span-5">
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <h2 className="font-heading text-base font-semibold text-[#E9E9ED]">
              Recent Enquiries ({db.enquiries.length})
            </h2>
            <Link to="/admin/enquiries" className="text-xs text-[#9D8BFF] hover:underline">
              Open Inbox
            </Link>
          </div>

          {db.enquiries.length === 0 ? (
            <p className="mt-4 text-sm text-[#777B89]">No client enquiries received yet.</p>
          ) : (
            <ul className="mt-4 space-y-4">
              {db.enquiries.slice(0, 5).map((enq) => (
                <li
                  key={enq.id}
                  className="rounded-xl border border-white/8 bg-[#08090D] p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-[#E9E9ED]">{enq.name}</p>
                      <p className="text-xs text-[#777B89]">
                        {enq.projectType} · {enq.email}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-medium capitalize ${
                        enq.status === 'new'
                          ? 'text-[#9D8BFF]'
                          : enq.status === 'reviewed'
                            ? 'text-[#5FC99A]'
                            : 'text-[#777B89]'
                      }`}
                    >
                      {enq.status}
                    </span>
                  </div>
                  <p className="mt-2.5 line-clamp-3 text-xs leading-relaxed text-[#777B89]">
                    {enq.message}
                  </p>
                  {enq.status === 'new' && (
                    <button
                      type="button"
                      disabled={busyId === enq.id}
                      onClick={() => handleMarkReviewed(enq.id)}
                      className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-white/12 bg-[#1B1E29] px-3 py-1.5 text-xs font-medium text-[#E9E9ED] hover:bg-white/10 disabled:opacity-60"
                    >
                      {busyId === enq.id && <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />}
                      <span>Mark Reviewed</span>
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </AdminShell>
  );
}
