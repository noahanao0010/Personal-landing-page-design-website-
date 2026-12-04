import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildNpciUpiUri,
  calculatePaymentBreakdown,
  detectCardNetwork,
  PAYMENT_RAILS,
  validateCryptoTxHash,
  validateDigitalVoucherCode,
  validateLuhn,
  validateNftContractAndToken,
  validateUpiUtr,
  validateUpiVpa,
} from './paymentEngine';

test('PAYMENT_RAILS covers India, Global, and Crypto/NFT/Digital categories', () => {
  const regions = new Set(PAYMENT_RAILS.map((r) => r.region));
  assert.equal(regions.has('india'), true);
  assert.equal(regions.has('global'), true);
  assert.equal(regions.has('digital_web3'), true);
  assert.ok(PAYMENT_RAILS.some((r) => r.id === 'upi_qr_intent'));
  assert.ok(PAYMENT_RAILS.some((r) => r.id === 'global_cards'));
  assert.ok(PAYMENT_RAILS.some((r) => r.id === 'crypto_onchain'));
  assert.ok(PAYMENT_RAILS.some((r) => r.id === 'nft_settlement'));
  assert.ok(PAYMENT_RAILS.some((r) => r.id === 'digital_voucher_virtual'));
});

test('calculatePaymentBreakdown computes 0% UPI fee and accurate India Cards + 18% GST math', () => {
  const upi = calculatePaymentBreakdown(10000, 'INR', 'upi_qr_intent');
  assert.equal(upi.baseMinor, 1000000);
  assert.equal(upi.gatewayFeeMinor, 0);
  assert.equal(upi.gstOnFeeMinor, 0);
  assert.equal(upi.totalPayableMajor, 10000);

  const indiaCard = calculatePaymentBreakdown(10000, 'INR', 'india_cards');
  // 2% of 10000 = 200 INR; 18% GST on 200 = 36 INR => total 10236 INR
  assert.equal(indiaCard.gatewayFeeMajor, 200);
  assert.equal(indiaCard.gstOnFeeMajor, 36);
  assert.equal(indiaCard.totalPayableMajor, 10236);

  assert.throws(() => calculatePaymentBreakdown(-50, 'INR', 'upi_qr_intent'));
  assert.throws(() => calculatePaymentBreakdown(10, 'INR', 'upi_qr_intent')); // Below INR minimum 100
});

test('UPI VPA, 12-digit UTR, and NPCI URI builder follow standards', () => {
  assert.equal(validateUpiVpa('rytnao.studio@okaxis'), true);
  assert.equal(validateUpiVpa('invalid-vpa'), false);
  assert.equal(validateUpiUtr('412345678901'), true);
  assert.equal(validateUpiUtr('412345'), false);

  const uri = buildNpciUpiUri({
    vpa: 'rytnao@okicici',
    payeeName: 'Ryt_Nao Studio',
    txnRef: 'pay-abc123',
    note: 'Web Commission',
    amountInr: 15000,
  });
  assert.ok(uri.startsWith('upi://pay?'));
  assert.ok(uri.includes('pa=rytnao%40okicici'));
  assert.ok(uri.includes('am=15000.00'));
  assert.ok(uri.includes('cu=INR'));
});

test('Luhn validation and network detection identify RuPay, Visa, Mastercard, and reject tampered PANs', () => {
  assert.equal(validateLuhn('4242424242424242'), true);
  assert.equal(validateLuhn('4242424242424243'), false);
  assert.equal(validateLuhn('6070940000000009'), true);
  assert.equal(detectCardNetwork('6070940000000009'), 'RuPay');
  assert.equal(detectCardNetwork('4242424242424242'), 'Visa');
  assert.equal(detectCardNetwork('5500000000000004'), 'Mastercard');
});

test('Crypto TxHash, NFT contract/token, and studio voucher validators enforce strict formats', () => {
  assert.equal(validateCryptoTxHash(`0x${'a'.repeat(64)}`, 'polygon'), true);
  assert.equal(validateCryptoTxHash('0x1234', 'polygon'), false);
  assert.equal(
    validateNftContractAndToken('0x1234567890abcdef1234567890abcdef12345678', '42'),
    true,
  );
  assert.equal(validateDigitalVoucherCode('RYT-PAY-2026-AB9X'), true);
  assert.equal(validateDigitalVoucherCode('BAD-CODE'), false);
});
