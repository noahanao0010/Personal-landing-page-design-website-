import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Landmark,
  Loader2,
  Lock,
  MapPin,
  MessageCircle,
  ShieldCheck,
} from 'lucide-react';
import { useStudio } from '../../context/StudioContext';
import { contactEnquirySchema } from '../../lib/validation';
import { submitEnquiryToFirestore } from '../../services/firestoreStudioService';
import { EncryptedContactActions } from '../../components/ui/EncryptedContactActions';
import {
  formatEncryptedFingerprint,
  launchEncryptedChannel,
  resolveStudioWhatsAppTarget,
  sealContactChannel,
  unsealContactChannel,
} from '../../utils/encryptedContact';

const PROJECT_TYPES = [
  'Web Experiences',
  'Applications',
  'Games',
  'Digital Art',
  '3D Models',
  'AR & Filters',
  'Digital Books',
  'AI Creations',
];

const BUDGET_RANGES = [
  'Prefer not to say',
  'Under $2,500 · Focused Study',
  '$2,500 – $10,000 · Interactive Build',
  '$10,000 – $25,000 · Full Production',
  '$25,000+ · Custom Platform / Spatial',
];

export function ContactPage() {
  const { db, pushToast } = useStudio();
  const [searchParams] = useSearchParams();
  const relayToken = searchParams.get('relay')?.trim() || '';

  const relayStatus = useMemo(() => {
    if (!relayToken) return null;
    const unsealed = unsealContactChannel(relayToken);
    if (!unsealed) {
      return { valid: false as const };
    }
    return {
      valid: true as const,
      kind: unsealed.kind,
      fingerprint: formatEncryptedFingerprint(relayToken),
    };
  }, [relayToken]);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [projectType, setProjectType] = useState('Web Experiences');
  const [budgetRange, setBudgetRange] = useState('Prefer not to say');
  const [message, setMessage] = useState('');
  const [consent, setConsent] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitState, setSubmitState] = useState<'idle' | 'success' | 'error'>('idle');
  const [submitErrorMsg, setSubmitErrorMsg] = useState('');
  const [submittedRefId, setSubmittedRefId] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    setSubmitErrorMsg('');
    const parsed = contactEnquirySchema.safeParse({
      name,
      email,
      phone,
      company,
      projectType,
      budgetRange: budgetRange === 'Prefer not to say' ? '' : budgetRange,
      message,
      consent,
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || 'form');
        if (!nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      setSubmitState('error');
      setSubmitErrorMsg('Please review the highlighted fields below.');
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const created = await submitEnquiryToFirestore(parsed.data);
      setSubmittedRefId(created.id);
      setSubmitState('success');
      setName('');
      setEmail('');
      setPhone('');
      setCompany('');
      setMessage('');
      setConsent(false);
      pushToast({
        tone: 'success',
        title: 'Project Brief Sent',
        description: `Reference ${created.id} logged securely for studio review.`,
      });
    } catch (err) {
      setSubmitState('error');
      setSubmitErrorMsg(
        err instanceof Error ? err.message : 'Unable to send your enquiry right now.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleLaunchRelayLink = () => {
    if (!relayToken || !relayStatus?.valid) return;
    const isEmail = relayStatus.kind === 'email';
    const launched = launchEncryptedChannel(relayToken, {
      subject: isEmail ? 'Ryt_Nao® Private Encrypted Connect' : undefined,
      message: !isEmail
        ? 'Hello Ryt_Nao® Studio, I opened your verified WhatsApp channel link.'
        : undefined,
    });
    if (launched) {
      pushToast({
        tone: 'info',
        title: isEmail ? 'Encrypted Email Relay Launched' : 'WhatsApp Channel Opened',
        description: 'Connected cleanly without displaying credentials on the page.',
      });
    }
  };

  return (
    <div className="bg-[#08090D] pb-24 pt-12 sm:pt-16">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        {relayStatus && (
          <div
            data-testid={relayStatus.valid ? 'verified-relay-banner' : 'invalid-relay-banner'}
            className={`mb-8 flex flex-col justify-between gap-4 rounded-2xl border p-5 sm:flex-row sm:items-center ${
              relayStatus.valid
                ? 'border-[#9D8BFF]/40 bg-[#11131B]'
                : 'border-[#ED777F]/40 bg-[#ED777F]/10'
            }`}
          >
            {relayStatus.valid ? (
              <>
                <div className="flex items-start gap-3">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#5FC99A]" aria-hidden="true" />
                  <div>
                    <p className="font-mono-tech text-[11px] uppercase tracking-widest text-[#9D8BFF]">
                      Verified Encrypted Connect Link
                    </p>
                    <p className="mt-1 text-sm text-[#E9E9ED]">
                      {relayStatus.kind === 'email'
                        ? 'Encrypted Email Relay ready for direct launch.'
                        : 'Direct WhatsApp Group / Channel link ready for immediate open.'}{' '}
                      <span className="font-mono-tech text-xs text-[#777B89]">
                        ({relayStatus.fingerprint})
                      </span>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="relay-banner-launch"
                  onClick={handleLaunchRelayLink}
                  className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold tracking-wider text-[#08090D] transition-colors ${
                    relayStatus.kind === 'email'
                      ? 'bg-[#9D8BFF] hover:bg-[#b1a2ff]'
                      : 'bg-[#5FC99A] hover:bg-[#7ad8ad]'
                  }`}
                >
                  {relayStatus.kind === 'email' ? (
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>
                    {relayStatus.kind === 'email'
                      ? 'OPEN ENCRYPTED EMAIL'
                      : 'OPEN WHATSAPP CHANNEL'}
                  </span>
                </button>
              </>
            ) : (
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#ED777F]" aria-hidden="true" />
                <div>
                  <p className="font-mono-tech text-[11px] uppercase tracking-widest text-[#ED777F]">
                    Invalid or Tampered Encrypted Link
                  </p>
                  <p className="mt-1 text-xs text-[#E9E9ED]/85">
                    This encrypted reach-out token failed verification. Use the verified studio
                    channels or project brief form below instead.
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="font-mono-tech text-xs uppercase tracking-[0.14em] text-[#9D8BFF]">
              Commissions &amp; Collaboration
            </p>
            <h1 className="mt-4 font-display text-[38px] font-bold leading-[1.02] tracking-[-0.03em] text-[#E9E9ED] sm:text-[60px]">
              Let&apos;s build something original.
            </h1>
            <p className="mt-5 text-[15px] leading-relaxed text-[#777B89]">
              Share a project brief, technical architecture need, or creative partnership across web
              platforms, software applications, 3D scenes, interactive worlds, or digital media.
            </p>

            {/* Encrypted Studio Channels */}
            <EncryptedContactActions variant="desk" />

            <div className="mt-4 flex items-start gap-3 rounded-2xl border border-white/10 bg-[#11131B] p-5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#777B89]" aria-hidden="true" />
              <div>
                <p className="text-[11px] text-[#777B89]">Availability &amp; Reach</p>
                <p className="mt-0.5 text-xs text-[#E9E9ED]">
                  {db.siteSettings.contactAvailability}
                </p>
                {db.siteSettings.studioLocation && (
                  <p className="mt-0.5 text-xs text-[#777B89]">
                    {db.siteSettings.studioLocation}
                  </p>
                )}
              </div>
            </div>

            <Link
              to="/pay"
              data-testid="contact-open-pay-desk"
              className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-[#9D8BFF]/30 bg-[#11131B] p-5 transition-colors hover:border-[#9D8BFF]"
            >
              <div className="flex items-start gap-3">
                <Landmark className="mt-0.5 h-4 w-4 shrink-0 text-[#9D8BFF]" aria-hidden="true" />
                <div>
                  <p className="font-mono-tech text-[11px] uppercase tracking-wider text-[#9D8BFF]">
                    India &amp; Global Payment Desk
                  </p>
                  <p className="mt-0.5 text-xs text-[#E9E9ED]">
                    UPI, RuPay, Cards, SWIFT, Crypto, NFT &amp; Digital Codes accepted
                  </p>
                </div>
              </div>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-[#9D8BFF]" aria-hidden="true" />
            </Link>
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-white/10 bg-[#11131B] p-6 sm:p-8">
              {submitState === 'success' ? (
                <div className="py-10 text-center" role="status">
                  <CheckCircle2
                    className="mx-auto h-12 w-12 text-[#5FC99A]"
                    aria-hidden="true"
                  />
                  <h2 className="mt-4 font-heading text-2xl font-semibold text-[#E9E9ED]">
                    Project brief received
                  </h2>
                  <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#777B89]">
                    Your enquiry has been securely recorded in the Ryt_Nao® studio inbox. We review
                    all new commissions directly and respond within 1–2 business days.
                  </p>
                  {submittedRefId && (
                    <p className="mt-4 inline-block rounded-lg border border-white/10 bg-[#08090D] px-3.5 py-1.5 font-mono-tech text-xs text-[#9D8BFF]">
                      Reference ID: {submittedRefId}
                    </p>
                  )}
                  <div className="mt-7 flex flex-wrap justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => setSubmitState('idle')}
                      className="min-h-11 rounded-[10px] bg-[#9D8BFF] px-5 py-2.5 text-xs font-semibold tracking-wider text-[#08090D] hover:bg-[#b1a2ff]"
                    >
                      Send Another Brief
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        launchEncryptedChannel(
                          sealContactChannel(
                            resolveStudioWhatsAppTarget(
                              db.siteSettings.studioPhone,
                              db.siteSettings.whatsappChannelUrl,
                            ),
                            'whatsapp',
                          ),
                          {
                            message: `Hello Ryt_Nao® Studio, following up on brief reference ${submittedRefId}.`,
                          },
                        )
                      }
                      className="inline-flex min-h-11 items-center gap-2 rounded-[10px] border border-[#5FC99A]/40 bg-[#08090D] px-5 py-2.5 text-xs font-semibold tracking-wider text-[#5FC99A] hover:border-[#5FC99A]"
                    >
                      <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Open WhatsApp Channel</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        launchEncryptedChannel(
                          sealContactChannel(db.siteSettings.studioEmail, 'email'),
                          { subject: `Follow-up (${submittedRefId})` },
                        )
                      }
                      className="inline-flex min-h-11 items-center gap-2 rounded-[10px] border border-white/15 bg-[#08090D] px-5 py-2.5 text-xs font-semibold tracking-wider text-[#E9E9ED] hover:border-white/30"
                    >
                      <Lock className="h-3.5 w-3.5 text-[#9D8BFF]" aria-hidden="true" />
                      <span>Connect via Encrypted Email</span>
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-6">
                  {submitState === 'error' && submitErrorMsg && (
                    <div
                      role="alert"
                      className="rounded-xl border border-[#ED777F]/40 bg-[#ED777F]/10 px-4 py-3 text-sm text-[#ED777F]"
                    >
                      {submitErrorMsg}
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="contact-name" className="block text-xs font-medium text-[#E9E9ED]">
                        Name <span className="text-[#ED777F]">*</span>
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        required
                        maxLength={100}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        aria-invalid={Boolean(fieldErrors.name)}
                        aria-describedby={fieldErrors.name ? 'contact-name-error' : undefined}
                        placeholder="Your full name"
                        className="mt-2 min-h-11 w-full rounded-[10px] border border-white/12 bg-[#08090D] px-3.5 py-2.5 text-sm text-[#E9E9ED] placeholder:text-[#777B89] focus:border-[#9D8BFF] focus:outline-none"
                      />
                      {fieldErrors.name && (
                        <p id="contact-name-error" className="mt-1.5 text-xs text-[#ED777F]">
                          {fieldErrors.name}
                        </p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="contact-email" className="block text-xs font-medium text-[#E9E9ED]">
                        Email <span className="text-[#ED777F]">*</span>
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        required
                        maxLength={160}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        aria-invalid={Boolean(fieldErrors.email)}
                        aria-describedby={fieldErrors.email ? 'contact-email-error' : undefined}
                        placeholder="you@company.com"
                        className="mt-2 min-h-11 w-full rounded-[10px] border border-white/12 bg-[#08090D] px-3.5 py-2.5 text-sm text-[#E9E9ED] placeholder:text-[#777B89] focus:border-[#9D8BFF] focus:outline-none"
                      />
                      {fieldErrors.email && (
                        <p id="contact-email-error" className="mt-1.5 text-xs text-[#ED777F]">
                          {fieldErrors.email}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="contact-phone" className="block text-xs font-medium text-[#E9E9ED]">
                        Phone / WhatsApp (Optional)
                      </label>
                      <input
                        id="contact-phone"
                        type="tel"
                        maxLength={40}
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 ..."
                        className="mt-2 min-h-11 w-full rounded-[10px] border border-white/12 bg-[#08090D] px-3.5 py-2.5 text-sm text-[#E9E9ED] placeholder:text-[#777B89] focus:border-[#9D8BFF] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label htmlFor="contact-company" className="block text-xs font-medium text-[#E9E9ED]">
                        Studio / Organization (Optional)
                      </label>
                      <input
                        id="contact-company"
                        type="text"
                        maxLength={120}
                        value={company}
                        onChange={(e) => setCompany(e.target.value)}
                        placeholder="Organization or independent"
                        className="mt-2 min-h-11 w-full rounded-[10px] border border-white/12 bg-[#08090D] px-3.5 py-2.5 text-sm text-[#E9E9ED] placeholder:text-[#777B89] focus:border-[#9D8BFF] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="contact-project-type"
                        className="block text-xs font-medium text-[#E9E9ED]"
                      >
                        Project Discipline <span className="text-[#ED777F]">*</span>
                      </label>
                      <select
                        id="contact-project-type"
                        value={projectType}
                        onChange={(e) => setProjectType(e.target.value)}
                        className="mt-2 min-h-11 w-full rounded-[10px] border border-white/12 bg-[#08090D] px-3.5 py-2.5 text-sm text-[#E9E9ED] focus:border-[#9D8BFF] focus:outline-none"
                      >
                        {PROJECT_TYPES.map((type) => (
                          <option key={type} value={type}>
                            {type}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="contact-budget"
                        className="block text-xs font-medium text-[#E9E9ED]"
                      >
                        Estimated Scope / Budget (Optional)
                      </label>
                      <select
                        id="contact-budget"
                        value={budgetRange}
                        onChange={(e) => setBudgetRange(e.target.value)}
                        className="mt-2 min-h-11 w-full rounded-[10px] border border-white/12 bg-[#08090D] px-3.5 py-2.5 text-sm text-[#E9E9ED] focus:border-[#9D8BFF] focus:outline-none"
                      >
                        {BUDGET_RANGES.map((range) => (
                          <option key={range} value={range}>
                            {range}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="contact-message" className="block text-xs font-medium text-[#E9E9ED]">
                      Project Brief &amp; Objectives <span className="text-[#ED777F]">*</span>
                    </label>
                    <textarea
                      id="contact-message"
                      rows={5}
                      required
                      maxLength={2000}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      aria-invalid={Boolean(fieldErrors.message)}
                      aria-describedby={fieldErrors.message ? 'contact-message-error' : undefined}
                      placeholder="Outline your project scope, target launch window, technical requirements, or creative direction..."
                      className="mt-2 w-full rounded-[10px] border border-white/12 bg-[#08090D] px-3.5 py-2.5 text-sm text-[#E9E9ED] placeholder:text-[#777B89] focus:border-[#9D8BFF] focus:outline-none"
                    />
                    {fieldErrors.message && (
                      <p id="contact-message-error" className="mt-1.5 text-xs text-[#ED777F]">
                        {fieldErrors.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="flex cursor-pointer items-start gap-3">
                      <input
                        type="checkbox"
                        checked={consent}
                        onChange={(e) => setConsent(e.target.checked)}
                        className="mt-1 h-4 w-4 rounded border-white/20 bg-[#08090D] accent-[#9D8BFF]"
                      />
                      <span className="text-xs leading-relaxed text-[#777B89]">
                        I agree to submit this project brief to Ryt_Nao® Studio for commission review
                        and direct follow-up.
                      </span>
                    </label>
                    {fieldErrors.consent && (
                      <p className="mt-1.5 text-xs text-[#ED777F]">{fieldErrors.consent}</p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-[10px] bg-[#9D8BFF] px-6 py-3 text-xs font-semibold tracking-wider text-[#08090D] transition-colors hover:bg-[#b1a2ff] disabled:opacity-60 sm:w-auto"
                  >
                    {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                    <span>{submitting ? 'SENDING BRIEF...' : 'SUBMIT PROJECT BRIEF'}</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
