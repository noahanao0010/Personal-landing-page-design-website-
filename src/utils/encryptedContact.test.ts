import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildEncryptedActionUri,
  buildShareableEncryptedRelayUrl,
  convertContactToWhatsAppUrl,
  formatEncryptedFingerprint,
  isOfficialWhatsAppUrl,
  resolveStudioWhatsAppTarget,
  sealContactChannel,
  unsealContactChannel,
} from './encryptedContact.ts';

test('sealContactChannel produces opaque token without leaking raw email, phone, or group link', () => {
  const email = 'noahanao0010@gmail.com';
  const phone = '+91 7086632286';
  const groupUrl = 'https://chat.whatsapp.com/RytNaoGroupInviteCode01';

  const emailToken = sealContactChannel(email, 'email');
  const waToken = sealContactChannel(phone, 'whatsapp');
  const groupToken = sealContactChannel(groupUrl, 'whatsapp');

  assert.equal(emailToken.includes('noahanao'), false);
  assert.equal(emailToken.includes('@'), false);
  assert.equal(waToken.includes('7086632286'), false);
  assert.equal(groupToken.includes('chat.whatsapp.com'), false);
  assert.match(emailToken, /^ryt1\.m\./);
  assert.match(waToken, /^ryt1\.w\./);

  const decodedEmail = unsealContactChannel(emailToken);
  const decodedWa = unsealContactChannel(waToken);
  assert.equal(decodedEmail?.value, email);
  assert.equal(decodedEmail?.kind, 'email');
  assert.equal(decodedWa?.value, phone);
  assert.equal(decodedWa?.kind, 'whatsapp');
});

test('convertContactToWhatsAppUrl converts local/E.164 numbers and allows official WhatsApp Group/Channel URLs', () => {
  assert.equal(
    convertContactToWhatsAppUrl('+91 7086632286'),
    'https://wa.me/917086632286',
  );
  assert.equal(
    convertContactToWhatsAppUrl('7086632286'),
    'https://wa.me/917086632286',
  );
  assert.equal(
    convertContactToWhatsAppUrl('07086632286'),
    'https://wa.me/917086632286',
  );
  assert.equal(
    convertContactToWhatsAppUrl('https://chat.whatsapp.com/InviteXYZ123'),
    'https://chat.whatsapp.com/InviteXYZ123',
  );
  assert.equal(
    convertContactToWhatsAppUrl('https://whatsapp.com/channel/0029VaChannelId'),
    'https://whatsapp.com/channel/0029VaChannelId',
  );

  // Security: rejects untrusted schemes or external domains
  assert.equal(convertContactToWhatsAppUrl('javascript:alert(1)'), null);
  assert.equal(convertContactToWhatsAppUrl('https://evil.example.com/chat'), null);
  assert.equal(isOfficialWhatsAppUrl('http://chat.whatsapp.com/Insecure'), false);
  assert.equal(isOfficialWhatsAppUrl('https://whatsapp.com/channel/0029VaTest'), true);
});

test('unsealContactChannel rejects tampered tokens and buildEncryptedActionUri routes phone & whatsapp to WhatsApp URLs', () => {
  const emailToken = sealContactChannel('studio@rytnao.example', 'email');
  const tampered = `${emailToken.slice(0, -2)}ZZ`;
  assert.equal(unsealContactChannel(tampered), null);
  assert.equal(unsealContactChannel('not-a-valid-token'), null);

  const mailAction = buildEncryptedActionUri(emailToken, { subject: 'Follow-up (enq-123)' });
  assert.equal(mailAction?.kind, 'email');
  assert.equal(
    mailAction?.uri,
    'mailto:studio@rytnao.example?subject=Follow-up%20(enq-123)',
  );

  const waToken = sealContactChannel('+91 7086632286', 'whatsapp');
  const waAction = buildEncryptedActionUri(waToken, { message: '' });
  assert.equal(waAction?.kind, 'whatsapp');
  assert.equal(waAction?.uri, 'https://wa.me/917086632286');

  // Legacy 'phone' token also seamlessly resolves to direct WhatsApp link
  const legacyPhoneToken = sealContactChannel('+91 7086632286', 'phone');
  const legacyAction = buildEncryptedActionUri(legacyPhoneToken, { message: '' });
  assert.equal(legacyAction?.kind, 'whatsapp');
  assert.equal(legacyAction?.uri, 'https://wa.me/917086632286');

  // Group URL override resolves directly when present
  const activeTarget = resolveStudioWhatsAppTarget(
    '+91 7086632286',
    'https://chat.whatsapp.com/RytNaoChannelInvite',
  );
  assert.equal(activeTarget, 'https://chat.whatsapp.com/RytNaoChannelInvite');
});

test('formatEncryptedFingerprint and buildShareableEncryptedRelayUrl mask plaintext', () => {
  const emailToken = sealContactChannel('secret@domain.com', 'email');
  const waToken = sealContactChannel('+91 7086632286', 'whatsapp');

  assert.match(formatEncryptedFingerprint(emailToken), /^ENC-MAIL · [0-9A-F]{4}-[0-9A-F]{4}$/);
  assert.match(formatEncryptedFingerprint(waToken), /^ENC-WA · [0-9A-F]{4}-[0-9A-F]{4}$/);

  const shareUrl = buildShareableEncryptedRelayUrl('https://rytnao.studio', waToken);
  assert.ok(shareUrl.startsWith('https://rytnao.studio/contact?relay=ryt1.w.'));
  assert.equal(shareUrl.includes('7086632286'), false);
});
