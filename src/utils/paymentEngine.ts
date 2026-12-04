export type PaymentRegion = 'india' | 'global' | 'digital_web3';

export type PaymentRailId =
  | 'upi_qr_intent'
  | 'india_cards'
  | 'india_netbanking_imps'
  | 'india_wallets_cbdc'
  | 'global_cards'
  | 'global_wallets'
  | 'global_wire'
  | 'crypto_onchain'
  | 'nft_settlement'
  | 'digital_voucher_virtual';

export type SupportedCurrency = 'INR' | 'USD' | 'EUR' | 'GBP';

export type CryptoNetwork = 'polygon' | 'ethereum' | 'base' | 'arbitrum' | 'solana' | 'bitcoin';

export interface PaymentRailSpec {
  id: PaymentRailId;
  region: PaymentRegion;
  label: string;
  shortLabel: string;
  regulatoryFramework: string;
  description: string;
  supportedInstruments: string[];
  recommendedCurrencies: SupportedCurrency[];
  feeBps: number; // Basis points (100 bps = 1%)
  gstApplicableInr: boolean;
  settlementSpeed: string;
}

export const PAYMENT_RAILS: readonly PaymentRailSpec[] = [
  // INDIA INFRASTRUCTURE (NPCI / RBI)
  {
    id: 'upi_qr_intent',
    region: 'india',
    label: 'UPI Dynamic QR & App Intent',
    shortLabel: 'UPI · NPCI',
    regulatoryFramework: 'NPCI Unified Payments Interface 2.0 · RBI',
    description:
      'Scan dynamic Bharat/NPCI QR or launch GPay, PhonePe, Paytm, BHIM, or CRED directly with 12-digit UTR verification.',
    supportedInstruments: ['GPay', 'PhonePe', 'Paytm', 'BHIM', 'CRED', 'Any UPI App'],
    recommendedCurrencies: ['INR'],
    feeBps: 0,
    gstApplicableInr: false,
    settlementSpeed: 'Instant (T+0)',
  },
  {
    id: 'india_cards',
    region: 'india',
    label: 'RuPay, Visa & Mastercard India',
    shortLabel: 'India Cards',
    regulatoryFramework: 'RBI Card-on-File Tokenization · 3DS2 / OTP',
    description:
      'Accept domestic RuPay Credit/Debit, RuPay UPI-linked cards, Visa India, Mastercard India, and virtual INR cards.',
    supportedInstruments: ['RuPay', 'Visa India', 'Mastercard India', 'Virtual Card'],
    recommendedCurrencies: ['INR'],
    feeBps: 200,
    gstApplicableInr: true,
    settlementSpeed: 'T+1 Business Day',
  },
  {
    id: 'india_netbanking_imps',
    region: 'india',
    label: 'NetBanking, IMPS, NEFT & RTGS',
    shortLabel: 'IMPS / Bank',
    regulatoryFramework: 'NPCI IMPS · RBI NEFT / RTGS Clearing',
    description:
      'Direct Indian bank portal clearing and instant IMPS/NEFT transfers across HDFC, ICICI, SBI, Axis, Kotak, and 50+ banks.',
    supportedInstruments: ['IMPS Instant', 'NEFT', 'RTGS', 'Retail & Corp NetBanking'],
    recommendedCurrencies: ['INR'],
    feeBps: 150,
    gstApplicableInr: true,
    settlementSpeed: 'Instant (IMPS) / Same Day',
  },
  {
    id: 'india_wallets_cbdc',
    region: 'india',
    label: 'Indian Wallets & Digital Rupee (e₹)',
    shortLabel: 'Wallets & e₹',
    regulatoryFramework: 'RBI PPI Framework & Digital Rupee (CBDC)',
    description:
      'Accept Paytm Wallet, PhonePe Wallet, Amazon Pay India, Mobikwik, and RBI Retail Digital Rupee (e₹-R) programmable tokens.',
    supportedInstruments: ['Digital Rupee (e₹)', 'Paytm Wallet', 'Amazon Pay', 'PhonePe Wallet'],
    recommendedCurrencies: ['INR'],
    feeBps: 150,
    gstApplicableInr: true,
    settlementSpeed: 'Instant (T+0 / T+1)',
  },

  // GLOBAL PAYMENT FRAMEWORK
  {
    id: 'global_cards',
    region: 'global',
    label: 'International Cards (3DS2 / PCI-DSS)',
    shortLabel: 'Global Cards',
    regulatoryFramework: 'PCI-DSS v4.0 · EMV 3-D Secure 2.2',
    description:
      'Cross-border Visa, Mastercard, American Express, and Diners Club checkout with automated multi-currency FX.',
    supportedInstruments: ['Visa Global', 'Mastercard Global', 'Amex', 'Multi-Currency Virtual'],
    recommendedCurrencies: ['USD', 'EUR', 'GBP', 'INR'],
    feeBps: 290,
    gstApplicableInr: false,
    settlementSpeed: 'T+2 Business Days',
  },
  {
    id: 'global_wallets',
    region: 'global',
    label: 'Apple Pay, Google Pay Global & PayPal',
    shortLabel: 'Global Wallets',
    regulatoryFramework: 'Tokenized Device Biometric & OAuth Checkout',
    description:
      'One-tap international biometric wallet settlement and PayPal cross-border buyer protection flow.',
    supportedInstruments: ['Apple Pay', 'Google Pay Global', 'PayPal', 'Link'],
    recommendedCurrencies: ['USD', 'EUR', 'GBP'],
    feeBps: 290,
    gstApplicableInr: false,
    settlementSpeed: 'Instant Auth · T+2',
  },
  {
    id: 'global_wire',
    region: 'global',
    label: 'International Wire (SWIFT / SEPA / ACH)',
    shortLabel: 'SWIFT / SEPA',
    regulatoryFramework: 'ISO 20022 Cross-Border Messaging · FEMA Compliance',
    description:
      'Enterprise studio retainer settlement via SWIFT MT103, European SEPA Instant, US ACH, or Wise transfer reference.',
    supportedInstruments: ['SWIFT Wire', 'SEPA Instant', 'US ACH', 'Wise Transfer'],
    recommendedCurrencies: ['USD', 'EUR', 'GBP', 'INR'],
    feeBps: 50,
    gstApplicableInr: false,
    settlementSpeed: '1–3 Business Days',
  },

  // CRYPTO, NFT, DIGITAL CODES & VIRTUAL
  {
    id: 'crypto_onchain',
    region: 'digital_web3',
    label: 'Crypto & Stablecoins (No-Wallet QR / On-Chain)',
    shortLabel: 'Crypto / Web3',
    regulatoryFramework: 'Multi-Chain Cryptographic Settlement Proof',
    description:
      'Accept USDC, USDT, ETH, POL, SOL, or BTC via scannable chain QR or direct wallet-less transfer with TxHash verification.',
    supportedInstruments: ['USDC', 'USDT', 'ETH', 'SOL', 'POL', 'BTC'],
    recommendedCurrencies: ['USD', 'INR', 'EUR', 'GBP'],
    feeBps: 0,
    gstApplicableInr: false,
    settlementSpeed: 'On-Chain Finality (Seconds–Minutes)',
  },
  {
    id: 'nft_settlement',
    region: 'digital_web3',
    label: 'NFT & Digital Collectible Settlement Pass',
    shortLabel: 'NFT Pass',
    regulatoryFramework: 'ERC-721 / ERC-1155 / SPL Token Ownership Proof',
    description:
      'Settle commissions or digital licensing using verified NFT passes, creator tokens, or collectible escrow receipts.',
    supportedInstruments: ['ERC-721', 'ERC-1155', 'Solana cNFT', 'Creator Pass'],
    recommendedCurrencies: ['USD', 'INR', 'EUR'],
    feeBps: 0,
    gstApplicableInr: false,
    settlementSpeed: 'On-Chain Attestation',
  },
  {
    id: 'digital_voucher_virtual',
    region: 'digital_web3',
    label: 'Prepaid Digital Codes & Virtual Cards',
    shortLabel: 'Codes & Virtual',
    regulatoryFramework: 'HMAC-Signed Studio Voucher & Virtual BIN Verification',
    description:
      'Redeem issued Ryt_Nao® settlement codes (RYT-PAY-XXXX-XXXX), virtual prepaid cards, or digital grant credits.',
    supportedInstruments: ['Studio Settlement Code', 'Virtual Prepaid Card', 'Grant Credit'],
    recommendedCurrencies: ['INR', 'USD', 'EUR', 'GBP'],
    feeBps: 0,
    gstApplicableInr: false,
    settlementSpeed: 'Instant Verification',
  },
] as const;

