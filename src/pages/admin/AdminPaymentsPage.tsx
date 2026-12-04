import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  ExternalLink,
  Landmark,
  Lock,
  Search,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { AdminShell } from '../../components/layout/AdminShell';
import { useStudio } from '../../context/StudioContext';
import { updatePaymentStatusInFirestore } from '../../services/firestoreStudioService';
import { PaymentRecord, PaymentStatus } from '../../types/studio';
import { formatCurrencyAmount, getPaymentRailById } from '../../utils/paymentEngine';

interface GatewayCapabilitiesSummary {
  indiaGateway: string;
  globalGateway: string;
  upiDirectConfigured: boolean;
  cryptoConfigured: boolean;
  liveRailsCount: number;
}

const STATUS_BADGE: Record<PaymentStatus, string> = {
  awaiting_settlement: 'bg-[#9D8BFF]/15 text-[#9D8BFF] border-[#9D8BFF]/30',
  settled: 'bg-[#5FC99A]/15 text-[#5FC99A] border-[#5FC99A]/30',
  rejected: 'bg-[#ED777F]/15 text-[#ED777F] border-[#ED777F]/30',
  refunded: 'bg-[#F0B46E]/15 text-[#F0B46E] border-[#F0B46E]/30',
};

export function AdminPaymentsPage() {
  const { db, pushToast } = useStudio();
  const [statusFilter, setStatusFilter] = useState<'all' | PaymentStatus>('all');
  const [queryText, setQueryText] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [capabilities, setCapabilities] = useState<GatewayCapabilitiesSummary | null>(null);

  useEffect(() => {
    fetch('/api/payments/capabilities')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: GatewayCapabilitiesSummary | null) => {
        if (data) setCapabilities(data);
      })
      .catch(() => {
        // Non-blocking telemetry probe
      });
  }, []);

  const filteredPayments = useMemo(() => {
    return db.payments.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      const q = queryText.trim().toLowerCase();
      if (!q) return true;
      return (
        item.id.toLowerCase().includes(q) ||
        item.receiptId.toLowerCase().includes(q) ||
        item.payerName.toLowerCase().includes(q) ||
        item.payerEmail.toLowerCase().includes(q) ||
        item.maskedProofRef.toLowerCase().includes(q) ||
        item.purpose.toLowerCase().includes(q)
      );
    });
  }, [db.payments, queryText, statusFilter]);

  const totals = useMemo(() => {
    let settledInr = 0;
    let awaitingInr = 0;
    let awaitingCount = 0;
    for (const p of db.payments) {
      if (p.status === 'settled') settledInr += p.inrEquivalentMajor;
      if (p.status === 'awaiting_settlement') {
        awaitingInr += p.inrEquivalentMajor;
        awaitingCount += 1;
      }
    }
    return { settledInr, awaitingInr, awaitingCount };
  }, [db.payments]);

  const handleTransition = async (payment: PaymentRecord, nextStatus: PaymentStatus) => {
    if (updatingId) return;
    setUpdatingId(payment.id);
    try {
      await updatePaymentStatusInFirestore(payment.id, nextStatus);
      pushToast({
        tone: 'success',
        title: `Payment ${nextStatus.replace('_', ' ')}`,
        description: `${payment.receiptId} updated in Cloud Firestore.`,
      });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Status update failed',
        description: err instanceof Error ? err.message : 'Unable to update payment record.',
      });
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <AdminShell title="Payments & Treasury">
      {/* Infrastructure & Treasury KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-white/10 bg-[#11131B] p-5">
          <p className="font-mono-tech text-[11px] uppercase tracking-wider text-[#777B89]">
            Settled Volume (INR Eq.)
          </p>
          <p className="mt-2 font-display text-2xl font-bold text-[#5FC99A]">
            {formatCurrencyAmount(totals.settledInr, 'INR')}
          </p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#11131B] p-5">
          <p className="font-mono-tech text-[11px] uppercase tracking-wider text-[#777B89]">
            Awaiting Review ({totals.awaitingCount})
          </p>
          <p className="mt-2 font-display text-2xl font-bold text-[#9D8BFF]">
            {formatCurrencyAmount(totals.awaitingInr, 'INR')}
          </p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#11131B] p-5">
          <p className="font-mono-tech text-[11px] uppercase tracking-wider text-[#777B89]">
            India &amp; Global Gateways
          </p>
          <p className="mt-2 font-mono-tech text-xs text-[#E9E9ED]">
            IN: {capabilities?.indiaGateway || 'verified_sandbox'}
          </p>
          <p className="mt-1 font-mono-tech text-xs text-[#777B89]">
            GL: {capabilities?.globalGateway || 'verified_sandbox'}
          </p>
        </div>
        <div className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#11131B] p-5">
          <p className="font-mono-tech text-[11px] uppercase tracking-wider text-[#777B89]">
            Public Checkout Desk
          </p>
          <Link
            to="/pay"
            className="mt-3 inline-flex min-h-9 items-center justify-center gap-2 rounded-lg border border-white/12 bg-[#08090D] px-3 py-1.5 text-xs font-medium text-[#E9E9ED] hover:border-[#9D8BFF]"
          >
            <span>Open /pay Checkout</span>
            <ExternalLink className="h-3.5 w-3.5 text-[#9D8BFF]" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {(['all', 'awaiting_settlement', 'settled', 'rejected', 'refunded'] as const).map(
            (st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-lg border px-3 py-1.5 font-mono-tech text-xs capitalize transition-colors ${
                  statusFilter === st
                    ? 'border-[#9D8BFF] bg-[#1B1E29] text-[#E9E9ED]'
                    : 'border-white/10 bg-[#11131B] text-[#777B89] hover:text-[#E9E9ED]'
                }`}
              >
                {st.replace('_', ' ')}
              </button>
            ),
          )}
        </div>
        <div className="relative w-full sm:w-72">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#777B89]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Search receipt, UTR, payer..."
            aria-label="Search payment records"
            className="min-h-10 w-full rounded-lg border border-white/12 bg-[#11131B] pl-9 pr-3 text-xs text-[#E9E9ED] placeholder:text-[#777B89] focus:border-[#9D8BFF] focus:outline-none"
          />
        </div>
      </div>

      {/* Ledger List */}
      <div className="mt-6 space-y-3">
        {filteredPayments.length === 0 ? (
          <div className="rounded-xl border border-white/10 bg-[#11131B] p-10 text-center">
            <Landmark className="mx-auto h-8 w-8 text-[#777B89]" aria-hidden="true" />
            <p className="mt-3 text-sm font-medium text-[#E9E9ED]">
              No payment settlement records match this filter yet.
            </p>
            <p className="mt-1 text-xs text-[#777B89]">
              Verified UPI, Card, Wire, Crypto, NFT, and Voucher transactions submitted on /pay
              appear here in real time.
            </p>
          </div>
        ) : (
          filteredPayments.map((item) => {
            const rail = getPaymentRailById(item.railId);
            return (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-white/10 bg-[#11131B] p-5 lg:flex-row lg:items-center"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono-tech text-xs text-[#9D8BFF]">{item.receiptId}</span>
                    <span
                      className={`rounded-md border px-2 py-0.5 font-mono-tech text-[11px] capitalize ${STATUS_BADGE[item.status]}`}
                    >
                      {item.status.replace('_', ' ')}
                    </span>
                    <span className="font-mono-tech text-[11px] text-[#777B89]">
                      {rail?.shortLabel || item.railId} · {item.gatewayMode}
                    </span>
                  </div>

                  <p className="text-sm font-semibold text-[#E9E9ED]">
                    {item.payerName}{' '}
                    <span className="font-normal text-[#777B89]">({item.payerEmail})</span>
                  </p>
                  <p className="text-xs text-[#777B89]">
                    {item.purpose}
                    {item.projectRef ? ` · Ref: ${item.projectRef}` : ''}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 pt-1 font-mono-tech text-[11px] text-[#777B89]">
                    <span className="inline-flex items-center gap-1 text-[#E9E9ED]">
                      <ShieldCheck className="h-3.5 w-3.5 text-[#5FC99A]" aria-hidden="true" />
                      {item.maskedProofRef}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Lock className="h-3 w-3 text-[#9D8BFF]" aria-hidden="true" />
                      HMAC {item.receiptHmac.slice(0, 12)}…
                    </span>
                  </div>
                </div>

                <div className="flex flex-col items-start gap-3 lg:items-end">
                  <div className="text-left lg:text-right">
                    <p className="font-display text-xl font-bold text-[#E9E9ED]">
                      {formatCurrencyAmount(item.totalPayableMajor, item.currency)}
                    </p>
                    {item.currency !== 'INR' && (
                      <p className="font-mono-tech text-[11px] text-[#777B89]">
                        ≈ {formatCurrencyAmount(item.inrEquivalentMajor, 'INR')}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {item.status !== 'settled' && (
                      <button
                        type="button"
                        disabled={updatingId === item.id}
                        onClick={() => handleTransition(item, 'settled')}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#5FC99A] px-3 py-1.5 text-xs font-semibold text-[#08090D] hover:bg-[#72d9ab] disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Confirm Settled</span>
                      </button>
                    )}
                    {item.status === 'awaiting_settlement' && (
                      <button
                        type="button"
                        disabled={updatingId === item.id}
                        onClick={() => handleTransition(item, 'rejected')}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#ED777F]/40 bg-[#ED777F]/10 px-3 py-1.5 text-xs font-medium text-[#ED777F] hover:bg-[#ED777F]/20 disabled:opacity-50"
                      >
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Reject</span>
                      </button>
                    )}
                    {item.status === 'settled' && (
                      <button
                        type="button"
                        disabled={updatingId === item.id}
                        onClick={() => handleTransition(item, 'refunded')}
                        className="inline-flex min-h-9 items-center rounded-lg border border-white/12 bg-[#08090D] px-3 py-1.5 text-xs text-[#E9E9ED] hover:border-white/30 disabled:opacity-50"
                      >
                        Mark Refunded
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </AdminShell>
  );
}
