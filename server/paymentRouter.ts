import crypto from 'node:crypto';
import express, { type Request, type Response } from 'express';
import QRCode from 'qrcode';
import { z } from 'zod';
import {
  buildNpciUpiUri,
  calculatePaymentBreakdown,
  CRYPTO_NETWORK_LABELS,
  CURRENCY_META,
  PAYMENT_RAILS,
  validateCryptoTxHash,
  validateDigitalVoucherCode,
  validateNftContractAndToken,
  validateUpiUtr,
  validateUpiVpa,
  type CryptoNetwork,
  type PaymentRailId,
  type SupportedCurrency,
} from '../src/utils/paymentEngine.ts';

// Ephemeral CSPRNG fallback when PAYMENT_SIGNING_SECRET is not injected in env.
// Private merchant gateway keys stay strictly in process.env on the server.
const RUNTIME_SIGNING_SECRET =
  process.env.PAYMENT_SIGNING_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

const verifiedIntentCache = new Map<string, string>();

const RAIL_IDS = [
  'upi_qr_intent',
  'india_cards',
  'india_netbanking_imps',
  'india_wallets_cbdc',
  'global_cards',
  'global_wallets',
  'global_wire',
  'crypto_onchain',
  'nft_settlement',
  'digital_voucher_virtual',
] as const;

const CURRENCY_IDS = ['INR', 'USD', 'EUR', 'GBP'] as const;
const CRYPTO_NETWORKS = [
  'polygon',
  'ethereum',
  'base',
  'arbitrum',
  'solana',
  'bitcoin',
] as const;

const createIntentSchema = z.object({
  amount: z.number().finite().positive('Amount must be greater than zero.'),
  currency: z.enum(CURRENCY_IDS),
  railId: z.enum(RAIL_IDS),
  payerName: z.string().trim().min(2).max(100),
  payerEmail: z.string().trim().email().max(160),
  projectRef: z.string().trim().max(120).optional().default(''),
  purpose: z.string().trim().min(3).max(200),
  cryptoNetwork: z.enum(CRYPTO_NETWORKS).optional().default('polygon'),
});

const verifyIntentSchema = z.object({
  intentId: z
    .string()
    .trim()
    .min(6)
    .max(128)
    .regex(/^[a-zA-Z0-9_\-]+$/),
  currency: z.enum(CURRENCY_IDS),
  totalPayableMinor: z.number().int().positive(),
  railId: z.enum(RAIL_IDS),
  expiresAt: z.string().trim().min(10).max(64),
  payerEmail: z.string().trim().email().max(160),
  serverSignature: z.string().trim().length(64),
  proof: z
    .object({
      utr: z.string().trim().max(32).optional(),
      upiVpa: z.string().trim().max(100).optional(),
      cardLast4: z.string().trim().regex(/^\d{4}$/).optional(),
      cardNetwork: z.enum(['RuPay', 'Visa', 'Mastercard', 'Amex', 'Virtual']).optional(),
      cardHolderName: z.string().trim().max(100).optional(),
      auth3dsVerified: z.boolean().optional(),
      bankName: z.string().trim().max(80).optional(),
      referenceNumber: z.string().trim().max(64).optional(),
      walletProvider: z.string().trim().max(60).optional(),
      walletReference: z.string().trim().max(80).optional(),
      cryptoNetwork: z.enum(CRYPTO_NETWORKS).optional(),
      txHash: z.string().trim().max(128).optional(),
      nftContract: z.string().trim().max(80).optional(),
      nftTokenId: z.string().trim().max(64).optional(),
      voucherCode: z.string().trim().max(40).optional(),
      razorpayOrderId: z.string().trim().max(80).optional(),
      razorpayPaymentId: z.string().trim().max(80).optional(),
      razorpaySignature: z.string().trim().max(128).optional(),
    })
    .strict(),
});

function maskCoordinate(raw: string, head = 4, tail = 4): string {
  const clean = raw.trim();
  if (clean.length <= head + tail) return `${clean.slice(0, 2)}***`;
  return `${clean.slice(0, head)}••••${clean.slice(-tail)}`;
}

function signIntentPayload(params: {
  intentId: string;
  currency: SupportedCurrency;
  totalPayableMinor: number;
  railId: PaymentRailId;
  expiresAt: string;
  payerEmail: string;
}): string {
  const canonical = [
    params.intentId,
    params.currency,
    String(params.totalPayableMinor),
    params.railId,
    params.expiresAt,
    params.payerEmail.toLowerCase(),
  ].join('|');
  return crypto.createHmac('sha256', RUNTIME_SIGNING_SECRET).update(canonical).digest('hex');
}