export const CURRENCY_META: Record<
  SupportedCurrency,
  { symbol: string; label: string; inrRate: number; minMajor: number; maxMajor: number }
> = {
  INR: { symbol: '₹', label: 'Indian Rupee (INR)', inrRate: 1, minMajor: 100, maxMajor: 2500000 },
  USD: { symbol: '$', label: 'US Dollar (USD)', inrRate: 84.5, minMajor: 5, maxMajor: 50000 },
  EUR: { symbol: '€', label: 'Euro (EUR)', inrRate: 91.2, minMajor: 5, maxMajor: 50000 },
  GBP: { symbol: '£', label: 'British Pound (GBP)', inrRate: 107.4, minMajor: 5, maxMajor: 40000 },
};

export const CRYPTO_NETWORK_LABELS: Record<
  CryptoNetwork,
  { name: string; nativeSymbol: string; uriScheme: string; sampleHashHint: string }
> = {
  polygon: {
    name: 'Polygon PoS (USDC / POL)',
    nativeSymbol: 'USDC / POL',
    uriScheme: 'ethereum',
    sampleHashHint: '0x + 64 hex characters',
  },
  ethereum: {
    name: 'Ethereum Mainnet (ETH / USDC / USDT)',
    nativeSymbol: 'ETH / USDC',
    uriScheme: 'ethereum',
    sampleHashHint: '0x + 64 hex characters',
  },
  base: {
    name: 'Base L2 (USDC / ETH)',
    nativeSymbol: 'USDC / ETH',
    uriScheme: 'ethereum',
    sampleHashHint: '0x + 64 hex characters',
  },
  arbitrum: {
    name: 'Arbitrum One (USDC / ETH)',
    nativeSymbol: 'USDC / ETH',
    uriScheme: 'ethereum',
    sampleHashHint: '0x + 64 hex characters',
  },
  solana: {
    name: 'Solana (SOL / USDC-SPL)',
    nativeSymbol: 'SOL / USDC',
    uriScheme: 'solana',
    sampleHashHint: '43–88 Base58 signature chars',
  },
  bitcoin: {
    name: 'Bitcoin (BTC)',
    nativeSymbol: 'BTC',
    uriScheme: 'bitcoin',
    sampleHashHint: '64 hex transaction ID',
  },
};

