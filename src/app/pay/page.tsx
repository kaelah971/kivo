'use client';

import { Suspense, useCallback, useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'next/navigation';
import { QRCodeSVG } from 'qrcode.react';
import {
  Check,
  Copy,
  Fingerprint,
  Loader2,
  QrCode,
  RefreshCw,
  Send,
  Share2,
  ShieldAlert,
  ShieldCheck,
  TriangleAlert,
} from 'lucide-react';
import ModeBadge from '@/components/ModeBadge';
import PageHeader from '@/components/PageHeader';
import { Sheet } from '@/components/ui';
import { useWallet } from '@/context/WalletContext';
import { formatMoney, formatRuleUsd, formatUsd } from '@/lib/currency';
import { avatarFor, cn } from '@/lib/format';
import { describePasskeyError, verifyPasskey } from '@/lib/webauthn';
import type { InvoiceApiResponse } from '@/lib/fiber/types';

const CONTACTS = ['Sam', 'Ada', 'Budi', 'Wanjiku'];

const QUICK_AMOUNTS = [1, 2, 5, 10, 25];

type Tab = 'send' | 'receive';

function ReceiveTab() {
  const { currency } = useWallet();
  const [amount, setAmount] = useState('10');
  const [invoice, setInvoice] = useState<InvoiceApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [shareNote, setShareNote] = useState<string | null>(null);

  const requestAmount = Number(amount);
  const validAmount = Number.isFinite(requestAmount) && requestAmount > 0;

  const generate = useCallback(async (value: number) => {
    setLoading(true);
    setError(null);
    setCopied(false);
    setShareNote(null);
    try {
      const res = await fetch('/api/fiber/invoice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amountUsd: Math.round(value * 100) / 100,
          description: 'Kivo receive request',
        }),
      });
      if (!res.ok) throw new Error(`Invoice request failed (${res.status})`);
      const data = (await res.json()) as InvoiceApiResponse;
      setInvoice(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not create an invoice.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void generate(10);
  }, [generate]);

  async function copyInvoice() {
    if (!invoice) return;
    try {
      await navigator.clipboard.writeText(invoice.invoice);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setError('Could not copy automatically — select the invoice text and copy it manually.');
    }
  }

  async function shareInvoice() {
    if (!invoice) return;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'Kivo payment request',
          text: `Pay me ${formatUsd(invoice.amountUsd)} Test Dollars on Kivo: ${invoice.invoice}`,
        });
      } catch {
        /* user cancelled share sheet */
      }
    } else {
      setShareNote('Sharing is not available in this browser — copy the invoice instead.');
    }
  }

  return (
    <div className="space-y-4">
      <div className="card p-4">
        <label htmlFor="receive-amount" className="label">
          Request amount (Test Dollars)
        </label>
        <div className="flex gap-2">
          <div className="relative min-w-0 flex-1">
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[15px] font-semibold text-cream-mute">
              $
            </span>
            <input
              id="receive-amount"
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ''))}
              inputMode="decimal"
              placeholder="10.00"
              className="field pl-8"
            />
          </div>
          <button
            type="button"
            onClick={() => validAmount && void generate(requestAmount)}
            disabled={loading || !validAmount}
            className="btn-secondary h-[50px] shrink-0 px-4 text-[12.5px]"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            Generate
          </button>
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-cream-mute">
          Requested in Test Dollars (demo USD units).
          {currency !== 'USD' && validAmount
            ? ` ≈ ${formatMoney(requestAmount, currency)} at the reference rate.`
            : ''}
        </p>
      </div>

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-2xl border border-danger/30 bg-danger/10 px-3.5 py-3 text-[12px] font-semibold leading-relaxed text-[#FFC7C7]"
        >
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      {invoice ? (
        <div className="card relative overflow-hidden p-4">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-butter/[0.16] blur-[50px]"
          />
          <div className="relative flex items-center justify-between gap-2">
            <span className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-cream-mute">
              Your receive QR
            </span>
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold',
                invoice.sandbox
                  ? 'border-warn/30 bg-warn/10 text-warn'
                  : 'border-mint/30 bg-mint/10 text-mint',
              )}
            >
              <span
                className={cn(
                  'h-1.5 w-1.5 rounded-full',
                  invoice.sandbox ? 'bg-warn' : 'bg-mint',
                )}
              />
              {invoice.sandbox ? 'Interactive Sandbox invoice' : 'Live Fiber Testnet invoice'}
            </span>
          </div>

          <p className="relative mt-2 text-[32px] font-bold leading-none tracking-[-0.035em] text-cream">
            {formatUsd(invoice.amountUsd)}
          </p>
          <p className="relative mt-1.5 text-[11.5px] font-medium text-cream-dim">
            Test Dollars
            {currency !== 'USD'
              ? ` · ≈ ${formatMoney(invoice.amountUsd, currency)}`
              : ' · demo USD units'}
          </p>

          <div className="relative mt-4 flex justify-center">
            <div className="rounded-[24px] bg-white p-3 shadow-[0_16px_40px_-20px_rgba(0,0,0,0.8)]">
              <QRCodeSVG
                value={invoice.invoice}
                size={188}
                level="L"
                bgColor="#FFFFFF"
                fgColor="#0B100E"
              />
            </div>
          </div>

          <div className="relative mt-4 rounded-2xl border border-white/[0.07] bg-black/25 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-cream-mute">
                Fiber invoice
              </span>
              <button
                type="button"
                onClick={copyInvoice}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold transition-colors',
                  copied
                    ? 'border-mint/40 bg-mint/10 text-mint'
                    : 'border-white/10 bg-white/[0.04] text-cream-dim hover:bg-white/[0.08] hover:text-cream',
                )}
              >
                {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <p className="mt-1.5 break-all font-mono text-[10px] leading-relaxed text-cream-dim">
              {invoice.invoice}
            </p>
          </div>

          <div className="relative mt-3 flex gap-2">
            <button
              type="button"
              onClick={shareInvoice}
              className="btn-secondary h-10 flex-1 text-[12.5px]"
            >
              <Share2 className="h-3.5 w-3.5" /> Share request
            </button>
            <button type="button" onClick={copyInvoice} className="btn-primary h-10 flex-1 text-[12.5px]">
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              Copy invoice
            </button>
          </div>

          {shareNote ? <p className="relative mt-2 text-[11px] text-cream-mute">{shareNote}</p> : null}

          <p
            className={cn(
              'relative mt-3 flex items-start gap-2 rounded-2xl border px-3.5 py-2.5 text-[11px] leading-relaxed',
              invoice.sandbox
                ? 'border-warn/25 bg-warn/10 text-[#F0D2A5]'
                : 'border-mint/25 bg-mint/10 text-[#B9F3D6]',
            )}
          >
            {invoice.sandbox ? (
              <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            ) : (
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            )}
            <span>
              {invoice.sandbox
                ? 'Demo invoice only — not payable on Fiber Testnet. Connect a recipient fnn node to generate a real Fiber invoice.'
                : 'Live invoice created on your recipient Fiber node.'}
            </span>
          </p>
        </div>
      ) : loading ? (
        <div className="card flex items-center justify-center gap-2 px-4 py-10 text-[12.5px] text-cream-mute">
          <Loader2 className="h-4 w-4 animate-spin" /> Creating invoice…
        </div>
      ) : null}
    </div>
  );
}

