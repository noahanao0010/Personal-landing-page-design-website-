export type EncryptedChannelKind = 'email' | 'whatsapp' | 'phone';

const RELAY_SECRET = 'ryt_nao_sealed_relay_v1_9d8bff';

const DEFAULT_WHATSAPP_GREETING =
  'Hello Ryt_Nao® Studio, I would like to connect via your official studio channel.';

const ALLOWED_WHATSAPP_HOSTS = new Set([
  'wa.me',
  'api.whatsapp.com',
  'chat.whatsapp.com',
  'whatsapp.com',
  'www.whatsapp.com',
]);

export interface EncryptedRelayEnvelope {
  v: 1;
  kind: EncryptedChannelKind;
  cipher: string;
  mac: string;
  fingerprint: string;
}

function fnv1aHash(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).toUpperCase().padStart(8, '0');
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(str: string): Uint8Array {
  const normalized = str.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (normalized.length % 4)) % 4;
  const padded = normalized + '='.repeat(padLen);
  const binary = atob(padded);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

function kindToCode(kind: EncryptedChannelKind): 'm' | 'w' | 'p' {
  if (kind === 'email') return 'm';
  if (kind === 'whatsapp') return 'w';
  return 'p';
}

function codeToKind(code: string): EncryptedChannelKind | null {
  if (code === 'm') return 'email';
  if (code === 'w') return 'whatsapp';
  if (code === 'p') return 'phone';
  return null;
}

function fingerprintPrefix(kindOrCode: EncryptedChannelKind | string): string {
  if (kindOrCode === 'email' || kindOrCode === 'm') return 'ENC-MAIL';
  return 'ENC-WA';
}

function deriveKeystreamByte(index: number, kind: EncryptedChannelKind, salt: string): number {
  const seed = `${RELAY_SECRET}:${kind}:${salt}:${index}`;
  let acc = 0x5a;
  for (let i = 0; i < seed.length; i += 1) {
    acc = (acc * 33 + seed.charCodeAt(i)) & 0xff;
  }
  return acc;
}

/**
 * Validates whether a string is an official WhatsApp Group Invite, Channel, or wa.me URL.
 */
export function isOfficialWhatsAppUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!/^https:\/\//i.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' && ALLOWED_WHATSAPP_HOSTS.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

/**
 * Converts a studio contact phone number (e.g. "+91 7086632286" or "7086632286")
 * OR an official WhatsApp Group/Channel invite URL into a direct-open WhatsApp channel link.
 * Rejects untrusted protocols/domains.
 */
export function convertContactToWhatsAppUrl(
  target: string,
  options?: { message?: string },
): string | null {
  const trimmed = target.trim();
  if (!trimmed) return null;

  // Reject explicit non-WhatsApp URLs/schemes safely (e.g. javascript:, http://, other domains)
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) || trimmed.includes('://')) {
    if (!isOfficialWhatsAppUrl(trimmed)) return null;
    try {
      const parsed = new URL(trimmed);
      if (
        (parsed.hostname.toLowerCase() === 'wa.me' ||
          parsed.hostname.toLowerCase() === 'api.whatsapp.com') &&
        options?.message &&
        !parsed.searchParams.has('text')
      ) {
        parsed.searchParams.set('text', options.message);
      }
      return parsed.toString();
    } catch {
      return null;
    }
  }

  // Strip all formatting to E.164 numeric digits (defaults 10-digit Indian mobile to +91)
  let digits = trimmed.replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('0')) {
    digits = `91${digits.slice(1)}`;
  } else if (digits.length === 10) {
    digits = `91${digits}`;
  }

  if (digits.length < 7 || digits.length > 15) {
    return null;
  }

  const base = `https://wa.me/${digits}`;
  if (options?.message && options.message.trim()) {
    return `${base}?text=${encodeURIComponent(options.message.trim())}`;
  }
  return base;
}

/**
 * Resolves the active WhatsApp channel target from studio settings:
 * uses an explicit WhatsApp Group/Channel invite URL if configured, otherwise converts studioPhone.
 */
export function resolveStudioWhatsAppTarget(
  studioPhone: string,
  whatsappChannelUrl?: string,
): string {
  const custom = (whatsappChannelUrl || '').trim();
  if (custom && isOfficialWhatsAppUrl(custom)) {
    return custom;
  }
  return studioPhone.trim();
}