export interface FeeBreakdown {
  currency: SupportedCurrency;
  railId: PaymentRailId;
  baseMinor: number;
  gatewayFeeMinor: number;
  gstOnFeeMinor: number;
  totalPayableMinor: number;
  baseMajor: number;
  gatewayFeeMajor: number;
  gstOnFeeMajor: number;
  totalPayableMajor: number;
  inrEquivalentMajor: number;
  fxRateToInr: number;
}

export function getPaymentRailById(railId: string): PaymentRailSpec | undefined {
  return PAYMENT_RAILS.find((r) => r.id === railId);
}

/**
 * Deterministic integer minor-unit breakdown (paise/cents) avoiding floating point drift.
 */
export function calculatePaymentBreakdown(
  amountMajor: number,
  currency: SupportedCurrency,
  railId: PaymentRailId,
): FeeBreakdown {
  if (!Number.isFinite(amountMajor) || amountMajor <= 0) {
    throw new Error('Payment amount must be a positive number.');
  }
  const rail = getPaymentRailById(railId);
  if (!rail) {
    throw new Error(`Unsupported payment rail: ${railId}`);
  }
  const meta = CURRENCY_META[currency];
  if (!meta) {
    throw new Error(`Unsupported currency: ${currency}`);
  }
  if (amountMajor < meta.minMajor || amountMajor > meta.maxMajor) {
    throw new Error(
      `Amount for ${currency} must be between ${meta.symbol}${meta.minMajor} and ${meta.symbol}${meta.maxMajor.toLocaleString()}.`,
    );
  }

  const baseMinor = Math.round(amountMajor * 100);
  const gatewayFeeMinor = Math.round((baseMinor * rail.feeBps) / 10000);
  // 18% GST applies to domestic Indian payment processing fees when fee > 0
  const gstOnFeeMinor = rail.gstApplicableInr ? Math.round((gatewayFeeMinor * 18) / 100) : 0;
  const totalPayableMinor = baseMinor + gatewayFeeMinor + gstOnFeeMinor;

  const totalPayableMajor = Number((totalPayableMinor / 100).toFixed(2));
  const inrEquivalentMajor = Number((totalPayableMajor * meta.inrRate).toFixed(2));

  return {
    currency,
    railId,
    baseMinor,
    gatewayFeeMinor,
    gstOnFeeMinor,
    totalPayableMinor,
    baseMajor: Number((baseMinor / 100).toFixed(2)),
    gatewayFeeMajor: Number((gatewayFeeMinor / 100).toFixed(2)),
    gstOnFeeMajor: Number((gstOnFeeMinor / 100).toFixed(2)),
    totalPayableMajor,
    inrEquivalentMajor,
    fxRateToInr: meta.inrRate,
  };
}

