import React, { useState } from 'react';
import { CheckCircle2, Info, Loader2 } from 'lucide-react';
import { useStudio } from '../../context/StudioContext';
import { contactEnquirySchema } from '../../lib/validation';
import { studioRepo } from '../../services/studioRepository';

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
  'Exploratory / Concept Study',
  'Focused Prototype',
  'Full Production Build',
];

export function ContactPage() {
  const { db, pushToast } = useStudio();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [projectType, setProjectType] = useState('Web Experiences');
  const [budgetRange, setBudgetRange] = useState('Prefer not to say');
  const [message, setMessage] = useState('');
  const [consent, setConsent] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitState, setSubmitState] = useState<'idle' | 'success' | 'error'>('idle');
  const [submitErrorMsg, setSubmitErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    setSubmitErrorMsg('');
    const parsed = contactEnquirySchema.safeParse({
      name,
      email,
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
      await new Promise((resolve) => window.setTimeout(resolve, 350));
      studioRepo.submitEnquiry(parsed.data);
      setSubmitState('success');
      setName('');
      setEmail('');
      setMessage('');
      setConsent(false);
      pushToast({
        tone: 'success',
        title: 'Demo enquiry recorded',
        description: 'Visible inside the Control Room dashboard in this browser.',
      });
    } catch (err) {
      setSubmitState('error');
      setSubmitErrorMsg(
        err instanceof Error ? err.message : 'Unable to record demonstration enquiry.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#08090D] pb-24 pt-12 sm:pt-16">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="font-mono-tech text-xs uppercase tracking-[0.14em] text-[#9D8BFF]">
              Contact &amp; Collaboration
            </p>
            <h1 className="mt-4 font-display text-[38px] font-bold leading-[1.02] tracking-[-0.03em] text-[#E9E9ED] sm:text-[60px]">
              Let&apos;s build something original.
            </h1>
            <p className="mt-5 text-[15px] leading-relaxed text-[#777B89]">
              Share a concept, creative technology brief, or collaboration idea across web,
              applications, 3D, games, digital publishing, or experimental software.
            </p>

            <div className="mt-8 rounded-2xl border border-[#78A9F8]/30 bg-[#11131B] p-5">
              <div className="flex items-start gap-3">
                <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#78A9F8]" aria-hidden="true" />
                <div>
                  <h2 className="text-sm font-semibold text-[#E9E9ED]">
                    Local Demonstration Submission Flow
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#777B89]">
                    No external email gateway is connected in this preview environment. Submissions
                    are validated locally and recorded inside the local demonstration repository so
                    they can be inspected in the Control Room without sending data to an external
                    inbox.
                  </p>
                </div>
              </div>
            </div>

            <dl className="mt-8 space-y-4 border-t border-white/10 pt-6 text-sm">
              <div>
                <dt className="font-mono-tech text-xs uppercase tracking-widest text-[#777B89]">
                  Studio Address (Placeholder)
                </dt>
                <dd className="mt-1 text-[#E9E9ED]">{db.siteSettings.studioEmail}</dd>
              </div>
              <div>
                <dt className="font-mono-tech text-xs uppercase tracking-widest text-[#777B89]">
                  Current Mode
                </dt>
                <dd className="mt-1 text-[#E9E9ED]">{db.siteSettings.contactAvailability}</dd>
              </div>
            </dl>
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
                    Demonstration enquiry recorded
                  </h2>
                  <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#777B89]">
                    Your message passed validation and was saved locally to the Ryt_Nao demo
                    repository. Because no external mail service is connected, it was not delivered
                    to an external inbox.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmitState('idle')}
                    className="mt-7 min-h-11 rounded-[10px] bg-[#9D8BFF] px-5 py-2.5 text-xs font-semibold tracking-wider text-[#08090D]"
                  >
                    Submit Another Demo Message
                  </button>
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
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        aria-invalid={Boolean(fieldErrors.name)}
                        aria-describedby={fieldErrors.name ? 'contact-name-error' : undefined}
                        placeholder="Your name"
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
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        aria-invalid={Boolean(fieldErrors.email)}
                        aria-describedby={fieldErrors.email ? 'contact-email-error' : undefined}
                        placeholder="you@domain.com"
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
                      <label
                        htmlFor="contact-project-type"
                        className="block text-xs font-medium text-[#E9E9ED]"
                      >
                        Project Type <span className="text-[#ED777F]">*</span>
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
                        Budget Range (Optional)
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
                      Project Overview <span className="text-[#ED777F]">*</span>
                    </label>
                    <textarea
                      id="contact-message"
                      rows={5}
                      required
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      aria-invalid={Boolean(fieldErrors.message)}
                      aria-describedby={fieldErrors.message ? 'contact-message-error' : undefined}
                      placeholder="Describe goals, discipline, timeline, or experimental direction..."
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
                        I understand this preview uses a local demonstration submission flow and does
                        not transmit messages to an external email inbox.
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
                    <span>{submitting ? 'RECORDING...' : 'SUBMIT DEMO ENQUIRY'}</span>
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