/**
 * Seals a studio email, contact number, or WhatsApp group/channel URL into an opaque,
 * integrity-checked encrypted relay token (`ryt1.<kindCode>.<salt>.<cipher>.<mac>`)
 * so raw coordinates never appear in public DOM or URLs.
 */
export function sealContactChannel(
  plaintext: string,
  kind: EncryptedChannelKind,
  saltOverride?: string,
): string {
  const clean = plaintext.trim();
  const kindCode = kindToCode(kind);
  const salt = saltOverride || fnv1aHash(`${kind}:${clean}:salt`).slice(0, 6).toLowerCase();

  const encoder = new TextEncoder();
  const inputBytes = encoder.encode(clean);
  const cipherBytes = new Uint8Array(inputBytes.length);

  for (let i = 0; i < inputBytes.length; i += 1) {
    cipherBytes[i] = inputBytes[i] ^ deriveKeystreamByte(i, kind, salt);
  }

  const cipher = toBase64Url(cipherBytes);
  const mac = fnv1aHash(`${RELAY_SECRET}|${kindCode}|${salt}|${cipher}`);
  return `ryt1.${kindCode}.${salt}.${cipher}.${mac}`;
}

/**
 * Verifies the integrity MAC and decodes a sealed relay token transiently in memory.
 * Returns null if tampered, malformed, or mismatched.
 */
export function unsealContactChannel(
  token: string,
): { kind: EncryptedChannelKind; value: string; fingerprint: string } | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.trim().split('.');
  if (parts.length !== 5 || parts[0] !== 'ryt1') return null;

  const [, kindCode, salt, cipher, mac] = parts;
  const kind = codeToKind(kindCode);
  if (!kind) return null;
  if (!salt || !cipher || !mac) return null;

  const expectedMac = fnv1aHash(`${RELAY_SECRET}|${kindCode}|${salt}|${cipher}`);
  if (mac !== expectedMac) return null;

  try {
    const cipherBytes = fromBase64Url(cipher);
    const plainBytes = new Uint8Array(cipherBytes.length);
    for (let i = 0; i < cipherBytes.length; i += 1) {
      plainBytes[i] = cipherBytes[i] ^ deriveKeystreamByte(i, kind, salt);
    }
    const decoder = new TextDecoder();
    const value = decoder.decode(plainBytes).trim();
    if (!value) return null;
    const prefix = fingerprintPrefix(kind);
    return {
      kind,
      value,
      fingerprint: `${prefix} · ${mac.slice(0, 4)}-${mac.slice(4, 8)}`,
    };
  } catch {
    return null;
  }
}

export function formatEncryptedFingerprint(token: string): string {
  const parts = token.trim().split('.');
  if (parts.length !== 5 || parts[0] !== 'ryt1') return 'ENC-CHANNEL';
  const prefix = fingerprintPrefix(parts[1]);
  const mac = parts[4];
  return `${prefix} · ${mac.slice(0, 4)}-${mac.slice(4, 8)}`;
}

export function buildEncryptedActionUri(
  token: string,
  options?: { subject?: string; message?: string },
): { kind: EncryptedChannelKind; uri: string } | null {
  const unsealed = unsealContactChannel(token);
  if (!unsealed) return null;

  if (unsealed.kind === 'email') {
    const query = options?.subject
      ? `?subject=${encodeURIComponent(options.subject)}`
      : '';
    return {
      kind: 'email',
      uri: `mailto:${unsealed.value}${query}`,
    };
  }

  const whatsappUri = convertContactToWhatsAppUrl(unsealed.value, {
    message: options?.message ?? DEFAULT_WHATSAPP_GREETING,
  });
  if (!whatsappUri) return null;

  return {
    kind: 'whatsapp',
    uri: whatsappUri,
  };
}

export function buildShareableEncryptedRelayUrl(origin: string, token: string): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  return `${cleanOrigin}/contact?relay=${encodeURIComponent(token)}`;
}

/**
 * Triggers the external WhatsApp channel (new tab) or OS email composer transiently
 * from an encrypted token on explicit user interaction, without placing mailto:
 * or private contact/group URLs in the rendered DOM.
 */
export function launchEncryptedChannel(
  token: string,
  options?: { subject?: string; message?: string },
): EncryptedChannelKind | null {
  const action = buildEncryptedActionUri(token, options);
  if (!action) return null;

  const anchor = document.createElement('a');
  anchor.href = action.uri;
  if (action.uri.startsWith('https://')) {
    anchor.target = '_blank';
  }
  anchor.rel = 'noopener noreferrer';
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  return action.kind;
}
