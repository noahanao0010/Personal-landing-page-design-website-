import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ExternalLink,
  Link2,
  Loader2,
  Lock,
  MessageCircle,
  RotateCcw,
  Save,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { AdminShell } from '../../components/layout/AdminShell';
import { useStudio } from '../../context/StudioContext';
import {
  BOOTSTRAPPED_ADMIN_EMAILS,
  FIREBASE_PROJECT_ID,
  FIRESTORE_DATABASE_ID,
} from '../../lib/firebase';
import { adminMemberSchema, studioProfileSettingsSchema } from '../../lib/validation';
import {
  addAdminMemberInFirestore,
  removeAdminMemberInFirestore,
  updateSiteSettingsInFirestore,
} from '../../services/firestoreStudioService';
import { AdminMember } from '../../types/studio';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import {
  buildShareableEncryptedRelayUrl,
  convertContactToWhatsAppUrl,
  formatEncryptedFingerprint,
  resolveStudioWhatsAppTarget,
  sealContactChannel,
} from '../../utils/encryptedContact';

export function AdminSettingsPage() {
  const { db, adminUser, cloudSynced, pushToast, syncDefaultCatalog } = useStudio();
  const s = db.siteSettings;
  const hydratedRef = useRef(false);

  const [brandName, setBrandName] = useState(s.brandName);
  const [tagline, setTagline] = useState(s.tagline);
  const [positioning, setPositioning] = useState(s.positioning);
  const [studioEmail, setStudioEmail] = useState(s.studioEmail);
  const [studioPhone, setStudioPhone] = useState(s.studioPhone);
  const [whatsappChannelUrl, setWhatsappChannelUrl] = useState(s.whatsappChannelUrl ?? '');
  const [studioLocation, setStudioLocation] = useState(s.studioLocation ?? '');
  const [contactAvailability, setContactAvailability] = useState(s.contactAvailability);
  const [aboutIntro, setAboutIntro] = useState(s.aboutIntro);
  const [aboutPhilosophy, setAboutPhilosophy] = useState(s.aboutPhilosophy);
  const [aboutApproach, setAboutApproach] = useState(s.aboutApproach);
  const [brandError, setBrandError] = useState('');
  const [savingBrand, setSavingBrand] = useState(false);
  const [copiedInvite, setCopiedInvite] = useState<'email' | 'whatsapp' | 'direct_wa' | null>(null);

  const resolvedDirectWhatsAppUrl = useMemo(() => {
    const target = resolveStudioWhatsAppTarget(studioPhone, whatsappChannelUrl);
    return convertContactToWhatsAppUrl(target);
  }, [studioPhone, whatsappChannelUrl]);

  const handleCopyEncryptedInvite = async (kind: 'email' | 'whatsapp') => {
    const rawValue =
      kind === 'email'
        ? studioEmail.trim()
        : resolveStudioWhatsAppTarget(studioPhone, whatsappChannelUrl);
    if (!rawValue) return;
    const token = sealContactChannel(rawValue, kind);
    const shareUrl = buildShareableEncryptedRelayUrl(window.location.origin, token);
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedInvite(kind);
      pushToast({
        tone: 'success',
        title:
          kind === 'email'
            ? 'Encrypted Email Link Copied'
            : 'Encrypted WhatsApp Channel Link Copied',
        description: `Fingerprint ${formatEncryptedFingerprint(token)} ready to share.`,
      });
      window.setTimeout(() => setCopiedInvite(null), 2200);
    } catch {
      pushToast({
        tone: 'error',
        title: 'Clipboard Unavailable',
        description: 'Copy permission was blocked by the browser.',
      });
    }
  };

  const handleCopyDirectWhatsAppUrl = async () => {
    if (!resolvedDirectWhatsAppUrl) return;
    try {
      await navigator.clipboard.writeText(resolvedDirectWhatsAppUrl);
      setCopiedInvite('direct_wa');
      pushToast({
        tone: 'success',
        title: 'Direct WhatsApp Link Copied',
        description: 'Direct open WhatsApp channel URL copied to clipboard.',
      });
      window.setTimeout(() => setCopiedInvite(null), 2200);
    } catch {
      pushToast({
        tone: 'error',
        title: 'Clipboard Unavailable',
        description: 'Copy permission was blocked by the browser.',
      });
    }
  };

  // Team Delegation State
  const [memberUid, setMemberUid] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [memberName, setMemberName] = useState('');
  const [memberRole, setMemberRole] = useState<'Studio Director' | 'Studio Admin'>('Studio Admin');
  const [memberError, setMemberError] = useState('');
  const [savingMember, setSavingMember] = useState(false);
  const [removeTarget, setRemoveTarget] = useState<AdminMember | null>(null);

  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [syncingCatalog, setSyncingCatalog] = useState(false);

  useEffect(() => {
    if (cloudSynced && !hydratedRef.current) {
      hydratedRef.current = true;
      setBrandName(s.brandName);
      setTagline(s.tagline);
      setPositioning(s.positioning);
      setStudioEmail(s.studioEmail);
      setStudioPhone(s.studioPhone);
      setWhatsappChannelUrl(s.whatsappChannelUrl ?? '');
      setStudioLocation(s.studioLocation ?? '');
      setContactAvailability(s.contactAvailability);
      setAboutIntro(s.aboutIntro);
      setAboutPhilosophy(s.aboutPhilosophy);
      setAboutApproach(s.aboutApproach);
    }
  }, [cloudSynced, s]);

  const handleSaveBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingBrand) return;
    setBrandError('');

    const parsed = studioProfileSettingsSchema.safeParse({
      brandName,
      tagline,
      positioning,
      studioEmail,
      studioPhone,
      whatsappChannelUrl,
      studioLocation,
      contactAvailability,
      aboutIntro,
      aboutPhilosophy,
      aboutApproach,
    });

    if (!parsed.success) {
      setBrandError(parsed.error.issues[0]?.message || 'Check studio profile fields.');
      return;
    }

    setSavingBrand(true);
    try {
      await updateSiteSettingsInFirestore(db.siteSettings, parsed.data);
      pushToast({ tone: 'success', title: 'Studio profile updated in Cloud Firestore' });
    } catch (err) {
      setBrandError(err instanceof Error ? err.message : 'Unable to save settings.');
    } finally {
      setSavingBrand(false);
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingMember) return;
    setMemberError('');

    const parsed = adminMemberSchema.safeParse({
      uid: memberUid,
      email: memberEmail,
      displayName: memberName,
      role: memberRole,
    });
    if (!parsed.success) {
      setMemberError(parsed.error.issues[0]?.message || 'Check administrator fields.');
      return;
    }

    setSavingMember(true);
    try {
      await addAdminMemberInFirestore(parsed.data);
      setMemberUid('');
      setMemberEmail('');
      setMemberName('');
      pushToast({
        tone: 'success',
        title: 'Team operator authorized',
        description: `${parsed.data.email} can now sign in with Google.`,
      });
    } catch (err) {
      setMemberError(err instanceof Error ? err.message : 'Unable to authorize operator.');
    } finally {
      setSavingMember(false);
    }
  };

  const confirmRemoveMember = async () => {
    if (!removeTarget) return;
    try {
      await removeAdminMemberInFirestore(removeTarget);
      pushToast({ tone: 'info', title: 'Operator access revoked' });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Revocation failed',
        description: err instanceof Error ? err.message : 'Unable to remove operator.',
      });
    } finally {
      setRemoveTarget(null);
    }
  };

  const handleRestoreCatalog = async () => {
    setSyncingCatalog(true);
    await syncDefaultCatalog(true);
    setSyncingCatalog(false);
    setResetConfirmOpen(false);
  };

  return (
    <AdminShell title="Settings & Security">
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Brand & Contact Configuration */}
        <form
          onSubmit={handleSaveBrand}
          className="space-y-4 rounded-xl border border-white/10 bg-[#11131B] p-6 xl:col-span-6"
        >
          <h2 className="font-heading text-base font-semibold text-[#E9E9ED]">
            Studio Profile &amp; Contact Channels
          </h2>
          {brandError && (
            <div role="alert" className="rounded-lg bg-[#ED777F]/10 p-3 text-xs text-[#ED777F]">
              {brandError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="set-email" className="block text-xs text-[#777B89]">
                Studio Direct Email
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
              <label htmlFor="set-phone" className="block text-xs text-[#777B89]">
                Studio Contact No (Auto-Converted to WhatsApp)
              </label>
              <input
                id="set-phone"
                type="tel"
                value={studioPhone}
                onChange={(e) => setStudioPhone(e.target.value)}
                className="mt-1 min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-sm text-[#E9E9ED]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="set-whatsapp-url" className="block text-xs text-[#777B89]">
              WhatsApp Group / Channel Invite URL (Optional Override)
            </label>
            <input
              id="set-whatsapp-url"
              type="url"
              value={whatsappChannelUrl}
              onChange={(e) => setWhatsappChannelUrl(e.target.value)}
              placeholder="https://chat.whatsapp.com/... or https://whatsapp.com/channel/..."
              className="mt-1 min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 font-mono-tech text-xs text-[#E9E9ED] placeholder:text-[#777B89]/60"
            />
            <p className="mt-1 text-[11px] text-[#777B89]">
              Leave blank to automatically convert the studio contact number into a direct{' '}
              <span className="font-mono-tech text-[#5FC99A]">wa.me</span> open channel link.
            </p>
          </div>

          <div className="rounded-lg border border-white/10 bg-[#08090D] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="inline-flex items-center gap-1.5 font-mono-tech text-[11px] uppercase tracking-wider text-[#9D8BFF]">
                <Lock className="h-3 w-3" aria-hidden="true" />
                <span>WhatsApp &amp; Encrypted Connect Links</span>
              </p>
              <span className="text-[11px] text-[#777B89]">
                Hides plaintext coordinates from public view
              </span>
            </div>

            {resolvedDirectWhatsAppUrl && (
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#5FC99A]/25 bg-[#11131B] px-3 py-2">
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] uppercase tracking-wider text-[#777B89]">
                    Active Direct WhatsApp Channel URL
                  </p>
                  <p
                    data-testid="admin-resolved-whatsapp-url"
                    className="truncate font-mono-tech text-xs text-[#5FC99A]"
                  >
                    {resolvedDirectWhatsAppUrl}
                  </p>
                </div>
                <a
                  href={resolvedDirectWhatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="admin-open-direct-whatsapp"
                  className="inline-flex h-8 shrink-0 items-center gap-1 rounded-md bg-[#5FC99A] px-2.5 text-[11px] font-semibold text-[#08090D] hover:bg-[#7ad8ad]"
                >
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  <span>Open</span>
                </a>
              </div>
            )}

            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                data-testid="admin-copy-encrypted-email-link"
                onClick={() => handleCopyEncryptedInvite('email')}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-white/12 bg-[#11131B] px-3 py-1.5 text-xs text-[#E9E9ED] transition-colors hover:border-[#9D8BFF]"
              >
                {copiedInvite === 'email' ? (
                  <Check className="h-3.5 w-3.5 text-[#5FC99A]" aria-hidden="true" />
                ) : (
                  <Link2 className="h-3.5 w-3.5 text-[#9D8BFF]" aria-hidden="true" />
                )}
                <span>
                  {copiedInvite === 'email' ? 'Copied Email Link' : 'Copy Encrypted Email Link'}
                </span>
              </button>
              <button
                type="button"
                data-testid="admin-copy-encrypted-whatsapp-link"
                onClick={() => handleCopyEncryptedInvite('whatsapp')}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-white/12 bg-[#11131B] px-3 py-1.5 text-xs text-[#E9E9ED] transition-colors hover:border-[#5FC99A]"
              >
                {copiedInvite === 'whatsapp' ? (
                  <Check className="h-3.5 w-3.5 text-[#5FC99A]" aria-hidden="true" />
                ) : (
                  <MessageCircle className="h-3.5 w-3.5 text-[#5FC99A]" aria-hidden="true" />
                )}
                <span>
                  {copiedInvite === 'whatsapp'
                    ? 'Copied Sealed WA Link'
                    : 'Copy Sealed WhatsApp Link'}
                </span>
              </button>
              {resolvedDirectWhatsAppUrl && (
                <button
                  type="button"
                  data-testid="admin-copy-direct-whatsapp-url"
                  onClick={handleCopyDirectWhatsAppUrl}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-white/12 bg-[#11131B] px-3 py-1.5 text-xs text-[#E9E9ED] transition-colors hover:border-[#5FC99A]"
                >
                  {copiedInvite === 'direct_wa' ? (
                    <Check className="h-3.5 w-3.5 text-[#5FC99A]" aria-hidden="true" />
                  ) : (
                    <Link2 className="h-3.5 w-3.5 text-[#5FC99A]" aria-hidden="true" />
                  )}
                  <span>
                    {copiedInvite === 'direct_wa'
                      ? 'Copied Direct URL'
                      : 'Copy Direct WhatsApp URL'}
                  </span>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="set-location" className="block text-xs text-[#777B89]">
                Location / Operating Scope
              </label>
              <input
                id="set-location"
                type="text"
                value={studioLocation}
                onChange={(e) => setStudioLocation(e.target.value)}
                className="mt-1 min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-sm text-[#E9E9ED]"
              />
            </div>
            <div>
              <label htmlFor="set-avail" className="block text-xs text-[#777B89]">
                Availability Banner
              </label>
              <input
                id="set-avail"
                type="text"
                value={contactAvailability}
                onChange={(e) => setContactAvailability(e.target.value)}
                className="mt-1 min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-sm text-[#E9E9ED]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="set-pos" className="block text-xs text-[#777B89]">
              Positioning Line
            </label>
            <input
              id="set-pos"
              type="text"
              value={positioning}
              onChange={(e) => setPositioning(e.target.value)}
              className="mt-1 min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-sm text-[#E9E9ED]"
            />
          </div>

          <div>
            <label htmlFor="set-about" className="block text-xs text-[#777B89]">
              Studio Introduction Copy
            </label>
            <textarea
              id="set-about"
              rows={2}
              value={aboutIntro}
              onChange={(e) => setAboutIntro(e.target.value)}
              className="mt-1 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-sm text-[#E9E9ED]"
            />
          </div>

          <div>
            <label htmlFor="set-phil" className="block text-xs text-[#777B89]">
              Studio Philosophy
            </label>
            <textarea
              id="set-phil"
              rows={2}
              value={aboutPhilosophy}
              onChange={(e) => setAboutPhilosophy(e.target.value)}
              className="mt-1 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-sm text-[#E9E9ED]"
            />
          </div>

          <div>
            <label htmlFor="set-approach" className="block text-xs text-[#777B89]">
              Engineering &amp; Production Approach
            </label>
            <textarea
              id="set-approach"
              rows={2}
              value={aboutApproach}
              onChange={(e) => setAboutApproach(e.target.value)}
              className="mt-1 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-sm text-[#E9E9ED]"
            />
          </div>

          <button
            type="submit"
            disabled={savingBrand}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#9D8BFF] px-4 py-2 text-xs font-semibold text-[#08090D] disabled:opacity-60"
          >
            {savingBrand ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>Save Studio Profile</span>
          </button>
        </form>

        {/* Session, Infrastructure & Team Access */}
        <div className="space-y-6 xl:col-span-6">
          <section className="rounded-xl border border-white/10 bg-[#11131B] p-6">
            <h2 className="font-heading text-base font-semibold text-[#E9E9ED]">
              Admin Session &amp; Cloud Infrastructure
            </h2>
            <dl className="mt-4 space-y-2.5 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-[#777B89]">Operator</dt>
                <dd className="text-[#E9E9ED]">{adminUser?.displayName}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#777B89]">Google Account</dt>
                <dd className="font-mono-tech text-xs text-[#E9E9ED]">{adminUser?.email}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#777B89]">Firebase Auth UID</dt>
                <dd className="font-mono-tech text-xs text-[#777B89]">{adminUser?.id}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#777B89]">Firebase Project</dt>
                <dd className="font-mono-tech text-xs text-[#5FC99A]">{FIREBASE_PROJECT_ID}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#777B89]">Firestore Database</dt>
                <dd className="truncate font-mono-tech text-xs text-[#78A9F8]">
                  {FIRESTORE_DATABASE_ID}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#777B89]">Authentication</dt>
                <dd className="text-xs font-medium text-[#5FC99A]">
                  Verified Google OAuth · Firestore Rules Enforced
                </dd>
              </div>
            </dl>

            <div className="mt-6 border-t border-white/10 pt-5">
              <button
                type="button"
                disabled={syncingCatalog}
                onClick={() => setResetConfirmOpen(true)}
                className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#E8B65D]/40 bg-[#E8B65D]/10 px-4 py-2 text-xs font-semibold text-[#E8B65D] hover:bg-[#E8B65D]/20 disabled:opacity-60"
              >
                {syncingCatalog ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>Sync / Restore Default Studio Catalog</span>
              </button>
            </div>
          </section>

          <section className="rounded-xl border border-white/10 bg-[#11131B] p-6">
            <h2 className="font-heading text-base font-semibold text-[#E9E9ED]">
              Authorized Control Room Operators
            </h2>
            <p className="mt-1 text-xs text-[#777B89]">
              Primary studio owners are bootstrapped in security rules. You can also delegate access
              to additional verified Google users by UID.
            </p>

            <div className="mt-4 space-y-2">
              {BOOTSTRAPPED_ADMIN_EMAILS.map((email) => (
                <div
                  key={email}
                  className="flex items-center justify-between rounded-lg border border-white/8 bg-[#08090D] px-3.5 py-2.5 text-xs"
                >
                  <span className="font-mono-tech text-[#E9E9ED]">{email}</span>
                  <span className="rounded bg-[#9D8BFF]/15 px-2 py-0.5 font-mono-tech text-[11px] text-[#9D8BFF]">
                    Primary Owner
                  </span>
                </div>
              ))}

              {db.admins.map((member) => (
                <div
                  key={member.uid}
                  className="flex items-center justify-between gap-3 rounded-lg border border-white/8 bg-[#08090D] px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[#E9E9ED]">
                      {member.displayName} ·{' '}
                      <span className="font-mono-tech text-[#777B89]">{member.email}</span>
                    </p>
                    <p className="font-mono-tech text-[11px] text-[#777B89]">
                      UID: {member.uid} · {member.role}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setRemoveTarget(member)}
                    aria-label={`Revoke access for ${member.email}`}
                    className="rounded-md border border-[#ED777F]/30 p-1.5 text-[#ED777F] hover:bg-[#ED777F]/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddMember} className="mt-5 space-y-3 border-t border-white/10 pt-5">
              <p className="text-xs font-semibold text-[#E9E9ED]">Grant Operator Access</p>
              {memberError && (
                <p role="alert" className="rounded-lg bg-[#ED777F]/10 p-2.5 text-xs text-[#ED777F]">
                  {memberError}
                </p>
              )}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  placeholder="Firebase Auth UID *"
                  value={memberUid}
                  onChange={(e) => setMemberUid(e.target.value)}
                  className="min-h-10 rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 font-mono-tech text-xs text-[#E9E9ED]"
                />
                <input
                  type="email"
                  placeholder="Verified Google Email *"
                  value={memberEmail}
                  onChange={(e) => setMemberEmail(e.target.value)}
                  className="min-h-10 rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-xs text-[#E9E9ED]"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  placeholder="Display Name *"
                  value={memberName}
                  onChange={(e) => setMemberName(e.target.value)}
                  className="min-h-10 rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-xs text-[#E9E9ED]"
                />
                <select
                  value={memberRole}
                  onChange={(e) =>
                    setMemberRole(e.target.value as 'Studio Director' | 'Studio Admin')
                  }
                  className="min-h-10 rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-xs text-[#E9E9ED]"
                >
                  <option value="Studio Admin">Studio Admin</option>
                  <option value="Studio Director">Studio Director</option>
                </select>
              </div>
              <button
                type="submit"
                disabled={savingMember}
                className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-white/15 bg-[#1B1E29] px-4 py-2 text-xs font-semibold text-[#E9E9ED] hover:bg-white/10 disabled:opacity-60"
              >
                {savingMember ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>Authorize Google User</span>
              </button>
            </form>
          </section>
        </div>

        {/* Full Audit / Activity Log */}
        <section className="rounded-xl border border-white/10 bg-[#11131B] p-6 xl:col-span-12">
          <h2 className="font-heading text-base font-semibold text-[#E9E9ED]">
            Cloud Activity &amp; Audit Log ({db.activityLogs.length})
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
        title="Restore default studio catalog?"
        description="This writes the default Ryt_Nao® projects, departments, assets, categories, publications, and homepage configuration into Cloud Firestore. Client enquiries and custom admin entries are preserved."
        confirmLabel="Sync Default Catalog"
        tone="primary"
        onConfirm={handleRestoreCatalog}
        onCancel={() => setResetConfirmOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(removeTarget)}
        title="Revoke Control Room access?"
        description={
          removeTarget
            ? `Remove Control Room operator permissions for ${removeTarget.email}?`
            : ''
        }
        confirmLabel="Revoke Access"
        tone="danger"
        onConfirm={confirmRemoveMember}
        onCancel={() => setRemoveTarget(null)}
      />
    </AdminShell>
  );
}