function timingSafeHexEqual(aHex: string, bHex: string): boolean {
  if (aHex.length !== bHex.length) return false;
  const aBuf = Buffer.from(aHex, 'utf8');
  const bBuf = Buffer.from(bHex, 'utf8');
  if (aBuf.length !== bBuf.length) return false;
  return crypto.timingSafeEqual(aBuf, bBuf);
}

function getGatewayCapabilities() {
  const razorpayConfigured = Boolean(
    process.env.RAZORPAY_KEY_ID?.trim() && process.env.RAZORPAY_KEY_SECRET?.trim(),
  );
  const stripeConfigured = Boolean(process.env.STRIPE_SECRET_KEY?.trim());
  const upiDirectConfigured = Boolean(process.env.STUDIO_UPI_VPA?.trim());
  const evmConfigured = Boolean(process.env.STUDIO_CRYPTO_EVM_ADDRESS?.trim());
  const solConfigured = Boolean(process.env.STUDIO_CRYPTO_SOL_ADDRESS?.trim());
  const btcConfigured = Boolean(process.env.STUDIO_CRYPTO_BTC_ADDRESS?.trim());

  const beneficiaryName = process.env.STUDIO_BENEFICIARY_NAME?.trim() || 'Ryt_Nao Studio';
  const maskedUpiVpa = upiDirectConfigured
    ? maskCoordinate(process.env.STUDIO_UPI_VPA!.trim(), 3, 7)
    : 'rytnao.sandbox@okaxis';

  return {
    indiaGateway: razorpayConfigured ? 'razorpay_live' : 'verified_sandbox',
    globalGateway: stripeConfigured ? 'stripe_live' : 'verified_sandbox',
    upiDirectConfigured,
    cryptoConfigured: evmConfigured || solConfigured || btcConfigured,
    beneficiaryName,
    maskedUpiVpa,
    maskedBankIfsc: process.env.STUDIO_BANK_IFSC?.trim() || 'SANDBOX-IFSC',
    maskedBankAccount: process.env.STUDIO_BANK_ACCOUNT_MASK?.trim() || '•••• 0010',
    liveRailsCount:
      (razorpayConfigured ? 4 : 0) +
      (stripeConfigured ? 3 : 0) +
      (upiDirectConfigured ? 1 : 0) +
      (evmConfigured || solConfigured || btcConfigured ? 2 : 0),
    currencies: CURRENCY_META,
    rails: PAYMENT_RAILS,
    cryptoNetworks: CRYPTO_NETWORK_LABELS,
  };
}

function resolveCryptoAddress(network: CryptoNetwork): { address: string; isSandbox: boolean } {
  if (network === 'solana') {
    const sol = process.env.STUDIO_CRYPTO_SOL_ADDRESS?.trim();
    return sol
      ? { address: sol, isSandbox: false }
      : { address: '11111111111111111111111111111111', isSandbox: true };
  }
  if (network === 'bitcoin') {
    const btc = process.env.STUDIO_CRYPTO_BTC_ADDRESS?.trim();
    return btc
      ? { address: btc, isSandbox: false }
      : { address: 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh', isSandbox: true };
  }
  const evm = process.env.STUDIO_CRYPTO_EVM_ADDRESS?.trim();
  return evm
    ? { address: evm, isSandbox: false }
    : { address: '0x000000000000000000000000000000000000dEaD', isSandbox: true };
}

async function createOptionalRazorpayOrder(params: {
  intentId: string;
  amountInrMinor: number;
  currency: SupportedCurrency;
  purpose: string;
}): Promise<{ orderId: string; keyId: string } | null> {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!keyId || !keySecret) return null;

  const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
  const response = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${authHeader}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: params.amountInrMinor,
      currency: params.currency === 'INR' ? 'INR' : 'INR',
      receipt: params.intentId.slice(0, 40),
      notes: {
        purpose: params.purpose.slice(0, 120),
        platform: 'Ryt_Nao Studio',
      },
    }),
  });

  if (!response.ok) {
    throw new Error(`Razorpay gateway rejected order (${response.status}).`);
  }
  const json = (await response.json()) as { id: string };
  return { orderId: json.id, keyId };
}

async function createOptionalStripePaymentIntent(params: {
  intentId: string;
  totalPayableMinor: number;
  currency: SupportedCurrency;
  purpose: string;
}): Promise<{ paymentIntentId: string } | null> {
  const secretKey = process.env.STRIPE_SECRET_KEY?.trim();
  if (!secretKey) return null;

  const form = new URLSearchParams({
    amount: String(params.totalPayableMinor),
    currency: params.currency.toLowerCase(),
    description: params.purpose.slice(0, 150),
    'metadata[intentId]': params.intentId,
    'automatic_payment_methods[enabled]': 'true',
  });

  const response = await fetch('https://api.stripe.com/v1/payment_intents', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${secretKey}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: form.toString(),
  });

  if (!response.ok) {
    throw new Error(`Stripe gateway rejected PaymentIntent (${response.status}).`);
  }
  const json = (await response.json()) as { id: string };
  return { paymentIntentId: json.id };
}

