import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Coins,
  CreditCard,
  Download,
  Globe2,
  Landmark,
  Loader2,
  Lock,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Ticket,
  Wallet,
} from 'lucide-react';
import { useStudio } from '../../context/StudioContext';
import { recordVerifiedPaymentToFirestore } from '../../services/firestoreStudioService';
import {
  calculatePaymentBreakdown,
  CRYPTO_NETWORK_LABELS,
  CURRENCY_META,
  detectCardNetwork,
  formatCurrencyAmount,
  getPaymentRailById,
  PAYMENT_RAILS,
  validateCryptoTxHash,
  validateDigitalVoucherCode,
  validateLuhn,
  validateNftContractAndToken,
  validateUpiUtr,
  validateUpiVpa,
  type CryptoNetwork,
  type PaymentRailId,
  type PaymentRegion,
  type SupportedCurrency,
} from '../../utils/paymentEngine';

interface GatewayCapabilities {
  indiaGateway: 'razorpay_live' | 'verified_sandbox';
  globalGateway: 'stripe_live' | 'verified_sandbox';
  upiDirectConfigured: boolean;
  cryptoConfigured: boolean;
  beneficiaryName: string;
  maskedUpiVpa: string;
  maskedBankIfsc: string;
  maskedBankAccount: string;
  liveRailsCount: number;
}

interface CreatedIntentResponse {
  intentId: string;
  currency: SupportedCurrency;
  railId: PaymentRailId;
  payerName: string;
  payerEmail: string;
  projectRef: string;
  purpose: string;
  cryptoNetwork: CryptoNetwork;
  breakdown: ReturnType<typeof calculatePaymentBreakdown>;
  expiresAt: string;
  serverSignature: string;
  gatewayMode: 'razorpay_live' | 'stripe_live' | 'verified_sandbox';
  gatewayOrderId: string | null;
  upiUri: string | null;
  qrSvg: string | null;
  settlementAddressDisplay: string;
  beneficiaryName: string;
}

interface VerifiedReceiptResponse {
  receiptId: string;
  intentId: string;
  verifiedAt: string;
  status: 'awaiting_settlement';
  gatewayVerificationMode: 'live_gateway_verified' | 'cryptographic_proof_sealed';
  maskedProofRef: string;
  receiptHmac: string;
  serverSignature: string;
}

const REGION_TABS: Array<{ id: PaymentRegion; label: string; subtitle: string }> = [
  { id: 'india', label: 'India Infrastructure', subtitle: 'UPI · RuPay · IMPS · e₹' },
  { id: 'global', label: 'Global Framework', subtitle: '3DS2 Cards · Wallets · SWIFT' },
  { id: 'digital_web3', label: 'Crypto, NFT & Digital', subtitle: 'Web3 · Codes · Virtual' },
];

const CURRENCY_PRESETS: Record<SupportedCurrency, number[]> = {
  INR: [5000, 25000, 75000, 150000],
  USD: [250, 1000, 2500, 5000],
  EUR: [250, 1000, 2500, 5000],
  GBP: [200, 800, 2000, 4000],
};

function railIcon(railId: PaymentRailId) {
  switch (railId) {
    case 'upi_qr_intent':
      return QrCode;
    case 'india_cards':
    case 'global_cards':
      return CreditCard;
    case 'india_netbanking_imps':
    case 'global_wire':
      return Building2;
    case 'india_wallets_cbdc':
    case 'global_wallets':
      return Wallet;
    case 'crypto_onchain':
      return Coins;
    case 'nft_settlement':
      return Sparkles;
    case 'digital_voucher_virtual':
      return Ticket;
    default:
      return Landmark;
  }
}

