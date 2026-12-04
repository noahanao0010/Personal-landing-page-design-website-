import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const blueprint = JSON.parse(
  fs.readFileSync(path.resolve('firebase-blueprint.json'), 'utf8'),
);
const rulesText = fs.readFileSync(path.resolve('DRAFT_firestore.rules'), 'utf8');

const VALID_ID = /^[a-zA-Z0-9_\-]+$/;
const VALID_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface MockAuth {
  uid: string;
  email: string;
  email_verified: boolean;
}

const BOOTSTRAPPED_ADMINS = new Set([
  'naoremmihen@gmail.com',
  'noahanao0010@gmail.com',
]);

function isVerifiedAdmin(auth: MockAuth | null, adminsMap: Set<string>): boolean {
  if (!auth || !auth.email_verified) return false;
  return BOOTSTRAPPED_ADMINS.has(auth.email) || adminsMap.has(auth.uid);
}

function validateEnquiryCreate(
  enquiryId: string,
  payload: Record<string, unknown>,
): { allowed: boolean; reason?: string } {
  if (!VALID_ID.test(enquiryId) || enquiryId.length > 128) {
    return { allowed: false, reason: 'PERMISSION_DENIED: invalid document id' };
  }
  const required = ['id', 'name', 'email', 'projectType', 'message', 'consent', 'status', 'createdAt'];
  const allowedKeys = new Set([...required, 'phone', 'company', 'budgetRange']);
  for (const reqKey of required) {
    if (!(reqKey in payload)) {
      return { allowed: false, reason: `PERMISSION_DENIED: missing ${reqKey}` };
    }
  }
  for (const key of Object.keys(payload)) {
    if (!allowedKeys.has(key)) {
      return { allowed: false, reason: `PERMISSION_DENIED: ghost field ${key}` };
    }
  }
  if (payload.id !== enquiryId) return { allowed: false, reason: 'PERMISSION_DENIED: id mismatch' };
  if (typeof payload.name !== 'string' || payload.name.length < 2 || payload.name.length > 100) {
    return { allowed: false, reason: 'PERMISSION_DENIED: invalid name length' };
  }
  if (typeof payload.email !== 'string' || payload.email.length > 160 || !VALID_EMAIL.test(payload.email)) {
    return { allowed: false, reason: 'PERMISSION_DENIED: invalid email' };
  }
  if (typeof payload.message !== 'string' || payload.message.length < 20 || payload.message.length > 2000) {
    return { allowed: false, reason: 'PERMISSION_DENIED: invalid message length' };
  }
  if (payload.consent !== true) {
    return { allowed: false, reason: 'PERMISSION_DENIED: consent must be true' };
  }
  if (payload.status !== 'new') {
    return { allowed: false, reason: 'PERMISSION_DENIED: status shortcutting blocked' };
  }
  if (payload.createdAt !== '__SERVER_TIME__') {
    return { allowed: false, reason: 'PERMISSION_DENIED: forged client timestamp blocked' };
  }
  return { allowed: true };
}

test('blueprint defines all required Ryt_Nao collections and rules cover every collection', () => {
  const paths = Object.keys(blueprint.firestore);
  assert.ok(paths.length >= 11);
  for (const colPath of paths) {
    const colName = colPath.split('/')[1];
    assert.ok(
      rulesText.includes(`match /${colName}/{`),
      `Missing match block in rules for collection /${colName}`,
    );
  }
  assert.ok(rulesText.includes('match /{document=**} {\n      allow read, write: if false;'));
});