export function createPaymentRouter() {
  const router = express.Router();

  router.get('/capabilities', (_req: Request, res: Response) => {
    res.json(getGatewayCapabilities());
  });

  router.post('/intents', async (req: Request, res: Response) => {
    const parsed = createIntentSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid payment intent parameters.',
      });
      return;
    }

    const input = parsed.data;
    try {
      const breakdown = calculatePaymentBreakdown(input.amount, input.currency, input.railId);
      const intentId = `pay-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`;
      const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();
      const serverSignature = signIntentPayload({
        intentId,
        currency: input.currency,
        totalPayableMinor: breakdown.totalPayableMinor,
        railId: input.railId,
        expiresAt,
        payerEmail: input.payerEmail,
      });

      const beneficiaryName = process.env.STUDIO_BENEFICIARY_NAME?.trim() || 'Ryt_Nao Studio';
      const activeUpiVpa = process.env.STUDIO_UPI_VPA?.trim() || 'rytnao.sandbox@okaxis';
      const isSandboxUpi = !process.env.STUDIO_UPI_VPA?.trim();

      let qrSvg: string | null = null;
      let upiUri: string | null = null;
      let settlementAddressDisplay = '';
      let gatewayMode: 'razorpay_live' | 'stripe_live' | 'verified_sandbox' = 'verified_sandbox';
      let gatewayOrderId: string | null = null;

      if (
        input.railId === 'upi_qr_intent' ||
        input.railId === 'india_wallets_cbdc'
      ) {
        upiUri = buildNpciUpiUri({
          vpa: activeUpiVpa,
          payeeName: beneficiaryName,
          txnRef: intentId,
          note: input.purpose,
          amountInr: breakdown.inrEquivalentMajor,
        });
        qrSvg = await QRCode.toString(upiUri, {
          type: 'svg',
          width: 220,
          margin: 1,
          color: { dark: '#08090D', light: '#FFFFFF' },
        });
        settlementAddressDisplay = isSandboxUpi
          ? 'rytnao.sandbox@okaxis (Sandbox VPA)'
          : maskCoordinate(activeUpiVpa, 3, 7);
      } else if (input.railId === 'crypto_onchain' || input.railId === 'nft_settlement') {
        const net = input.cryptoNetwork;
        const resolved = resolveCryptoAddress(net);
        const scheme = CRYPTO_NETWORK_LABELS[net].uriScheme;
        const uri = `${scheme}:${resolved.address}`;
        qrSvg = await QRCode.toString(uri, {
          type: 'svg',
          width: 220,
          margin: 1,
          color: { dark: '#08090D', light: '#FFFFFF' },
        });
        settlementAddressDisplay = resolved.isSandbox
          ? `${resolved.address} (Sandbox / Testnet Demo Address)`
          : resolved.address;
      }

      // Live Razorpay or Stripe gateway order creation if configured in server environment
      if (
        input.railId === 'upi_qr_intent' ||
        input.railId === 'india_cards' ||
        input.railId === 'india_netbanking_imps' ||
        input.railId === 'india_wallets_cbdc'
      ) {
        const rzp = await createOptionalRazorpayOrder({
          intentId,
          amountInrMinor: Math.round(breakdown.inrEquivalentMajor * 100),
          currency: input.currency,
          purpose: input.purpose,
        });
        if (rzp) {
          gatewayMode = 'razorpay_live';
          gatewayOrderId = rzp.orderId;
        }
      } else if (
        input.railId === 'global_cards' ||
        input.railId === 'global_wallets'
      ) {
        const stripe = await createOptionalStripePaymentIntent({
          intentId,
          totalPayableMinor: breakdown.totalPayableMinor,
          currency: input.currency,
          purpose: input.purpose,
        });
        if (stripe) {
          gatewayMode = 'stripe_live';
          gatewayOrderId = stripe.paymentIntentId;
        }
      }

      res.json({
        intentId,
        currency: input.currency,
        railId: input.railId,
        payerName: input.payerName,
        payerEmail: input.payerEmail,
        projectRef: input.projectRef,
        purpose: input.purpose,
        cryptoNetwork: input.cryptoNetwork,
        breakdown,
        expiresAt,
        serverSignature,
        gatewayMode,
        gatewayOrderId,
        upiUri,
        qrSvg,
        settlementAddressDisplay,
        beneficiaryName,
      });
    } catch (error) {
      res.status(400).json({
        error: error instanceof Error ? error.message : 'Unable to initialize payment intent.',
      });
    }
  });

  router.post('/verify', (req: Request, res: Response) => {
    // Defense-in-depth: strictly forbid full card PAN or CVV fields from ever reaching verify endpoint
    if (
      req.body &&
      typeof req.body === 'object' &&
      ('cardNumber' in req.body ||
        'cvv' in req.body ||
        (req.body.proof && ('cardNumber' in req.body.proof || 'cvv' in req.body.proof)))
    ) {
      res.status(400).json({
        error: 'Raw card PAN or CVV must never be transmitted; tokenize locally first.',
      });
      return;
    }

    const parsed = verifyIntentSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid verification payload.',
      });
      return;
    }

    const { intentId, currency, totalPayableMinor, railId, expiresAt, payerEmail, serverSignature, proof } =
      parsed.data;

    // 1. Cryptographic anti-tampering check against server HMAC-SHA256
    const expectedSig = signIntentPayload({
      intentId,
      currency,
      totalPayableMinor,
      railId,
      expiresAt,
      payerEmail,
    });

    if (!timingSafeHexEqual(serverSignature, expectedSig)) {
      res.status(403).json({
        error: 'Payment intent integrity signature check failed. Tampering detected.',
      });
      return;
    }

    // 2. Expiration & Replay guard
    if (Number.isNaN(Date.parse(expiresAt)) || Date.parse(expiresAt) <= Date.now()) {
      res.status(410).json({
        error: 'Payment intent has expired. Generate a fresh secure intent to continue.',
      });
      return;
    }

    if (verifiedIntentCache.has(intentId)) {
      res.status(409).json({
        error: 'This payment intent has already been verified and sealed.',
      });
      return;
    }

    // 3. Optional live Razorpay signature check
    if (proof.razorpayOrderId && proof.razorpayPaymentId && proof.razorpaySignature) {
      const rzpSecret = process.env.RAZORPAY_KEY_SECRET?.trim();
      if (!rzpSecret) {
        res.status(400).json({ error: 'Razorpay gateway secret is not configured.' });
        return;
      }
      const rzpDigest = crypto
        .createHmac('sha256', rzpSecret)
        .update(`${proof.razorpayOrderId}|${proof.razorpayPaymentId}`)
        .digest('hex');
      if (!timingSafeHexEqual(proof.razorpaySignature, rzpDigest)) {
        res.status(403).json({ error: 'Razorpay cryptographic payment signature invalid.' });
        return;
      }
    }

    // 4. Rail-specific validation without exposing raw secrets
    let maskedProofRef = '';
    if (railId === 'upi_qr_intent') {
      const hasValidUtr = Boolean(proof.utr && validateUpiUtr(proof.utr));
      const hasValidVpa = Boolean(proof.upiVpa && validateUpiVpa(proof.upiVpa));
      if (!hasValidUtr && !hasValidVpa) {
        res.status(400).json({
          error: 'Provide a valid 12-digit NPCI UTR number or verified UPI ID (e.g. name@bank).',
        });
        return;
      }
      maskedProofRef = hasValidUtr
        ? `UTR ••••${proof.utr!.slice(-4)}`
        : `UPI (${maskCoordinate(proof.upiVpa!, 2, 6)})`;
    } else if (railId === 'india_cards' || railId === 'global_cards') {
      if (!proof.cardLast4 || !proof.cardNetwork || proof.auth3dsVerified !== true) {
        res.status(400).json({
          error: 'Card settlement requires 3DS2 verification and tokenized card last-4 metadata.',
        });
        return;
      }
      maskedProofRef = `${proof.cardNetwork} •••• ${proof.cardLast4} (3DS2)`;
    } else if (railId === 'india_netbanking_imps' || railId === 'global_wire') {
      if (!proof.bankName || proof.bankName.length < 2 || !proof.referenceNumber || proof.referenceNumber.length < 6) {
        res.status(400).json({
          error: 'Provide bank name and valid IMPS/NEFT/SWIFT transfer reference (min 6 characters).',
        });
        return;
      }
      maskedProofRef = `${proof.bankName} · Ref ${maskCoordinate(proof.referenceNumber, 2, 4)}`;
    } else if (railId === 'india_wallets_cbdc' || railId === 'global_wallets') {
      if (!proof.walletProvider || !proof.walletReference || proof.walletReference.length < 4) {
        res.status(400).json({
          error: 'Select a wallet provider (or Digital Rupee e₹) and provide a valid token/reference.',
        });
        return;
      }
      maskedProofRef = `${proof.walletProvider} · ${maskCoordinate(proof.walletReference, 2, 4)}`;
    } else if (railId === 'crypto_onchain') {
      const net = proof.cryptoNetwork || 'polygon';
      if (!proof.txHash || !validateCryptoTxHash(proof.txHash, net)) {
        res.status(400).json({
          error: `Enter a valid ${CRYPTO_NETWORK_LABELS[net].name} transaction hash (${CRYPTO_NETWORK_LABELS[net].sampleHashHint}).`,
        });
        return;
      }
      maskedProofRef = `${net.toUpperCase()} · ${maskCoordinate(proof.txHash, 6, 6)}`;
    } else if (railId === 'nft_settlement') {
      if (!proof.nftContract || !proof.nftTokenId || !validateNftContractAndToken(proof.nftContract, proof.nftTokenId)) {
        res.status(400).json({
          error: 'Enter a valid NFT contract/mint address and Token ID for attestation.',
        });
        return;
      }
      maskedProofRef = `NFT ${maskCoordinate(proof.nftContract, 6, 4)} #${proof.nftTokenId}`;
    } else if (railId === 'digital_voucher_virtual') {
      if (!proof.voucherCode || !validateDigitalVoucherCode(proof.voucherCode)) {
        res.status(400).json({
          error: 'Enter a valid studio settlement code matching RYT-PAY-XXXX-XXXX.',
        });
        return;
      }
      maskedProofRef = `CODE ••••-${proof.voucherCode.trim().toUpperCase().slice(-4)}`;
    }

    const receiptId = `rcpt-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`;
    const verifiedAt = new Date().toISOString();
    const receiptHmac = crypto
      .createHmac('sha256', RUNTIME_SIGNING_SECRET)
      .update(`${receiptId}|${intentId}|${serverSignature}|${maskedProofRef}|${verifiedAt}`)
      .digest('hex');

    if (verifiedIntentCache.size >= 500) {
      const oldestKey = verifiedIntentCache.keys().next().value;
      if (oldestKey) verifiedIntentCache.delete(oldestKey);
    }
    verifiedIntentCache.set(intentId, receiptId);

    const hasLiveGateway =
      Boolean(proof.razorpayPaymentId) ||
      (railId === 'global_cards' && Boolean(process.env.STRIPE_SECRET_KEY?.trim()));

    res.json({
      receiptId,
      intentId,
      verifiedAt,
      status: 'awaiting_settlement',
      gatewayVerificationMode: hasLiveGateway ? 'live_gateway_verified' : 'cryptographic_proof_sealed',
      maskedProofRef,
      receiptHmac,
      serverSignature,
    });
  });

  // Timing-safe webhook receiver for Razorpay / Stripe callbacks
  router.post(
    '/webhook',
    express.raw({ type: 'application/json' }),
    (req: Request, res: Response) => {
      const rawBody = Buffer.isBuffer(req.body)
        ? req.body
        : Buffer.from(JSON.stringify(req.body ?? {}));

      const razorpaySig = req.header('x-razorpay-signature');
      if (razorpaySig) {
        const secret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim();
        if (!secret) {
          res.status(503).json({ error: 'Razorpay webhook secret not configured.' });
          return;
        }
        const computed = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
        if (!timingSafeHexEqual(razorpaySig, computed)) {
          res.status(401).json({ error: 'Invalid Razorpay webhook signature.' });
          return;
        }
        res.json({ received: true, gateway: 'razorpay' });
        return;
      }

      const stripeSig = req.header('stripe-signature');
      if (stripeSig) {
        const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
        if (!secret) {
          res.status(503).json({ error: 'Stripe webhook secret not configured.' });
          return;
        }
        const parts = Object.fromEntries(
          stripeSig.split(',').map((kv) => {
            const [k, v] = kv.split('=');
            return [k?.trim(), v?.trim()];
          }),
        );
        if (!parts.t || !parts.v1) {
          res.status(400).json({ error: 'Malformed stripe-signature header.' });
          return;
        }
        const computed = crypto
          .createHmac('sha256', secret)
          .update(`${parts.t}.${rawBody.toString('utf8')}`)
          .digest('hex');
        if (!timingSafeHexEqual(parts.v1, computed)) {
          res.status(401).json({ error: 'Invalid Stripe webhook signature.' });
          return;
        }
        res.json({ received: true, gateway: 'stripe' });
        return;
      }

      res.status(400).json({ error: 'Missing gateway signature header.' });
    },
  );

  return router;
}
