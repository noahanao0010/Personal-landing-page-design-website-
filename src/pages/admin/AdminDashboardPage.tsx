import React from 'react';
import { Link } from 'react-router-dom';
import { AdminShell } from '../../components/layout/AdminShell';
import { useStudio } from '../../context/StudioContext';
import { studioRepo } from '../../services/studioRepository';

export function AdminDashboardPage() {
  const { db, pushToast } = useStudio();

  const totalProjects = db.projects.length;
  const publishedProjects = db.projects.filter((p) => p.status === 'published').length;
  const draftProjects = db.projects.filter((p) => p.status === 'draft').length;
  const assetCount = db.assets.length;
  const articleCount = db.articles.length;
  const enquiryCount = db.enquiries.length;

  const metrics = [
    { label: 'Total Projects', value: totalProjects, note: 'Demo workspace' },
    { label: 'Published Projects', value: publishedProjects, note: 'Visible on Exhibition' },
    { label: 'Draft Projects', value: draftProjects, note: 'Internal staging' },
    { label: 'Asset Count', value: assetCount, note: 'Sample library' },
    { label: 'Journal Articles', value: articleCount, note: `${db.books.length} books` },
    { label: 'Contact Enquiries', value: enquiryCount, note: 'Local demo inbox' },
  ];

  const handleMarkReviewed = (id: string) => {
    studioRepo.updateEnquiryStatus(id, 'reviewed');
    pushToast({ tone: 'success', title: 'Enquiry marked reviewed' });
  };

  return (
    <AdminShell title="Control Room Overview">
      {/* Metrics Derived Strictly From Actual Demo Data */}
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
        </section>

        {/* Demo Contact Enquiries */}
        <section className="rounded-xl border border-white/10 bg-[#11131B] p-6 xl:col-span-5">
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <h2 className="font-heading text-base font-semibold text-[#E9E9ED]">
              Local Demo Enquiries
            </h2>
            <span className="text-xs text-[#777B89] tabular-nums">{db.enquiries.length}</span>
          </div>

          {db.enquiries.length === 0 ? (
            <p className="mt-4 text-sm text-[#777B89]">No demonstration enquiries recorded yet.</p>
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
                      className={`text-xs font-medium ${
                        enq.status === 'new' ? 'text-[#9D8BFF]' : 'text-[#5FC99A]'
                      }`}
                    >
                      {enq.status === 'new' ? 'New' : 'Reviewed'}
                    </span>
                  </div>
                  <p className="mt-2.5 text-xs leading-relaxed text-[#777B89]">{enq.message}</p>
                  {enq.status === 'new' && (
                    <button
                      type="button"
                      onClick={() => handleMarkReviewed(enq.id)}
                      className="mt-3 rounded-md border border-white/12 bg-[#1B1E29] px-3 py-1.5 text-xs font-medium text-[#E9E9ED] hover:bg-white/10"
                    >
                      Mark Reviewed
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
