import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Check,
  Copy,
  ExternalLink,
  Link2,
  Lock,
  Mail,
  MessageCircle,
  ShieldCheck,
} from 'lucide-react';
import { useStudio } from '../../context/StudioContext';
import {
  buildShareableEncryptedRelayUrl,
  EncryptedChannelKind,
  formatEncryptedFingerprint,
  launchEncryptedChannel,
  resolveStudioWhatsAppTarget,
  sealContactChannel,
} from '../../utils/encryptedContact';

interface EncryptedContactActionsProps {
  variant: 'footer' | 'inline' | 'desk';
}

export function EncryptedContactActions({ variant }: EncryptedContactActionsProps) {
  const { db, pushToast } = useStudio();
  const [copiedChannel, setCopiedChannel] = useState<'email' | 'whatsapp' | null>(null);

  const emailToken = useMemo(
    () => sealContactChannel(db.siteSettings.studioEmail, 'email'),
    [db.siteSettings.studioEmail],
  );

  const whatsappTarget = useMemo(
    () =>
      resolveStudioWhatsAppTarget(
        db.siteSettings.studioPhone,
        db.siteSettings.whatsappChannelUrl,
      ),
    [db.siteSettings.studioPhone, db.siteSettings.whatsappChannelUrl],
  );

  const whatsappToken = useMemo(
    () => sealContactChannel(whatsappTarget, 'whatsapp'),
    [whatsappTarget],
  );

  const hasCustomGroupOrChannel = Boolean(db.siteSettings.whatsappChannelUrl?.trim());
  const emailFingerprint = useMemo(() => formatEncryptedFingerprint(emailToken), [emailToken]);
  const whatsappFingerprint = useMemo(
    () => formatEncryptedFingerprint(whatsappToken),
    [whatsappToken],
  );

  const handleLaunch = (token: string, kind: 'email' | 'whatsapp') => {
    const launched: EncryptedChannelKind | null = launchEncryptedChannel(token, {
      subject: kind === 'email' ? 'Ryt_Nao® Studio Commission Inquiry' : undefined,
      message:
        kind === 'whatsapp'
          ? 'Hello Ryt_Nao® Studio, I would like to connect via your official studio channel.'
          : undefined,
    });
    if (launched) {
      pushToast({
        tone: 'info',
        title:
          kind === 'email'
            ? 'Encrypted Email Relay Launched'
            : 'WhatsApp Channel Opened',
        description:
          kind === 'email'
            ? 'Connected privately without exposing contact credentials in the browser.'
            : 'Direct WhatsApp channel launched without exposing phone numbers on the page.',
      });
    }
  };

  const handleCopyEncryptedLink = async (token: string, kind: 'email' | 'whatsapp') => {
    const url = buildShareableEncryptedRelayUrl(window.location.origin, token);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedChannel(kind);
      pushToast({
        tone: 'success',
        title:
          kind === 'email'
            ? 'Encrypted Email Link Copied'
            : 'WhatsApp Channel Link Copied',
        description: 'Shareable private connect link copied to clipboard.',
      });
      window.setTimeout(() => setCopiedChannel(null), 2200);
    } catch {
      pushToast({
        tone: 'error',
        title: 'Clipboard Unavailable',
        description: 'Unable to copy encrypted link in this browser context.',
      });
    }
  };

  if (variant === 'footer') {
    return (
      <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#E9E9ED]">
        <button
          type="button"
          data-testid="footer-encrypted-email"
          onClick={() => handleLaunch(emailToken, 'email')}
          className="inline-flex items-center gap-1.5 font-mono-tech text-[#E9E9ED] transition-colors hover:text-[#9D8BFF]"
        >
          <Lock className="h-3 w-3 text-[#9D8BFF]" aria-hidden="true" />
          <span>Encrypted Email Link</span>
        </button>
        <span aria-hidden="true" className="text-white/20">
          ·
        </span>
        <button
          type="button"
          data-testid="footer-encrypted-whatsapp"
          onClick={() => handleLaunch(whatsappToken, 'whatsapp')}
          className="inline-flex items-center gap-1.5 font-mono-tech text-[#E9E9ED] transition-colors hover:text-[#5FC99A]"
        >
          <MessageCircle className="h-3 w-3 text-[#5FC99A]" aria-hidden="true" />
          <span>WhatsApp Channel</span>
        </button>
      </div>
    );
  }

  if (variant === 'inline') {
    return (
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          type="button"
          data-testid="inline-encrypted-email"
          onClick={() => handleLaunch(emailToken, 'email')}
          className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-white/12 bg-[#0B0D14] px-3.5 py-2 font-mono-tech text-xs text-[#E9E9ED] transition-colors hover:border-[#9D8BFF]/60 hover:text-[#9D8BFF]"
        >
          <Lock className="h-3.5 w-3.5 text-[#9D8BFF]" aria-hidden="true" />
          <span>Encrypted Email Relay</span>
        </button>
        <button
          type="button"
          data-testid="inline-encrypted-whatsapp"
          onClick={() => handleLaunch(whatsappToken, 'whatsapp')}
          className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#5FC99A]/30 bg-[#0B0D14] px-3.5 py-2 font-mono-tech text-xs text-[#E9E9ED] transition-colors hover:border-[#5FC99A]/70 hover:text-[#5FC99A]"
        >
          <MessageCircle className="h-3.5 w-3.5 text-[#5FC99A]" aria-hidden="true" />
          <span>{hasCustomGroupOrChannel ? 'Open WhatsApp Group' : 'Open WhatsApp Channel'}</span>
        </button>
        <Link
          to="/contact"
          className="inline-flex min-h-10 items-center gap-1.5 font-mono-tech text-xs text-[#777B89] transition-colors hover:text-[#E9E9ED]"
        >
          <span>Private Brief Desk</span>
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    );
  }

  // 'desk' variant for ContactPage
  return (
    <div className="mt-8 space-y-3 rounded-2xl border border-white/10 bg-[#11131B] p-6">
      <div className="flex items-center justify-between gap-2">
        <p className="inline-flex items-center gap-2 font-mono-tech text-[11px] uppercase tracking-widest text-[#9D8BFF]">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Encrypted Studio Channels</span>
        </p>
        <span className="font-mono-tech text-[11px] text-[#777B89]">Sealed · Direct</span>
      </div>

      <p className="text-xs leading-relaxed text-[#777B89]">
        Direct studio email and contact numbers remain sealed from public display. Launch our
        WhatsApp channel directly or copy a private connect link below.
      </p>

      {/* Encrypted Email Channel Row */}
      <div className="flex flex-col gap-3 border-t border-white/8 pt-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <Mail className="h-4 w-4 shrink-0 text-[#9D8BFF]" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-[11px] text-[#777B89]">Encrypted Email Relay</p>
            <p
              data-testid="encrypted-email-fingerprint"
              className="truncate font-mono-tech text-xs text-[#E9E9ED]"
            >
              {emailFingerprint}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            data-testid="desk-connect-email"
            onClick={() => handleLaunch(emailToken, 'email')}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#9D8BFF] px-3 text-xs font-semibold text-[#08090D] transition-colors hover:bg-[#b1a2ff]"
          >
            <Lock className="h-3 w-3" aria-hidden="true" />
            <span>Connect</span>
          </button>
          <button
            type="button"
            data-testid="desk-copy-email-link"
            onClick={() => handleCopyEncryptedLink(emailToken, 'email')}
            aria-label="Copy encrypted email connect link"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/10 bg-[#08090D] px-3 text-xs text-[#E9E9ED] hover:border-white/25"
          >
            {copiedChannel === 'email' ? (
              <Check className="h-3.5 w-3.5 text-[#5FC99A]" aria-hidden="true" />
            ) : (
              <Link2 className="h-3.5 w-3.5 text-[#777B89]" aria-hidden="true" />
            )}
            <span>{copiedChannel === 'email' ? 'Copied' : 'Copy Link'}</span>
          </button>
        </div>
      </div>

      {/* Direct WhatsApp Group / Channel Row */}
      <div className="flex flex-col gap-3 border-t border-white/8 pt-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <MessageCircle className="h-4 w-4 shrink-0 text-[#5FC99A]" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-[11px] text-[#777B89]">
              {hasCustomGroupOrChannel
                ? 'WhatsApp Group / Channel Invite'
                : 'WhatsApp Direct Channel'}
            </p>
            <p
              data-testid="encrypted-whatsapp-fingerprint"
              className="truncate font-mono-tech text-xs text-[#E9E9ED]"
            >
              {whatsappFingerprint}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            data-testid="desk-connect-whatsapp"
            onClick={() => handleLaunch(whatsappToken, 'whatsapp')}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#5FC99A] px-3 text-xs font-semibold text-[#08090D] transition-colors hover:bg-[#7ad8ad]"
          >
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
            <span>Open WhatsApp</span>
          </button>
          <button
            type="button"
            data-testid="desk-copy-whatsapp-link"
            onClick={() => handleCopyEncryptedLink(whatsappToken, 'whatsapp')}
            aria-label="Copy encrypted WhatsApp channel link"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/10 bg-[#08090D] px-3 text-xs text-[#E9E9ED] hover:border-white/25"
          >
            {copiedChannel === 'whatsapp' ? (
              <Check className="h-3.5 w-3.5 text-[#5FC99A]" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5 text-[#777B89]" aria-hidden="true" />
            )}
            <span>{copiedChannel === 'whatsapp' ? 'Copied' : 'Copy Link'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