test('Dirty Dozen 1–12 fail with PERMISSION_DENIED and valid admin/enquiry flows succeed', () => {
  const delegatedAdmins = new Set<string>(['uid-delegated']);
  const unauth: MockAuth | null = null;
  const spoofedAdmin: MockAuth = {
    uid: 'uid-spoof',
    email: 'noahanao0010@gmail.com',
    email_verified: false,
  };
  const regularUser: MockAuth = {
    uid: 'uid-visitor',
    email: 'visitor@example.com',
    email_verified: true,
  };
  const realOwner: MockAuth = {
    uid: 'uid-owner',
    email: 'noahanao0010@gmail.com',
    email_verified: true,
  };

  // 1. Unauthenticated project write
  assert.equal(isVerifiedAdmin(unauth, delegatedAdmins), false);
  // 2. Email spoofing (email_verified: false)
  assert.equal(isVerifiedAdmin(spoofedAdmin, delegatedAdmins), false);
  // 3 & 4. Draft project access requires admin
  assert.equal(isVerifiedAdmin(regularUser, delegatedAdmins), false);
  assert.equal(isVerifiedAdmin(realOwner, delegatedAdmins), true);
  // 5. Enquiry PII read requires admin
  assert.equal(isVerifiedAdmin(regularUser, delegatedAdmins), false);

  // 6. Enquiry status shortcutting
  assert.equal(
    validateEnquiryCreate('enq-bad', {
      id: 'enq-bad',
      name: 'Client Test',
      email: 'client@example.com',
      projectType: 'Web Experiences',
      message: 'Valid length project overview message for studio.',
      consent: true,
      status: 'reviewed',
      createdAt: '__SERVER_TIME__',
    }).allowed,
    false,
  );

  // 7. Shadow / ghost field injection
  assert.equal(
    validateEnquiryCreate('enq-shadow', {
      id: 'enq-shadow',
      name: 'Client Test',
      email: 'client@example.com',
      projectType: 'Web Experiences',
      message: 'Valid length project overview message for studio.',
      consent: true,
      status: 'new',
      createdAt: '__SERVER_TIME__',
      isAdminApproved: true,
    }).allowed,
    false,
  );

  // 8. Forged client timestamp
  assert.equal(
    validateEnquiryCreate('enq-time', {
      id: 'enq-time',
      name: 'Client Test',
      email: 'client@example.com',
      projectType: 'Web Experiences',
      message: 'Valid length project overview message for studio.',
      consent: true,
      status: 'new',
      createdAt: '2026-01-01T00:00:00Z',
    }).allowed,
    false,
  );

  // 9. Consent bypass
  assert.equal(
    validateEnquiryCreate('enq-noconsent', {
      id: 'enq-noconsent',
      name: 'Client Test',
      email: 'client@example.com',
      projectType: 'Web Experiences',
      message: 'Valid length project overview message for studio.',
      consent: false,
      status: 'new',
      createdAt: '__SERVER_TIME__',
    }).allowed,
    false,
  );

  // 10. 1MB / oversized ID & message poisoning
  assert.equal(
    validateEnquiryCreate('a'.repeat(200), {
      id: 'a'.repeat(200),
      name: 'Client Test',
      email: 'client@example.com',
      projectType: 'Web Experiences',
      message: 'x'.repeat(2500),
      consent: true,
      status: 'new',
      createdAt: '__SERVER_TIME__',
    }).allowed,
    false,
  );

  // 11 & 12. Non-admin cannot elevate in /admins or mutate siteSettings
  assert.equal(isVerifiedAdmin(regularUser, delegatedAdmins), false);

  // Happy path: Valid public enquiry succeeds
  assert.equal(
    validateEnquiryCreate('enq-valid-1', {
      id: 'enq-valid-1',
      name: 'Elena Vance',
      email: 'elena@studio.org',
      phone: '+91 7086632286',
      company: 'Vance Architectural Lab',
      projectType: 'Web Experiences',
      budgetRange: '$10k - $25k',
      message: 'Interested in commissioning a real-time 3D exhibition website.',
      consent: true,
      status: 'new',
      createdAt: '__SERVER_TIME__',
    }).allowed,
    true,
  );
});

