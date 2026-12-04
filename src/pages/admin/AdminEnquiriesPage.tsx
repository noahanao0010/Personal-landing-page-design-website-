import React, { useMemo, useState } from 'react';
import {
  Archive,
  CheckCircle2,
  Loader2,
  Mail,
  Phone,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { AdminShell } from '../../components/layout/AdminShell';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { useStudio } from '../../context/StudioContext';
import {
  deleteEnquiryInFirestore,
  updateEnquiryStatusInFirestore,
} from '../../services/firestoreStudioService';
import { ContactEnquiry } from '../../types/studio';

type EnquiryFilter = 'all' | 'new' | 'reviewed' | 'archived';

export function AdminEnquiriesPage() {
  const { db, pushToast } = useStudio();
  const [filter, setFilter] = useState<EnquiryFilter>('all');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ContactEnquiry | null>(null);

  const counts = useMemo(
    () => ({
      all: db.enquiries.length,
      new: db.enquiries.filter((e) => e.status === 'new').length,
      reviewed: db.enquiries.filter((e) => e.status === 'reviewed').length,
      archived: db.enquiries.filter((e) => e.status === 'archived').length,
    }),
    [db.enquiries],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.enquiries.filter((enq) => {
      if (filter !== 'all' && enq.status !== filter) return false;
      if (!q) return true;
      return (
        enq.name.toLowerCase().includes(q) ||
        enq.email.toLowerCase().includes(q) ||
        (enq.company ?? '').toLowerCase().includes(q) ||
        enq.projectType.toLowerCase().includes(q) ||
        enq.message.toLowerCase().includes(q) ||
        enq.id.toLowerCase().includes(q)
      );
    });
  }, [db.enquiries, filter, search]);

  const handleStatusChange = async (enq: ContactEnquiry, status: ContactEnquiry['status']) => {
    setBusyId(enq.id);
    try {
      await updateEnquiryStatusInFirestore(enq.id, status);
      pushToast({
        tone: 'success',
        title: `Enquiry marked ${status}`,
        description: `${enq.name} (${enq.id})`,
      });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Status update failed',
        description: err instanceof Error ? err.message : 'Unable to update enquiry.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    try {
      await deleteEnquiryInFirestore(deleteTarget.id);
      pushToast({
        tone: 'info',
        title: 'Enquiry deleted',
        description: `Removed brief from ${deleteTarget.name}.`,
      });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Delete failed',
        description: err instanceof Error ? err.message : 'Unable to delete enquiry.',
      });
    } finally {
      setBusyId(null);
      setDeleteTarget(null);
    }
  };

  return (
    <AdminShell title="Enquiries Inbox">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-[#777B89]">
          Live client commissions and collaboration briefs stored in Cloud Firestore.
        </p>
        <div className="font-mono-tech text-xs text-[#9D8BFF]">
          {counts.new} unread · {counts.all} total
        </div>
      </div>

      {/* Filters & Search */}
      <div className="mt-6 flex flex-col gap-3 rounded-xl border border-white/10 bg-[#11131B] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Enquiry status filter">
          {(
            [
              ['all', `All (${counts.all})`],
              ['new', `New (${counts.new})`],
              ['reviewed', `Reviewed (${counts.reviewed})`],
              ['archived', `Archived (${counts.archived})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={filter === key}
              onClick={() => setFilter(key)}
              className={`min-h-10 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                filter === key
                  ? 'bg-[#E9E9ED] text-[#08090D]'
                  : 'border border-white/10 bg-[#08090D] text-[#777B89] hover:text-[#E9E9ED]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#777B89]"
            aria-hidden="true"
          />
          <label htmlFor="enq-search" className="sr-only">
            Search enquiries
          </label>
          <input
            id="enq-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search briefs, email, reference..."
            className="min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] py-2 pl-9 pr-3 text-sm text-[#E9E9ED] placeholder:text-[#777B89] focus:border-[#9D8BFF] focus:outline-none"
          />
        </div>
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <div className="mt-6 rounded-xl border border-white/10 bg-[#11131B] p-10 text-center">
          <p className="text-sm text-[#E9E9ED]">No enquiries match the active filter.</p>
          <p className="mt-1 text-xs text-[#777B89]">
            New client submissions from the Contact page appear here in real time.
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {filtered.map((enq) => {
            const isBusy = busyId === enq.id;
            return (
              <article
                key={enq.id}
                className="rounded-xl border border-white/10 bg-[#11131B] p-6 transition-colors hover:border-white/20"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="font-heading text-base font-semibold text-[#E9E9ED]">
                        {enq.name}
                      </h2>
                      {enq.company && (
                        <span className="font-mono-tech text-xs text-[#777B89]">
                          · {enq.company}
                        </span>
                      )}
                      <span
                        className={`rounded-md px-2 py-0.5 font-mono-tech text-[11px] font-medium uppercase ${
                          enq.status === 'new'
                            ? 'bg-[#9D8BFF]/20 text-[#9D8BFF]'
                            : enq.status === 'reviewed'
                              ? 'bg-[#5FC99A]/15 text-[#5FC99A]'
                              : 'bg-white/10 text-[#777B89]'
                        }`}
                      >
                        {enq.status}
                      </span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#777B89]">
                      <a
                        href={`mailto:${enq.email}`}
                        className="inline-flex items-center gap-1.5 text-[#E9E9ED]/85 hover:text-[#9D8BFF]"
                      >
                        <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{enq.email}</span>
                      </a>
                      {enq.phone && (
                        <>
                          <a
                            href={`tel:${enq.phone.replace(/\s+/g, '')}`}
                            className="inline-flex items-center gap-1.5 text-[#E9E9ED]/85 hover:text-[#9D8BFF]"
                          >
                            <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{enq.phone}</span>
                          </a>
                          {(() => {
                            const waHref = convertContactToWhatsAppUrl(enq.phone, {
                              message: `Hello ${enq.name}, following up on your Ryt_Nao® project brief (${enq.id}).`,
                            });
                            return waHref ? (
                              <a
                                href={waHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 rounded border border-[#5FC99A]/35 bg-[#5FC99A]/10 px-2 py-0.5 font-mono-tech text-[11px] text-[#5FC99A] hover:bg-[#5FC99A]/20"
                              >
                                <MessageCircle className="h-3 w-3" aria-hidden="true" />
                                <span>WhatsApp</span>
                              </a>
                            ) : null;
                          })()}
                        </>
                      )}
                      <span>Discipline: {enq.projectType}</span>
                      {enq.budgetRange && <span>Scope: {enq.budgetRange}</span>}
                    </div>
                  </div>

                  <div className="text-right font-mono-tech text-xs text-[#777B89]">
                    <p>{enq.id}</p>
                    <p className="mt-0.5 tabular-nums">
                      {enq.createdAt.slice(0, 16).replace('T', ' ')}
                    </p>
                  </div>
                </div>

                <p className="mt-4 whitespace-pre-line rounded-lg border border-white/8 bg-[#08090D] p-4 text-sm leading-relaxed text-[#E9E9ED]/90">
                  {enq.message}
                </p>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-2">
                    {enq.status !== 'reviewed' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleStatusChange(enq, 'reviewed')}
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-[#9D8BFF] px-3.5 py-1.5 text-xs font-semibold text-[#08090D] hover:bg-[#b1a2ff] disabled:opacity-60"
                      >
                        {isBusy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>Mark Reviewed</span>
                      </button>
                    )}

                    {enq.status !== 'new' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleStatusChange(enq, 'new')}
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-white/12 bg-[#1B1E29] px-3.5 py-1.5 text-xs font-medium text-[#E9E9ED] hover:bg-white/10 disabled:opacity-60"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Reopen</span>
                      </button>
                    )}

                    {enq.status !== 'archived' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleStatusChange(enq, 'archived')}
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-white/12 px-3.5 py-1.5 text-xs font-medium text-[#777B89] hover:text-[#E9E9ED] disabled:opacity-60"
                      >
                        <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Archive</span>
                      </button>
                    )}

                    <a
                      href={`mailto:${enq.email}?subject=${encodeURIComponent(
                        `Re: Ryt_Nao® Brief — ${enq.projectType} [${enq.id}]`,
                      )}`}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-white/12 px-3.5 py-1.5 text-xs font-medium text-[#E9E9ED] hover:border-[#9D8BFF]"
                    >
                      <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Reply via Email</span>
                    </a>
                  </div>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => setDeleteTarget(enq)}
                    aria-label={`Delete enquiry from ${enq.name}`}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[#ED777F]/30 px-3 py-1.5 text-xs font-medium text-[#ED777F] hover:bg-[#ED777F]/10 disabled:opacity-60"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Delete</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete enquiry?"
        description={
          deleteTarget
            ? `Permanently delete the enquiry from "${deleteTarget.name}" (${deleteTarget.id})?`
            : ''
        }
        confirmLabel="Delete Enquiry"
        tone="danger"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminShell>
  );
}