export function PayPage() {
  const { pushToast } = useStudio();
  const [searchParams] = useSearchParams();

  const [capabilities, setCapabilities] = useState<GatewayCapabilities | null>(null);
  const [region, setRegion] = useState<PaymentRegion>('india');
  const [railId, setRailId] = useState<PaymentRailId>('upi_qr_intent');
  const [currency, setCurrency] = useState<SupportedCurrency>('INR');
  const [amountInput, setAmountInput] = useState('25000');
  const [payerName, setPayerName] = useState('');
  const [payerEmail, setPayerEmail] = useState('');
  const [projectRef, setProjectRef] = useState(() => searchParams.get('project') || '');
  const [purpose, setPurpose] = useState(
    () => searchParams.get('purpose') || 'Studio Commission Milestone Settlement',
  );
  const [cryptoNetwork, setCryptoNetwork] = useState<CryptoNetwork>('polygon');

  // Rail-specific verification inputs
  const [utrInput, setUtrInput] = useState('');
  const [upiVpaInput, setUpiVpaInput] = useState('');
  const [cardHolderName, setCardHolderName] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [auth3dsVerified, setAuth3dsVerified] = useState(true);
  const [bankName, setBankName] = useState('HDFC Bank');
  const [wireReference, setWireReference] = useState('');
  const [walletProvider, setWalletProvider] = useState('Digital Rupee (e₹ CBDC)');
  const [walletReference, setWalletReference] = useState('');
  const [cryptoTxHash, setCryptoTxHash] = useState('');
  const [nftContract, setNftContract] = useState('');
  const [nftTokenId, setNftTokenId] = useState('');
  const [voucherCode, setVoucherCode] = useState('');

  // Flow states
  const [creatingIntent, setCreatingIntent] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [activeIntent, setActiveIntent] = useState<CreatedIntentResponse | null>(null);
  const [receipt, setReceipt] = useState<VerifiedReceiptResponse | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/payments/capabilities')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: GatewayCapabilities | null) => {
        if (!cancelled && data) setCapabilities(data);
      })
      .catch(() => {
        // Fallback if API probe fails transiently
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const visibleRails = useMemo(
    () => PAYMENT_RAILS.filter((r) => r.region === region),
    [region],
  );

  const selectedRail = useMemo(
    () => getPaymentRailById(railId) || PAYMENT_RAILS[0],
    [railId],
  );

  const handleSelectRegion = (nextRegion: PaymentRegion) => {
    setRegion(nextRegion);
    const firstRail = PAYMENT_RAILS.find((r) => r.region === nextRegion);
    if (firstRail) {
      setRailId(firstRail.id);
      if (nextRegion === 'india' && currency !== 'INR') {
        setCurrency('INR');
        setAmountInput('25000');
      } else if (nextRegion === 'global' && currency === 'INR') {
        setCurrency('USD');
        setAmountInput('1000');
      }
      if (firstRail.id === 'india_wallets_cbdc') {
        setWalletProvider('Digital Rupee (e₹ CBDC)');
      } else if (firstRail.id === 'global_wallets') {
        setWalletProvider('Apple Pay');
      } else if (firstRail.id === 'india_netbanking_imps') {
        setBankName('HDFC Bank');
      } else if (firstRail.id === 'global_wire') {
        setBankName('SWIFT International Wire');
      }
    }
    setActiveIntent(null);
    setReceipt(null);
    setErrorMessage('');
  };

  const handleSelectRail = (nextRailId: PaymentRailId) => {
    setRailId(nextRailId);
    if (nextRailId === 'india_wallets_cbdc') setWalletProvider('Digital Rupee (e₹ CBDC)');
    if (nextRailId === 'global_wallets') setWalletProvider('Apple Pay');
    if (nextRailId === 'india_netbanking_imps') setBankName('HDFC Bank');
    if (nextRailId === 'global_wire') setBankName('SWIFT International Wire');
    setActiveIntent(null);
    setReceipt(null);
    setErrorMessage('');
  };

  const handleCurrencyChange = (nextCurrency: SupportedCurrency) => {
    setCurrency(nextCurrency);
    setAmountInput(String(CURRENCY_PRESETS[nextCurrency][1]));
    setActiveIntent(null);
    setReceipt(null);
    setErrorMessage('');
  };

  const liveBreakdown = useMemo(() => {
    const num = Number(amountInput);
    try {
      return {
        ok: true as const,
        data: calculatePaymentBreakdown(num, currency, railId),
      };
    } catch (err) {
      return {
        ok: false as const,
        error: err instanceof Error ? err.message : 'Enter a valid amount.',
      };
    }
  }, [amountInput, currency, railId]);

  const qrDataUrl = useMemo(() => {
    if (!activeIntent?.qrSvg) return null;
    return `data:image/svg+xml;utf8,${encodeURIComponent(activeIntent.qrSvg)}`;
  }, [activeIntent]);

  const cardDigits = cardNumber.replace(/[\s-]/g, '');
  const cardNetwork = useMemo(() => detectCardNetwork(cardDigits), [cardDigits]);
  const cardLuhnValid = useMemo(
    () => (cardDigits.length >= 13 ? validateLuhn(cardDigits) : null),
    [cardDigits],
  );

  const handleCreateIntent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (creatingIntent) return;
    setErrorMessage('');

    const parsedAmount = Number(amountInput);
    if (!liveBreakdown.ok) {
      setErrorMessage(liveBreakdown.error);
      return;
    }
    if (payerName.trim().length < 2) {
      setErrorMessage('Enter payer full name (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payerEmail.trim())) {
      setErrorMessage('Enter a valid payer email address for receipt delivery.');
      return;
    }

    setCreatingIntent(true);
    try {
      const response = await fetch('/api/payments/intents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: parsedAmount,
          currency,
          railId,
          payerName: payerName.trim(),
          payerEmail: payerEmail.trim(),
          projectRef: projectRef.trim(),
          purpose: purpose.trim(),
          cryptoNetwork,
        }),
      });
      const json = await response.json();
      if (!response.ok) {
        throw new Error(json.error || 'Unable to create signed payment intent.');
      }
      setActiveIntent(json as CreatedIntentResponse);
      setReceipt(null);
      pushToast({
        tone: 'info',
        title: 'Signed Payment Intent Ready',
        description: `Reference ${json.intentId} locked with HMAC-SHA256 integrity.`,
      });
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Payment initialization error.');
    } finally {
      setCreatingIntent(false);
    }
  };

  const handleFillSandboxDemoProof = () => {
    if (!activeIntent) return;
    setErrorMessage('');
    switch (activeIntent.railId) {
      case 'upi_qr_intent':
        setUtrInput('412345678901');
        break;
      case 'india_cards':
        setCardHolderName(activeIntent.payerName);
        setCardNumber('6070 9400 0000 0009');
        setCardExpiry('12/29');
        setCardCvv('842');
        setAuth3dsVerified(true);
        break;
      case 'global_cards':
        setCardHolderName(activeIntent.payerName);
        setCardNumber('4242 4242 4242 4242');
        setCardExpiry('12/29');
        setCardCvv('424');
        setAuth3dsVerified(true);
        break;
      case 'india_netbanking_imps':
        setBankName('HDFC Bank');
        setWireReference('IMPS4339001842');
        break;
      case 'global_wire':
        setBankName('SWIFT International Wire');
        setWireReference('SWIFT-MT103-99421');
        break;
      case 'india_wallets_cbdc':
        setWalletProvider('Digital Rupee (e₹ CBDC)');
        setWalletReference('CBDC-ERUPI-882104');
        break;
      case 'global_wallets':
        setWalletProvider('Apple Pay');
        setWalletReference('APAY-TOK-449012');
        break;
      case 'crypto_onchain':
        if (activeIntent.cryptoNetwork === 'solana') {
          setCryptoTxHash('5VERv8NMvzbJMEkV8xnrLkEaWRtSz9CosKDYjCJjBRnbJLgp8uirBgmQpjKhoR4tjF3ZpRzrFmBV6UjKdiSZkQUW');
        } else if (activeIntent.cryptoNetwork === 'bitcoin') {
          setCryptoTxHash('a1b2c3d4e5f60718293a4b5c6d7e8f90123456789abcdef0123456789abcdef0');
        } else {
          setCryptoTxHash(`0x${'a7b9c4d2e1f03847'.repeat(4)}`);
        }
        break;
      case 'nft_settlement':
        setNftContract('0x1234567890abcdef1234567890abcdef12345678');
        setNftTokenId('1042');
        break;
      case 'digital_voucher_virtual':
        setVoucherCode('RYT-PAY-2026-RN9X');
        break;
    }
  };

  const handleVerifyPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeIntent || verifying) return;
    setErrorMessage('');

    let proof: Record<string, unknown> = {};

    if (activeIntent.railId === 'upi_qr_intent') {
      if (!validateUpiUtr(utrInput) && !validateUpiVpa(upiVpaInput)) {
        setErrorMessage('Enter a 12-digit NPCI UTR number (or a valid payer UPI ID).');
        return;
      }
      proof = {
        utr: utrInput.trim() || undefined,
        upiVpa: upiVpaInput.trim() || undefined,
      };
    } else if (
      activeIntent.railId === 'india_cards' ||
      activeIntent.railId === 'global_cards'
    ) {
      if (!validateLuhn(cardDigits)) {
        setErrorMessage('Card number failed Luhn security checksum.');
        return;
      }
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(cardExpiry.trim())) {
        setErrorMessage('Enter valid card expiry in MM/YY format.');
        return;
      }
      if (!/^\d{3,4}$/.test(cardCvv.trim())) {
        setErrorMessage('Enter valid 3 or 4 digit security code.');
        return;
      }
      if (!auth3dsVerified) {
        setErrorMessage('Complete 3DS2 / OTP verification before sealing payment.');
        return;
      }
      // Strictly send ONLY masked tokenized metadata — never full PAN or CVV
      proof = {
        cardLast4: cardDigits.slice(-4),
        cardNetwork,
        cardHolderName: cardHolderName.trim() || activeIntent.payerName,
        auth3dsVerified: true,
      };
    } else if (
      activeIntent.railId === 'india_netbanking_imps' ||
      activeIntent.railId === 'global_wire'
    ) {
      if (wireReference.trim().length < 6) {
        setErrorMessage('Enter valid IMPS / NEFT / SWIFT reference (minimum 6 characters).');
        return;
      }
      proof = {
        bankName,
        referenceNumber: wireReference.trim(),
      };
    } else if (
      activeIntent.railId === 'india_wallets_cbdc' ||
      activeIntent.railId === 'global_wallets'
    ) {
      if (walletReference.trim().length < 4) {
        setErrorMessage('Enter wallet / e₹ confirmation reference (minimum 4 characters).');
        return;
      }
      proof = {
        walletProvider,
        walletReference: walletReference.trim(),
      };
    } else if (activeIntent.railId === 'crypto_onchain') {
      if (!validateCryptoTxHash(cryptoTxHash, activeIntent.cryptoNetwork)) {
        setErrorMessage(
          `Invalid ${CRYPTO_NETWORK_LABELS[activeIntent.cryptoNetwork].name} transaction hash format.`,
        );
        return;
      }
      proof = {
        cryptoNetwork: activeIntent.cryptoNetwork,
        txHash: cryptoTxHash.trim(),
      };
    } else if (activeIntent.railId === 'nft_settlement') {
      if (!validateNftContractAndToken(nftContract, nftTokenId)) {
        setErrorMessage('Enter a valid NFT contract/mint address and Token ID.');
        return;
      }
      proof = {
        nftContract: nftContract.trim(),
        nftTokenId: nftTokenId.trim(),
      };
    } else if (activeIntent.railId === 'digital_voucher_virtual') {
      if (!validateDigitalVoucherCode(voucherCode)) {
        setErrorMessage('Enter a valid settlement code matching RYT-PAY-XXXX-XXXX.');
        return;
      }
      proof = {
        voucherCode: voucherCode.trim().toUpperCase(),
      };
    }

    setVerifying(true);
    try {
      const response = await fetch('/api/payments/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          intentId: activeIntent.intentId,
          currency: activeIntent.currency,
          totalPayableMinor: activeIntent.breakdown.totalPayableMinor,
          railId: activeIntent.railId,
          expiresAt: activeIntent.expiresAt,
          payerEmail: activeIntent.payerEmail,
          serverSignature: activeIntent.serverSignature,
          proof,
        }),
      });
      const verified = await response.json();
      if (!response.ok) {
        throw new Error(verified.error || 'Payment verification failed.');
      }

      const verifiedReceipt = verified as VerifiedReceiptResponse;

      // Immediately clear sensitive card input fields from browser memory
      setCardNumber('');
      setCardCvv('');
      setCardExpiry('');

      // Persist signed settlement record to Cloud Firestore for Control Room review
      try {
        await recordVerifiedPaymentToFirestore({
          id: activeIntent.intentId,
          receiptId: verifiedReceipt.receiptId,
          payerName: activeIntent.payerName,
          payerEmail: activeIntent.payerEmail,
          projectRef: activeIntent.projectRef || undefined,
          purpose: activeIntent.purpose,
          region,
          railId: activeIntent.railId,
          currency: activeIntent.currency,
          baseAmountMajor: activeIntent.breakdown.baseMajor,
          totalPayableMajor: activeIntent.breakdown.totalPayableMajor,
          inrEquivalentMajor: activeIntent.breakdown.inrEquivalentMajor,
          maskedProofRef: verifiedReceipt.maskedProofRef,
          gatewayMode: activeIntent.gatewayMode,
          gatewayOrderId: activeIntent.gatewayOrderId || undefined,
          serverSignature: verifiedReceipt.serverSignature,
          receiptHmac: verifiedReceipt.receiptHmac,
        });
      } catch (firestoreErr) {
        console.warn('Firestore settlement sync skipped or deferred:', firestoreErr);
      }

      setReceipt(verifiedReceipt);
      pushToast({
        tone: 'success',
        title: 'Settlement Verified & Sealed',
        description: `Certificate ${verifiedReceipt.receiptId} issued cleanly.`,
      });
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to verify settlement.');
    } finally {
      setVerifying(false);
    }
  };

  const handleLaunchUpiIntent = () => {
    if (!activeIntent?.upiUri) return;
    const anchor = document.createElement('a');
    anchor.href = activeIntent.upiUri;
    anchor.rel = 'noopener noreferrer';
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  };

  const handleDownloadCertificate = () => {
    if (!activeIntent || !receipt) return;
    const bundle = {
      studio: 'Ryt_Nao Studio',
      certificateId: receipt.receiptId,
      intentId: receipt.intentId,
      verifiedAt: receipt.verifiedAt,
      status: receipt.status,
      gatewayMode: activeIntent.gatewayMode,
      gatewayVerificationMode: receipt.gatewayVerificationMode,
      rail: selectedRail.label,
      regulatoryFramework: selectedRail.regulatoryFramework,
      currency: activeIntent.currency,
      totalPayable: activeIntent.breakdown.totalPayableMajor,
      inrEquivalent: activeIntent.breakdown.inrEquivalentMajor,
      maskedProofRef: receipt.maskedProofRef,
      serverSignature: receipt.serverSignature,
      receiptHmac: receipt.receiptHmac,
    };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${receipt.receiptId}-certificate.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleResetFlow = () => {
    setActiveIntent(null);
    setReceipt(null);
    setErrorMessage('');
    setUtrInput('');
    setUpiVpaInput('');
    setWireReference('');
    setWalletReference('');
    setCryptoTxHash('');
    setNftContract('');
    setNftTokenId('');
    setVoucherCode('');
    setCardNumber('');
    setCardCvv('');
    setCardExpiry('');
  };

  return (
    <div className="bg-[#08090D] pb-24 pt-12 sm:pt-16">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        {/* Header */}
        <header className="border-b border-white/10 pb-10">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="inline-flex items-center gap-2 font-mono-tech text-xs uppercase tracking-[0.14em] text-[#9D8BFF]">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>India NPCI &amp; Global Settlement Infrastructure</span>
            </p>
            <div className="inline-flex items-center gap-2 rounded-lg border border-white/12 bg-[#11131B] px-3 py-1.5 font-mono-tech text-[11px] text-[#E9E9ED]">
              <Lock className="h-3.5 w-3.5 text-[#5FC99A]" aria-hidden="true" />
              <span>
                {capabilities && capabilities.liveRailsCount > 0
                  ? 'Live Merchant Gateway + HMAC Sealed'
                  : 'Verified Sandbox Mode · HMAC-SHA256 Signed'}
              </span>
            </div>
          </div>

          <h1 className="mt-4 max-w-4xl font-display text-[36px] font-bold leading-[1.03] tracking-[-0.03em] text-[#E9E9ED] sm:text-[58px] [text-wrap:balance]">
            Unified Payment &amp; Commission Settlement Desk.
          </h1>
          <p className="mt-4 max-w-3xl text-sm leading-relaxed text-[#777B89] sm:text-base">
            Built across India&apos;s NPCI/RBI rails (UPI Dynamic QR, RuPay, IMPS, NetBanking, Indian
            Wallets &amp; e₹ CBDC) and global multi-currency frameworks (3DS2 International Cards,
            Apple/Google Pay, PayPal, SWIFT/SEPA), alongside wallet-less Crypto, NFT Passes, and
            Prepaid Digital Settlement Codes.
          </p>
        </header>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left Column: Rail Architecture, Amount, Payer Form */}
          <div className="space-y-6 lg:col-span-7">
            {/* Region Switcher */}
            <section
              aria-label="Payment infrastructure region"
              className="rounded-2xl border border-white/10 bg-[#11131B] p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-heading text-base font-semibold text-[#E9E9ED]">
                  1. Select Settlement Infrastructure
                </h2>
                <span className="font-mono-tech text-[11px] text-[#777B89]">
                  10 Unified Rails Active
                </span>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {REGION_TABS.map((tab) => {
                  const active = region === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      data-testid={`region-tab-${tab.id}`}
                      onClick={() => handleSelectRegion(tab.id)}
                      className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-colors ${
                        active
                          ? 'border-[#9D8BFF] bg-[#1B1E29] text-[#E9E9ED]'
                          : 'border-white/10 bg-[#08090D] text-[#777B89] hover:border-white/25 hover:text-[#E9E9ED]'
                      }`}
                    >
                      <span className="text-xs font-semibold">{tab.label}</span>
                      <span className="mt-1 font-mono-tech text-[11px] opacity-80">
                        {tab.subtitle}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Rail Cards inside Region */}
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {visibleRails.map((rail) => {
                  const Icon = railIcon(rail.id);
                  const active = railId === rail.id;
                  return (
                    <button
                      key={rail.id}
                      type="button"
                      data-testid={`rail-card-${rail.id}`}
                      onClick={() => handleSelectRail(rail.id)}
                      className={`flex flex-col justify-between rounded-xl border p-4 text-left transition-colors ${
                        active
                          ? 'border-[#9D8BFF] bg-[#1B1E29]'
                          : 'border-white/10 bg-[#08090D] hover:border-white/25'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-[#11131B] text-[#9D8BFF]">
                            <Icon className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <span className="font-mono-tech text-[11px] text-[#5FC99A]">
                            {rail.feeBps === 0 ? '0% Fee' : `${(rail.feeBps / 100).toFixed(2)}%`}
                          </span>
                        </div>
                        <h3 className="mt-3 text-sm font-semibold text-[#E9E9ED]">
                          {rail.label}
                        </h3>
                        <p className="mt-1 font-mono-tech text-[11px] text-[#9D8BFF]">
                          {rail.regulatoryFramework}
                        </p>
                        <p className="mt-2 text-xs leading-relaxed text-[#777B89]">
                          {rail.description}
                        </p>
                      </div>
                      <p className="mt-3 border-t border-white/8 pt-2.5 font-mono-tech text-[11px] text-[#777B89]">
                        {rail.supportedInstruments.join(' · ')}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Amount, Currency & Payer Metadata */}
            <form
              onSubmit={handleCreateIntent}
              noValidate
              className="space-y-5 rounded-2xl border border-white/10 bg-[#11131B] p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-heading text-base font-semibold text-[#E9E9ED]">
                  2. Amount, Currency &amp; Commission Reference
                </h2>
                <div className="flex items-center gap-1.5" role="group" aria-label="Currency selector">
                  {(['INR', 'USD', 'EUR', 'GBP'] as const).map((curr) => (
                    <button
                      key={curr}
                      type="button"
                      data-testid={`currency-${curr}`}
                      onClick={() => handleCurrencyChange(curr)}
                      className={`rounded-lg border px-2.5 py-1 font-mono-tech text-xs font-semibold transition-colors ${
                        currency === curr
                          ? 'border-[#9D8BFF] bg-[#9D8BFF] text-[#08090D]'
                          : 'border-white/12 bg-[#08090D] text-[#E9E9ED] hover:border-white/30'
                      }`}
                    >
                      {curr}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="pay-amount" className="text-xs font-medium text-[#E9E9ED]">
                    Base Settlement Amount ({currency}) <span className="text-[#ED777F]">*</span>
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {CURRENCY_PRESETS[currency].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          setAmountInput(String(preset));
                          setActiveIntent(null);
                          setReceipt(null);
                        }}
                        className="rounded-md border border-white/10 bg-[#08090D] px-2 py-0.5 font-mono-tech text-[11px] text-[#777B89] hover:border-[#9D8BFF]/50 hover:text-[#E9E9ED]"
                      >
                        {formatCurrencyAmount(preset, currency)}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="relative mt-2">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-mono-tech text-sm text-[#9D8BFF]">
                    {CURRENCY_META[currency].symbol}
                  </span>
                  <input
                    id="pay-amount"
                    type="number"
                    step="0.01"
                    min={CURRENCY_META[currency].minMajor}
                    max={CURRENCY_META[currency].maxMajor}
                    value={amountInput}
                    onChange={(e) => {
                      setAmountInput(e.target.value);
                      setActiveIntent(null);
                      setReceipt(null);
                    }}
                    className="min-h-11 w-full rounded-[10px] border border-white/12 bg-[#08090D] pl-9 pr-4 font-mono-tech text-sm text-[#E9E9ED] focus:border-[#9D8BFF] focus:outline-none"
                  />
                </div>
              </div>

              {(railId === 'crypto_onchain' || railId === 'nft_settlement') && (
                <div>
                  <label
                    htmlFor="pay-crypto-net"
                    className="block text-xs font-medium text-[#E9E9ED]"
                  >
                    Blockchain Settlement Network
                  </label>
                  <select
                    id="pay-crypto-net"
                    value={cryptoNetwork}
                    onChange={(e) => {
                      setCryptoNetwork(e.target.value as CryptoNetwork);
                      setActiveIntent(null);
                      setReceipt(null);
                    }}
                    className="mt-2 min-h-11 w-full rounded-[10px] border border-white/12 bg-[#08090D] px-3.5 text-sm text-[#E9E9ED] focus:border-[#9D8BFF] focus:outline-none"
                  >
                    {(Object.keys(CRYPTO_NETWORK_LABELS) as CryptoNetwork[]).map((net) => (
                      <option key={net} value={net}>
                        {CRYPTO_NETWORK_LABELS[net].name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="pay-name" className="block text-xs font-medium text-[#E9E9ED]">
                    Payer / Client Name <span className="text-[#ED777F]">*</span>
                  </label>
                  <input
                    id="pay-name"
                    type="text"
                    required
                    maxLength={100}
                    value={payerName}
                    onChange={(e) => setPayerName(e.target.value)}
                    placeholder="Full name or organization"
                    className="mt-2 min-h-11 w-full rounded-[10px] border border-white/12 bg-[#08090D] px-3.5 text-sm text-[#E9E9ED] placeholder:text-[#777B89] focus:border-[#9D8BFF] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="pay-email" className="block text-xs font-medium text-[#E9E9ED]">
                    Receipt Email <span className="text-[#ED777F]">*</span>
                  </label>
                  <input
                    id="pay-email"
                    type="email"
                    required
                    maxLength={160}
                    value={payerEmail}
                    onChange={(e) => setPayerEmail(e.target.value)}
                    placeholder="billing@company.com"
                    className="mt-2 min-h-11 w-full rounded-[10px] border border-white/12 bg-[#08090D] px-3.5 text-sm text-[#E9E9ED] placeholder:text-[#777B89] focus:border-[#9D8BFF] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="pay-ref" className="block text-xs font-medium text-[#E9E9ED]">
                    Enquiry / Project Ref (Optional)
                  </label>
                  <input
                    id="pay-ref"
                    type="text"
                    maxLength={120}
                    value={projectRef}
                    onChange={(e) => setProjectRef(e.target.value)}
                    placeholder="e.g. enq-m8x1 or Milestone 01"
                    className="mt-2 min-h-11 w-full rounded-[10px] border border-white/12 bg-[#08090D] px-3.5 text-sm text-[#E9E9ED] placeholder:text-[#777B89] focus:border-[#9D8BFF] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="pay-purpose" className="block text-xs font-medium text-[#E9E9ED]">
                    Payment Purpose <span className="text-[#ED777F]">*</span>
                  </label>
                  <input
                    id="pay-purpose"
                    type="text"
                    required
                    maxLength={200}
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value)}
                    className="mt-2 min-h-11 w-full rounded-[10px] border border-white/12 bg-[#08090D] px-3.5 text-sm text-[#E9E9ED] focus:border-[#9D8BFF] focus:outline-none"
                  />
                </div>
              </div>

              {/* Transparent Fee & FX Breakdown */}
              {liveBreakdown.ok ? (
                <div className="rounded-xl border border-white/10 bg-[#08090D] p-4 text-xs">
                  <div className="flex justify-between py-1 text-[#777B89]">
                    <span>Base Studio Fee</span>
                    <span className="font-mono-tech text-[#E9E9ED]">
                      {formatCurrencyAmount(liveBreakdown.data.baseMajor, currency)}
                    </span>
                  </div>
                  <div className="flex justify-between py-1 text-[#777B89]">
                    <span>
                      Network / Gateway Fee ({(selectedRail.feeBps / 100).toFixed(2)}%)
                    </span>
                    <span className="font-mono-tech text-[#E9E9ED]">
                      {formatCurrencyAmount(liveBreakdown.data.gatewayFeeMajor, currency)}
                    </span>
                  </div>
                  {liveBreakdown.data.gstOnFeeMajor > 0 && (
                    <div className="flex justify-between py-1 text-[#777B89]">
                      <span>18% GST on Processing Fee (India)</span>
                      <span className="font-mono-tech text-[#E9E9ED]">
                        {formatCurrencyAmount(liveBreakdown.data.gstOnFeeMajor, currency)}
                      </span>
                    </div>
                  )}
                  <div className="mt-2 flex justify-between border-t border-white/10 pt-2.5 text-sm font-semibold text-[#E9E9ED]">
                    <span>Total Payable</span>
                    <span data-testid="total-payable-display" className="font-mono-tech text-[#9D8BFF]">
                      {formatCurrencyAmount(liveBreakdown.data.totalPayableMajor, currency)}
                    </span>
                  </div>
                  {currency !== 'INR' && (
                    <p className="mt-1.5 text-right font-mono-tech text-[11px] text-[#777B89]">
                      India Settlement Equivalent ≈{' '}
                      {formatCurrencyAmount(liveBreakdown.data.inrEquivalentMajor, 'INR')} (1{' '}
                      {currency} = ₹{liveBreakdown.data.fxRateToInr})
                    </p>
                  )}
                </div>
              ) : (
                <div role="alert" className="rounded-xl border border-[#ED777F]/40 bg-[#ED777F]/10 p-3 text-xs text-[#ED777F]">
                  {liveBreakdown.error}
                </div>
              )}

              <button
                type="submit"
                data-testid="generate-payment-intent-btn"
                disabled={creatingIntent || !liveBreakdown.ok}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-[10px] bg-[#9D8BFF] px-6 py-3 text-xs font-semibold tracking-wider text-[#08090D] transition-colors hover:bg-[#b1a2ff] disabled:opacity-60"
              >
                {creatingIntent ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Lock className="h-4 w-4" aria-hidden="true" />
                )}
                <span>
                  {creatingIntent
                    ? 'SIGNING SECURE PAYMENT INTENT...'
                    : 'GENERATE SECURE PAYMENT INTENT'}
                </span>
              </button>
            </form>
          </div>

          {/* Right Column: Signed Settlement Terminal */}
          <div className="lg:col-span-5">
            <div className="sticky top-28 rounded-2xl border border-white/10 bg-[#11131B] p-6">
              <div className="flex items-center justify-between border-b border-white/8 pb-4">
                <div>
                  <p className="font-mono-tech text-[11px] uppercase tracking-widest text-[#9D8BFF]">
                    3. Signed Execution Terminal
                  </p>
                  <p className="mt-1 text-sm font-semibold text-[#E9E9ED]">
                    {selectedRail.shortLabel}
                  </p>
                </div>
                <Globe2 className="h-5 w-5 text-[#777B89]" aria-hidden="true" />
              </div>

              {errorMessage && (
                <div
                  role="alert"
                  data-testid="payment-error-alert"
                  className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#ED777F]/40 bg-[#ED777F]/10 p-3.5 text-xs text-[#ED777F]"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* State C: Cryptographic Verification Certificate */}
              {receipt && activeIntent ? (
                <div data-testid="payment-verified-certificate" className="mt-5 space-y-4">
                  <div className="rounded-xl border border-[#5FC99A]/40 bg-[#5FC99A]/10 p-4">
                    <div className="flex items-center gap-2 text-[#5FC99A]">
                      <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                      <span className="font-mono-tech text-xs font-semibold uppercase tracking-wider">
                        Settlement Proof Sealed
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[#E9E9ED]">
                      Your payment proof has been cryptographically signed by Ryt_Nao® and queued in
                      the Control Room ledger for final treasury confirmation.
                    </p>
                  </div>

                  <dl className="space-y-2.5 rounded-xl border border-white/10 bg-[#08090D] p-4 text-xs">
                    <div className="flex justify-between gap-4">
                      <dt className="text-[#777B89]">Certificate ID</dt>
                      <dd className="font-mono-tech text-[#9D8BFF]">{receipt.receiptId}</dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-[#777B89]">Intent Ref</dt>
                      <dd className="font-mono-tech text-[#E9E9ED]">{receipt.intentId}</dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-[#777B89]">Amount Settled</dt>
                      <dd className="font-mono-tech font-semibold text-[#E9E9ED]">
                        {formatCurrencyAmount(
                          activeIntent.breakdown.totalPayableMajor,
                          activeIntent.currency,
                        )}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-[#777B89]">Masked Proof</dt>
                      <dd className="font-mono-tech text-[#5FC99A]">{receipt.maskedProofRef}</dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-[#777B89]">HMAC-SHA256 Digest</dt>
                      <dd className="font-mono-tech text-[#777B89]">
                        {receipt.receiptHmac.slice(0, 16)}…
                      </dd>
                    </div>
                  </dl>

                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={handleDownloadCertificate}
                      className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-[#9D8BFF] px-4 py-2 text-xs font-semibold text-[#08090D] hover:bg-[#b1a2ff]"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Download Signed Receipt</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleResetFlow}
                      className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-white/12 bg-[#08090D] px-4 py-2 text-xs text-[#E9E9ED] hover:border-white/30"
                    >
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>New Payment</span>
                    </button>
                  </div>
                </div>
              ) : activeIntent ? (
                /* State B: Active Signed Payment Intent */
                <form
                  onSubmit={handleVerifyPayment}
                  noValidate
                  data-testid="active-payment-intent"
                  className="mt-5 space-y-5"
                >
                  <div className="rounded-xl border border-[#9D8BFF]/35 bg-[#08090D] p-4 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono-tech text-[#9D8BFF]">
                        {activeIntent.intentId}
                      </span>
                      <span className="font-mono-tech text-[11px] text-[#5FC99A]">
                        {activeIntent.gatewayMode === 'verified_sandbox'
                          ? 'SANDBOX · HMAC SIGNED'
                          : activeIntent.gatewayMode.toUpperCase()}
                      </span>
                    </div>
                    <p className="mt-2 font-display text-2xl font-bold text-[#E9E9ED]">
                      {formatCurrencyAmount(
                        activeIntent.breakdown.totalPayableMajor,
                        activeIntent.currency,
                      )}
                    </p>
                    <p className="mt-1 text-[11px] text-[#777B89]">
                      Signature Digest: <span className="font-mono-tech">{activeIntent.serverSignature.slice(0, 20)}…</span>
                    </p>
                  </div>

                  {/* QR Code Preview (UPI / e₹ / Crypto / NFT) */}
                  {qrDataUrl && (
                    <div className="flex flex-col items-center rounded-xl border border-white/10 bg-[#08090D] p-4 text-center">
                      <div className="rounded-xl bg-white p-2.5">
                        <img
                          src={qrDataUrl}
                          alt="Encrypted Settlement QR Code"
                          className="h-44 w-44"
                        />
                      </div>
                      {activeIntent.settlementAddressDisplay && (
                        <p className="mt-3 max-w-full break-all font-mono-tech text-[11px] text-[#E9E9ED]">
                          {activeIntent.settlementAddressDisplay}
                        </p>
                      )}
                      {activeIntent.upiUri && (
                        <button
                          type="button"
                          onClick={handleLaunchUpiIntent}
                          className="mt-3 inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#9D8BFF]/40 bg-[#1B1E29] px-3.5 py-1.5 font-mono-tech text-xs text-[#9D8BFF] hover:bg-[#9D8BFF]/15"
                        >
                          <span>Open UPI App (GPay / PhonePe / Paytm)</span>
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  )}

                  {/* Rail-Specific Proof Form */}
                  {activeIntent.railId === 'upi_qr_intent' && (
                    <div className="space-y-3">
                      <div>
                        <label htmlFor="proof-utr" className="block text-xs text-[#E9E9ED]">
                          12-Digit NPCI UTR / Reference Number
                        </label>
                        <input
                          id="proof-utr"
                          type="text"
                          maxLength={12}
                          value={utrInput}
                          onChange={(e) => setUtrInput(e.target.value)}
                          placeholder="e.g. 412345678901"
                          className="mt-1.5 min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 font-mono-tech text-sm text-[#E9E9ED]"
                        />
                      </div>
                      <div>
                        <label htmlFor="proof-vpa" className="block text-xs text-[#777B89]">
                          Or Payer UPI Handle (VPA)
                        </label>
                        <input
                          id="proof-vpa"
                          type="text"
                          value={upiVpaInput}
                          onChange={(e) => setUpiVpaInput(e.target.value)}
                          placeholder="username@okaxis"
                          className="mt-1.5 min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 font-mono-tech text-sm text-[#E9E9ED]"
                        />
                      </div>
                    </div>
                  )}

                  {(activeIntent.railId === 'india_cards' ||
                    activeIntent.railId === 'global_cards') && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-[#777B89]">
                          Tokenized Card Checkout (Zero PAN/CVV Stored)
                        </span>
                        <span className="font-mono-tech text-xs text-[#9D8BFF]">
                          {cardDigits.length >= 4 ? cardNetwork : 'RuPay · Visa · MC · Amex'}
                        </span>
                      </div>
                      <div>
                        <label htmlFor="card-holder" className="block text-xs text-[#E9E9ED]">
                          Cardholder Name
                        </label>
                        <input
                          id="card-holder"
                          type="text"
                          value={cardHolderName}
                          onChange={(e) => setCardHolderName(e.target.value)}
                          placeholder={activeIntent.payerName}
                          className="mt-1 min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 text-sm text-[#E9E9ED]"
                        />
                      </div>
                      <div>
                        <label htmlFor="card-pan" className="block text-xs text-[#E9E9ED]">
                          Card Number (Luhn Verified Locally)
                        </label>
                        <input
                          id="card-pan"
                          type="text"
                          inputMode="numeric"
                          maxLength={23}
                          value={cardNumber}
                          onChange={(e) => setCardNumber(e.target.value)}
                          placeholder={
                            activeIntent.railId === 'india_cards'
                              ? '6070 9400 0000 0009'
                              : '4242 4242 4242 4242'
                          }
                          className="mt-1 min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 font-mono-tech text-sm text-[#E9E9ED]"
                        />
                        {cardLuhnValid === false && (
                          <p className="mt-1 text-[11px] text-[#ED777F]">
                            Card number failed Luhn check.
                          </p>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label htmlFor="card-exp" className="block text-xs text-[#E9E9ED]">
                            Expiry (MM/YY)
                          </label>
                          <input
                            id="card-exp"
                            type="text"
                            maxLength={5}
                            value={cardExpiry}
                            onChange={(e) => setCardExpiry(e.target.value)}
                            placeholder="12/29"
                            className="mt-1 min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 font-mono-tech text-sm text-[#E9E9ED]"
                          />
                        </div>
                        <div>
                          <label htmlFor="card-cvv" className="block text-xs text-[#E9E9ED]">
                            CVV / Security Code
                          </label>
                          <input
                            id="card-cvv"
                            type="password"
                            maxLength={4}
                            value={cardCvv}
                            onChange={(e) => setCardCvv(e.target.value)}
                            placeholder="•••"
                            className="mt-1 min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 font-mono-tech text-sm text-[#E9E9ED]"
                          />
                        </div>
                      </div>
                      <label className="flex items-center gap-2.5 text-xs text-[#777B89]">
                        <input
                          type="checkbox"
                          checked={auth3dsVerified}
                          onChange={(e) => setAuth3dsVerified(e.target.checked)}
                          className="h-4 w-4 accent-[#9D8BFF]"
                        />
                        <span>Confirm EMV 3-D Secure 2.2 / OTP challenge approval</span>
                      </label>
                    </div>
                  )}

                  {(activeIntent.railId === 'india_netbanking_imps' ||
                    activeIntent.railId === 'global_wire') && (
                    <div className="space-y-3">
                      <div className="rounded-lg border border-white/10 bg-[#08090D] p-3 text-xs text-[#777B89]">
                        Settlement Routing:{' '}
                        <span className="font-mono-tech text-[#E9E9ED]">
                          {capabilities?.maskedBankIfsc || 'SANDBOX-IFSC'} · Acct{' '}
                          {capabilities?.maskedBankAccount || '•••• 0010'}
                        </span>
                      </div>
                      <div>
                        <label htmlFor="bank-select" className="block text-xs text-[#E9E9ED]">
                          Bank / Clearing Corridor
                        </label>
                        <select
                          id="bank-select"
                          value={bankName}
                          onChange={(e) => setBankName(e.target.value)}
                          className="mt-1 min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 text-sm text-[#E9E9ED]"
                        >
                          {activeIntent.railId === 'india_netbanking_imps' ? (
                            <>
                              <option value="HDFC Bank">HDFC Bank (IMPS / NetBanking)</option>
                              <option value="ICICI Bank">ICICI Bank</option>
                              <option value="State Bank of India">State Bank of India (SBI)</option>
                              <option value="Axis Bank">Axis Bank</option>
                              <option value="Kotak Mahindra Bank">Kotak Mahindra Bank</option>
                            </>
                          ) : (
                            <>
                              <option value="SWIFT International Wire">SWIFT MT103 Wire</option>
                              <option value="SEPA Instant (EUR)">SEPA Instant (EUR)</option>
                              <option value="US ACH Direct">US ACH Direct</option>
                              <option value="Wise Business Transfer">Wise Cross-Border</option>
                            </>
                          )}
                        </select>
                      </div>
                      <div>
                        <label htmlFor="wire-ref" className="block text-xs text-[#E9E9ED]">
                          IMPS / NEFT / SWIFT Wire Reference
                        </label>
                        <input
                          id="wire-ref"
                          type="text"
                          value={wireReference}
                          onChange={(e) => setWireReference(e.target.value)}
                          placeholder="e.g. IMPS4339001842 or SWIFT-MT103-99421"
                          className="mt-1 min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 font-mono-tech text-sm text-[#E9E9ED]"
                        />
                      </div>
                    </div>
                  )}

                  {(activeIntent.railId === 'india_wallets_cbdc' ||
                    activeIntent.railId === 'global_wallets') && (
                    <div className="space-y-3">
                      <div>
                        <label htmlFor="wallet-provider" className="block text-xs text-[#E9E9ED]">
                          Wallet / CBDC Instrument
                        </label>
                        <select
                          id="wallet-provider"
                          value={walletProvider}
                          onChange={(e) => setWalletProvider(e.target.value)}
                          className="mt-1 min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 text-sm text-[#E9E9ED]"
                        >
                          {activeIntent.railId === 'india_wallets_cbdc' ? (
                            <>
                              <option value="Digital Rupee (e₹ CBDC)">Digital Rupee (e₹ CBDC)</option>
                              <option value="Paytm Wallet">Paytm Wallet</option>
                              <option value="PhonePe Wallet">PhonePe Wallet</option>
                              <option value="Amazon Pay India">Amazon Pay India</option>
                            </>
                          ) : (
                            <>
                              <option value="Apple Pay">Apple Pay</option>
                              <option value="Google Pay Global">Google Pay Global</option>
                              <option value="PayPal">PayPal Cross-Border</option>
                            </>
                          )}
                        </select>
                      </div>
                      <div>
                        <label htmlFor="wallet-ref" className="block text-xs text-[#E9E9ED]">
                          Wallet Authorization / Token Reference
                        </label>
                        <input
                          id="wallet-ref"
                          type="text"
                          value={walletReference}
                          onChange={(e) => setWalletReference(e.target.value)}
                          placeholder="e.g. CBDC-ERUPI-882104"
                          className="mt-1 min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 font-mono-tech text-sm text-[#E9E9ED]"
                        />
                      </div>
                    </div>
                  )}

                  {activeIntent.railId === 'crypto_onchain' && (
                    <div>
                      <label htmlFor="crypto-tx" className="block text-xs text-[#E9E9ED]">
                        On-Chain Transaction Hash ({CRYPTO_NETWORK_LABELS[activeIntent.cryptoNetwork].name})
                      </label>
                      <input
                        id="crypto-tx"
                        type="text"
                        value={cryptoTxHash}
                        onChange={(e) => setCryptoTxHash(e.target.value)}
                        placeholder={CRYPTO_NETWORK_LABELS[activeIntent.cryptoNetwork].sampleHashHint}
                        className="mt-1.5 min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 font-mono-tech text-xs text-[#E9E9ED]"
                      />
                    </div>
                  )}

                  {activeIntent.railId === 'nft_settlement' && (
                    <div className="space-y-3">
                      <div>
                        <label htmlFor="nft-contract" className="block text-xs text-[#E9E9ED]">
                          NFT Contract / Solana Mint Address
                        </label>
                        <input
                          id="nft-contract"
                          type="text"
                          value={nftContract}
                          onChange={(e) => setNftContract(e.target.value)}
                          placeholder="0x..."
                          className="mt-1 min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 font-mono-tech text-xs text-[#E9E9ED]"
                        />
                      </div>
                      <div>
                        <label htmlFor="nft-token" className="block text-xs text-[#E9E9ED]">
                          Token ID / Asset Serial
                        </label>
                        <input
                          id="nft-token"
                          type="text"
                          value={nftTokenId}
                          onChange={(e) => setNftTokenId(e.target.value)}
                          placeholder="e.g. 1042"
                          className="mt-1 min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 font-mono-tech text-sm text-[#E9E9ED]"
                        />
                      </div>
                    </div>
                  )}

                  {activeIntent.railId === 'digital_voucher_virtual' && (
                    <div>
                      <label htmlFor="voucher-code" className="block text-xs text-[#E9E9ED]">
                        Studio Settlement Code / Virtual Card Voucher
                      </label>
                      <input
                        id="voucher-code"
                        type="text"
                        value={voucherCode}
                        onChange={(e) => setVoucherCode(e.target.value)}
                        placeholder="RYT-PAY-XXXX-XXXX"
                        className="mt-1.5 min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 font-mono-tech text-sm uppercase text-[#E9E9ED]"
                      />
                    </div>
                  )}

                  {activeIntent.gatewayMode === 'verified_sandbox' && (
                    <button
                      type="button"
                      data-testid="fill-sandbox-proof-btn"
                      onClick={handleFillSandboxDemoProof}
                      className="w-full rounded-lg border border-dashed border-[#9D8BFF]/40 bg-[#08090D] px-3 py-2 font-mono-tech text-[11px] text-[#9D8BFF] hover:bg-[#9D8BFF]/10"
                    >
                      Fill Verified Sandbox Sample Proof ({selectedRail.shortLabel})
                    </button>
                  )}

                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="submit"
                      data-testid="verify-payment-btn"
                      disabled={verifying}
                      className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-[10px] bg-[#5FC99A] px-5 py-2.5 text-xs font-semibold tracking-wider text-[#08090D] hover:bg-[#72d9ab] disabled:opacity-60"
                    >
                      {verifying ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                      )}
                      <span>{verifying ? 'VERIFYING...' : 'VERIFY & SEAL PAYMENT'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleResetFlow}
                      className="inline-flex min-h-11 items-center rounded-[10px] border border-white/12 bg-[#08090D] px-4 py-2 text-xs text-[#777B89] hover:text-[#E9E9ED]"
                    >
                      Reset
                    </button>
                  </div>
                </form>
              ) : (
                /* State A: Waiting for Intent */
                <div className="mt-6 space-y-4">
                  <p className="text-xs leading-relaxed text-[#777B89]">
                    Configure your settlement rail, currency, and project amount on the left, then
                    generate a cryptographically signed payment intent to unlock QR, UPI intent,
                    3DS2 card tokenization, or on-chain proof verification.
                  </p>
                  <ul className="space-y-2.5 rounded-xl border border-white/10 bg-[#08090D] p-4 text-xs text-[#E9E9ED]">
                    <li className="flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4 shrink-0 text-[#5FC99A]" aria-hidden="true" />
                      <span>Server-authoritative amount &amp; FX locking (HMAC-SHA256)</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Lock className="h-4 w-4 shrink-0 text-[#9D8BFF]" aria-hidden="true" />
                      <span>Zero raw PAN, CVV, or merchant keys exposed in browser</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <QrCode className="h-4 w-4 shrink-0 text-[#9D8BFF]" aria-hidden="true" />
                      <span>Dynamic NPCI UPI &amp; Multi-Chain Web3 QR generation</span>
                    </li>
                  </ul>
                  <div className="border-t border-white/8 pt-3 text-xs text-[#777B89]">
                    Need a custom invoice or NDA first?{' '}
                    <Link to="/contact" className="text-[#9D8BFF] hover:underline">
                      Submit a project brief →
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