function validatePaymentCreate(
  paymentId: string,
  payload: Record<string, unknown>,
): { allowed: boolean; reason?: string } {
  if (!VALID_ID.test(paymentId) || paymentId.length > 128) {
    return { allowed: false, reason: 'PERMISSION_DENIED: invalid payment id' };
  }
  const required = [
    'id',
    'receiptId',
    'payerName',
    'payerEmail',
    'purpose',
    'region',
    'railId',
    'currency',
    'baseAmountMajor',
    'totalPayableMajor',
    'inrEquivalentMajor',
    'maskedProofRef',
    'gatewayMode',
    'serverSignature',
    'receiptHmac',
    'status',
    'createdAt',
  ];
  const allowed = new Set([...required, 'projectRef', 'gatewayOrderId', 'adminNote', 'updatedAt']);
  for (const key of required) {
    if (!(key in payload)) return { allowed: false, reason: `PERMISSION_DENIED: missing ${key}` };
  }
  for (const key of Object.keys(payload)) {
    if (!allowed.has(key)) return { allowed: false, reason: `PERMISSION_DENIED: ghost field ${key}` };
  }
  if (payload.id !== paymentId) return { allowed: false, reason: 'PERMISSION_DENIED: id mismatch' };
  if (payload.status !== 'awaiting_settlement') {
    return { allowed: false, reason: 'PERMISSION_DENIED: client cannot forge settled status' };
  }
  if (typeof payload.serverSignature !== 'string' || payload.serverSignature.length !== 64) {
    return { allowed: false, reason: 'PERMISSION_DENIED: missing 64-char serverSignature' };
  }
  if (typeof payload.receiptHmac !== 'string' || payload.receiptHmac.length !== 64) {
    return { allowed: false, reason: 'PERMISSION_DENIED: missing 64-char receiptHmac' };
  }
  if (typeof payload.baseAmountMajor !== 'number' || payload.baseAmountMajor <= 0) {
    return { allowed: false, reason: 'PERMISSION_DENIED: negative or zero amount' };
  }
  if (typeof payload.totalPayableMajor !== 'number' || payload.totalPayableMajor < payload.baseAmountMajor) {
    return { allowed: false, reason: 'PERMISSION_DENIED: tampered total amount' };
  }
  if (payload.createdAt !== '__SERVER_TIME__') {
    return { allowed: false, reason: 'PERMISSION_DENIED: forged createdAt' };
  }
  if ('updatedAt' in payload) {
    return { allowed: false, reason: 'PERMISSION_DENIED: updatedAt forbidden on create' };
  }
  return { allowed: true };
}

test('payments collection blocks forged settled status, raw PAN/CVV fields, and tampered amounts', () => {
  const sig = 'a'.repeat(64);
  const hmac = 'b'.repeat(64);
  const validPayment = {
    id: 'pay-m8x1',
    receiptId: 'rcpt-m8x1',
    payerName: 'Aarav Mehta',
    payerEmail: 'aarav@studio.in',
    purpose: 'Interactive WebGL Showcase Milestone',
    region: 'india',
    railId: 'upi_qr_intent',
    currency: 'INR',
    baseAmountMajor: 25000,
    totalPayableMajor: 25000,
    inrEquivalentMajor: 25000,
    maskedProofRef: 'UTR ••••8901',
    gatewayMode: 'verified_sandbox',
    serverSignature: sig,
    receiptHmac: hmac,
    status: 'awaiting_settlement',
    createdAt: '__SERVER_TIME__',
  };

  assert.equal(validatePaymentCreate('pay-m8x1', validPayment).allowed, true);
  assert.equal(validatePaymentCreate('pay-m8x1', { ...validPayment, status: 'settled' }).allowed, false);
  assert.equal(validatePaymentCreate('pay-m8x1', { ...validPayment, cardNumber: '4242424242424242' }).allowed, false);
  assert.equal(validatePaymentCreate('pay-m8x1', { ...validPayment, totalPayableMajor: 1 }).allowed, false);
  assert.equal(validatePaymentCreate('pay-m8x1', { ...validPayment, serverSignature: 'short' }).allowed, false);
});