/**
 * Validates NPCI UPI ID / Virtual Payment Address (e.g. name@okaxis, business@icici).
 */
export function validateUpiVpa(vpa: string): boolean {
  const clean = vpa.trim();
  return /^[a-zA-Z0-9.\-_]{2,64}@[a-zA-Z0-9]{2,32}$/.test(clean);
}

/**
 * Validates 12-digit NPCI UTR / RRN reference number.
 */
export function validateUpiUtr(utr: string): boolean {
  return /^\d{12}$/.test(utr.trim());
}

/**
 * Standard Luhn mod-10 check for RuPay / Visa / Mastercard / Amex / Virtual Cards.
 */
export function validateLuhn(rawPan: string): boolean {
  const digits = rawPan.replace(/[\s-]/g, '');
  if (!/^\d{13,19}$/.test(digits)) return false;

  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let d = Number(digits[i]);
    if (shouldDouble) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

export type CardNetwork = 'RuPay' | 'Visa' | 'Mastercard' | 'Amex' | 'Virtual';

export function detectCardNetwork(rawPan: string): CardNetwork {
  const digits = rawPan.replace(/[\s-]/g, '');
  if (/^(60|65|81|82|508)/.test(digits)) return 'RuPay';
  if (/^4/.test(digits)) return 'Visa';
  if (/^(5[1-5]|2[2-7])/.test(digits)) return 'Mastercard';
  if (/^3[47]/.test(digits)) return 'Amex';
  return 'Virtual';
}

export function validateCryptoTxHash(hash: string, network: CryptoNetwork): boolean {
  const clean = hash.trim();
  if (network === 'solana') {
    return /^[1-9A-HJ-NP-Za-km-z]{43,88}$/.test(clean);
  }
  if (network === 'bitcoin') {
    return /^[a-fA-F0-9]{64}$/.test(clean);
  }
  // EVM chains: ethereum, polygon, base, arbitrum
  return /^0x[a-fA-F0-9]{64}$/.test(clean);
}

export function validateNftContractAndToken(contract: string, tokenId: string): boolean {
  const c = contract.trim();
  const t = tokenId.trim();
  const validEvm = /^0x[a-fA-F0-9]{40}$/.test(c);
  const validSolMint = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(c);
  const validToken = /^[a-zA-Z0-9_\-]{1,64}$/.test(t);
  return (validEvm || validSolMint) && validToken;
}

export function validateDigitalVoucherCode(code: string): boolean {
  const clean = code.trim().toUpperCase();
  return /^RYT-PAY-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(clean);
}

/**
 * Generates an NPCI Unified Payments Interface deep-link URI.
 */
export function buildNpciUpiUri(params: {
  vpa: string;
  payeeName: string;
  txnRef: string;
  note: string;
  amountInr: number;
}): string {
  const query = new URLSearchParams({
    pa: params.vpa.trim(),
    pn: params.payeeName.trim().slice(0, 48),
    tr: params.txnRef.trim().slice(0, 35),
    tn: params.note.trim().slice(0, 50),
    am: params.amountInr.toFixed(2),
    cu: 'INR',
  });
  return `upi://pay?${query.toString()}`;
}

export function formatCurrencyAmount(amount: number, currency: SupportedCurrency): string {
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(amount);
}