function PayContent() {
  const searchParams = useSearchParams();
  const initialTab: Tab = searchParams.get('tab') === 'receive' ? 'receive' : 'send';
  const initialTo = searchParams.get('to') ?? '';

  const {
    balanceUsd,
    currency,
    rules,
    ownerSend,
    ownerBusy,
    authMethod,
    passkeyInfo,
    notify,
  } = useWallet();

  const [tab, setTab] = useState<Tab>(initialTab);
  const [payee, setPayee] = useState(initialTo);
  const [amount, setAmount] = useState('');
  const [memo, setMemo] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  useEffect(() => {
    if (initialTab === 'receive') setTab('receive');
    if (initialTo) setPayee(initialTo);
  }, [initialTab, initialTo]);

  const parsedAmount = Number(amount);
  const amountValid = Number.isFinite(parsedAmount) && parsedAmount > 0;
  const needsPasskey = amountValid && parsedAmount > rules.requirePasskeyAboveUsd;

  async function performSend() {
    setError(null);
    const res = await ownerSend(parsedAmount, payee, memo);
    if (res.ok) {
      setAmount('');
      setMemo('');
      setPayee('');
      notify('Sent — receipt opened');
    } else {
      setError(res.reason ?? res.error ?? 'Payment could not be completed.');
    }
  }

  function handleSendSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (!payee.trim()) {
      setError('Add a payee (contact name or @handle).');
      return;
    }
    if (!amountValid) {
      setError('Enter an amount greater than $0.00.');
      return;
    }
    if (needsPasskey) {
      setConfirmError(null);
      setConfirmOpen(true);
      return;
    }
    void performSend();
  }

  async function handleConfirmPasskey() {
    setConfirmError(null);
    setConfirmBusy(true);
    try {
      if (authMethod === 'webauthn' && passkeyInfo?.credentialId) {
        const ok = await verifyPasskey(passkeyInfo.credentialId);
        if (!ok) {
          setConfirmError('Passkey verification failed. Try again.');
          setConfirmBusy(false);
          return;
        }
      } else {
        await new Promise((resolve) => window.setTimeout(resolve, 420));
      }
      setConfirmBusy(false);
      setConfirmOpen(false);
      await performSend();
    } catch (e) {
      setConfirmBusy(false);
      setConfirmError(describePasskeyError(e));
    }
  }

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Pay"
        subtitle="Send Test Dollars or request them with a QR."
        right={<ModeBadge />}
      />

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Pay mode"
        className="mb-4 grid grid-cols-2 gap-1 rounded-full border border-white/10 bg-white/[0.04] p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'send'}
          onClick={() => setTab('send')}
          className={cn(
            'inline-flex items-center justify-center gap-2 rounded-full px-3 py-2.5 text-[13px] font-bold transition-all',
            tab === 'send' ? 'bg-butter text-[#211905] shadow-glowButter' : 'text-cream-dim hover:text-cream',
          )}
        >
          <Send className="h-4 w-4" /> Send
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'receive'}
          onClick={() => setTab('receive')}
          className={cn(
            'inline-flex items-center justify-center gap-2 rounded-full px-3 py-2.5 text-[13px] font-bold transition-all',
            tab === 'receive' ? 'bg-butter text-[#211905] shadow-glowButter' : 'text-cream-dim hover:text-cream',
          )}
        >
          <QrCode className="h-4 w-4" /> Receive QR
        </button>
      </div>

      {tab === 'receive' ? (
        <ReceiveTab />
      ) : (
        <form onSubmit={handleSendSubmit} className="space-y-4" noValidate>
          {/* Quick contacts */}
          <div>
            <span className="label">Quick pay</span>
            <div className="no-scrollbar -mx-1 flex gap-3 overflow-x-auto px-1 pb-1">
              {CONTACTS.map((name) => {
                const selected = payee.toLowerCase() === name.toLowerCase();
                const colors = avatarFor(name);
                return (
                  <button
                    key={name}
                    type="button"
                    onClick={() => setPayee(name)}
                    aria-pressed={selected}
                    className="group flex w-[62px] shrink-0 flex-col items-center gap-1.5 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/60"
                  >
                    <span
                      className={cn(
                        'flex h-[48px] w-[48px] items-center justify-center rounded-full text-[14px] font-extrabold shadow-[inset_0_0_0_1px_rgba(255,255,255,0.16)] transition-all group-active:scale-95',
                        selected && 'ring-2 ring-butter ring-offset-2 ring-offset-shell',
                      )}
                      style={{ backgroundColor: colors.bg, color: colors.fg }}
                    >
                      {name.slice(0, 2).toUpperCase()}
                    </span>
                    <span
                      className={cn(
                        'text-[11.5px] font-semibold',
                        selected ? 'text-cream' : 'text-cream-dim',
                      )}
                    >
                      {name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="card space-y-4 p-4">
            <div>
              <label htmlFor="pay-to" className="label">
                To
              </label>
              <input
                id="pay-to"
                value={payee}
                onChange={(e) => setPayee(e.target.value)}
                placeholder="Contact name or @handle"
                autoComplete="off"
                maxLength={60}
                className="field"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label htmlFor="pay-amount" className="label mb-0">
                  Amount (Test Dollars)
                </label>
                <span className="text-[11px] font-semibold text-cream-mute">
                  Available {formatUsd(balanceUsd)}
                </span>
              </div>
              <div className="relative">
                <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[22px] font-semibold text-cream-mute">
                  $
                </span>
                <input
                  id="pay-amount"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ''))}
                  inputMode="decimal"
                  placeholder="0.00"
                  aria-describedby="pay-amount-hint"
                  className="field h-14 pl-9 pr-4 text-[24px] font-bold tracking-[-0.02em]"
                />
              </div>
              <div id="pay-amount-hint" className="mt-2 flex items-center justify-between gap-2">
                <p className="text-[11px] text-cream-mute">
                  {amountValid && currency !== 'USD'
                    ? `≈ ${formatMoney(parsedAmount, currency)} at reference rate`
                    : 'Test Dollars are demo USD units.'}
                </p>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {QUICK_AMOUNTS.map((v) => {
                  const active = amountValid && Math.abs(parsedAmount - v) < 0.005;
                  return (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setAmount(String(v))}
                      className={cn(
                        'rounded-full border px-3 py-1.5 text-[11.5px] font-bold transition-colors',
                        active
                          ? 'border-butter/60 bg-butter/15 text-butter-300'
                          : 'border-white/10 bg-white/[0.03] text-cream-dim hover:bg-white/[0.07] hover:text-cream',
                      )}
                    >
                      ${v}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label htmlFor="pay-memo" className="label">
                Note <span className="font-medium normal-case tracking-normal text-cream-mute/80">(optional)</span>
              </label>
              <input
                id="pay-memo"
                value={memo}
                onChange={(e) => setMemo(e.target.value)}
                placeholder="What’s it for?"
                maxLength={80}
                autoComplete="off"
                className="field"
              />
            </div>
          </div>

          {needsPasskey ? (
            <div className="flex items-start gap-2.5 rounded-2xl border border-butter/25 bg-butter/[0.08] px-3.5 py-3 text-[12px] leading-relaxed text-[#F7EDC4]">
              <Fingerprint className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Passkey confirmation required — owner sends above{' '}
                <span className="font-bold">{formatRuleUsd(rules.requirePasskeyAboveUsd)}</span>.
              </span>
            </div>
          ) : null}

          {error ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-2xl border border-danger/30 bg-danger/10 px-3.5 py-3 text-[12.5px] font-semibold leading-relaxed text-[#FFC7C7]"
            >
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          ) : null}

          <button type="submit" disabled={ownerBusy} className="btn-primary h-14 w-full text-[15px]">
            {ownerBusy ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : needsPasskey ? (
              <Fingerprint className="h-5 w-5" />
            ) : (
              <Send className="h-5 w-5" />
            )}
            {ownerBusy
              ? 'Sending…'
              : needsPasskey
                ? `Confirm & Send ${amountValid ? formatUsd(parsedAmount) : ''}`
                : `Send ${amountValid ? formatUsd(parsedAmount) : ''}`.trim()}
          </button>

          <p className="px-1 text-center text-[10.5px] leading-relaxed text-cream-mute">
            Owner sends use your balance and passkey threshold — key caps &amp; allowlists apply
            only to spending keys.
          </p>
        </form>
      )}

      {/* Passkey confirmation sheet for owner sends */}
      <Sheet
        open={confirmOpen}
        onClose={() => {
          if (!confirmBusy) {
            setConfirmOpen(false);
            setConfirmError(null);
          }
        }}
        title="Confirm with passkey"
      >
        <div className="pb-1 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-butter/30 bg-butter/10 text-butter-300">
            <Fingerprint className="h-8 w-8" strokeWidth={1.8} />
          </div>
          <h2 className="mt-3 text-[20px] font-bold tracking-[-0.02em] text-cream">
            Confirm {amountValid ? formatUsd(parsedAmount) : ''} to {payee.trim() || 'payee'}
          </h2>
          <p className="mx-auto mt-1.5 max-w-[300px] text-[12.5px] leading-relaxed text-cream-dim">
            This owner send is above your {formatRuleUsd(rules.requirePasskeyAboveUsd)} passkey
            threshold in Wallet Rules.
          </p>

          {confirmError ? (
            <div
              role="alert"
              className="mt-3 flex items-start gap-2 rounded-2xl border border-danger/30 bg-danger/10 px-3.5 py-3 text-left text-[12px] font-semibold leading-relaxed text-[#FFC7C7]"
            >
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{confirmError}</span>
            </div>
          ) : null}

          <button
            type="button"
            onClick={handleConfirmPasskey}
            disabled={confirmBusy}
            className="btn-primary mt-5 h-[52px] w-full text-[14px]"
          >
            {confirmBusy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Fingerprint className="h-4 w-4" />
            )}
            {confirmBusy
              ? 'Verifying…'
              : authMethod === 'webauthn'
                ? 'Confirm with Passkey'
                : 'Confirm with Demo Passkey'}
          </button>
          <button
            type="button"
            onClick={() => {
              setConfirmOpen(false);
              setConfirmError(null);
            }}
            disabled={confirmBusy}
            className="btn-ghost mt-1 h-11 w-full text-[13px]"
          >
            Cancel
          </button>
          <p className="mt-2 text-[10.5px] leading-relaxed text-cream-mute">
            {authMethod === 'webauthn'
              ? 'Uses Face ID / Touch ID / Windows Hello via WebAuthn.'
              : 'Demo Passkey is active for this session. Real passkey confirmation uses WebAuthn.'}
          </p>
        </div>
      </Sheet>
    </div>
  );
}

export default function PayPage() {
  return (
    <Suspense
      fallback={
        <div className="card p-6 text-center text-[12.5px] text-cream-mute">Loading Pay…</div>
      }
    >
      <PayContent />
    </Suspense>
  );
}
