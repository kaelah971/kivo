'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowDownToLine,
  Check,
  CircleCheck,
  Coins,
  Copy,
  Info,
  Loader2,
  Radio,
  ShieldCheck,
} from 'lucide-react';
import { Sheet } from '@/components/ui';
import { TEAL_CARD_CLASS, TealRings } from '@/components/TealCard';
import { useWallet } from '@/context/WalletContext';
import { formatUsd } from '@/lib/currency';
import { shortAddress } from '@/lib/address';
import { cn } from '@/lib/format';

interface LiveInvoice {
  invoice: string;
  paymentHash: string;
  amountUsd: number;
  expiresAt: string;
}

interface ReceivedInfo {
  amountUsd: number;
  paymentHash: string;
}

/**
 * "Add money" sheet — Ren-style receive screen for Kivo.
 *
 * - Every wallet shows its own unique Fiber-style address (teal card, QR, copy).
 * - Live mode (local fnn nodes reachable): creates a real, single-use Fiber
 *   invoice on Kivo's recipient node for an amount; when another Fiber wallet
 *   pays it, the node reports `Paid` and the Kivo balance is credited.
 * - Demo mode (Interactive Sandbox / hosted demo): clearly labelled; no address
 *   can receive from outside, nothing pretends to be live — offers Test Dollars.
 */
export default function AddMoneySheet({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { walletAddress, fiberMode, fiberLoading, creditFiberReceive, notify } = useWallet();
  const [amount, setAmount] = useState('10');
  const [creating, setCreating] = useState(false);
  const [invoice, setInvoice] = useState<LiveInvoice | null>(null);
  const [nodeStatus, setNodeStatus] = useState<string | null>(null);
  const [received, setReceived] = useState<ReceivedInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<'address' | 'invoice' | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const copyTimer = useRef<number | null>(null);

  const live = fiberMode === 'live' && !fiberLoading;

  /* Fresh state every time the sheet opens. */
  useEffect(() => {
    if (!open) return;
    setAmount('10');
    setCreating(false);
    setInvoice(null);
    setNodeStatus(null);
    setReceived(null);
    setError(null);
    setCopied(null);
    setNow(Date.now());
  }, [open]);

  useEffect(
    () => () => {
      if (copyTimer.current) window.clearTimeout(copyTimer.current);
    },
    [],
  );

  const remainingSec = invoice
    ? Math.max(0, Math.ceil((new Date(invoice.expiresAt).getTime() - now) / 1000))
    : 0;
  const expired = Boolean(invoice && remainingSec <= 0);
  const minutes = String(Math.floor(remainingSec / 60)).padStart(2, '0');
  const seconds = String(remainingSec % 60).padStart(2, '0');

  /* 1-second tick for the invoice countdown. */
  useEffect(() => {
    if (!open || !invoice || received || expired) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [open, invoice, received, expired]);

  /* Poll the recipient node for payment; credit the balance once `Paid`. */
  useEffect(() => {
    if (!open || !invoice || received || expired) return;
    let cancelled = false;
    let inFlight = false;
    const { paymentHash, amountUsd } = invoice;

    async function check() {
      if (cancelled || inFlight) return;
      inFlight = true;
      try {
        const res = await fetch(
          `/api/fiber/receive?paymentHash=${encodeURIComponent(paymentHash)}`,
          { cache: 'no-store' },
        );
        if (!res.ok) return;
        const data = (await res.json()) as { status?: string; paid?: boolean };
        if (cancelled) return;
        if (data.status) setNodeStatus(data.status);
        if (data.paid) {
          const result = creditFiberReceive({
            amountUsd,
            paymentHash,
            description: 'Paid on Fiber Testnet',
          });
          if (result.ok) {
            setReceived({ amountUsd, paymentHash });
            setInvoice(null);
          }
        }
      } catch {
        /* Transient poll failure — keep waiting; the countdown still bounds it. */
      } finally {
        inFlight = false;
      }
    }

    void check();
    const timer = window.setInterval(() => void check(), 2000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [open, invoice, received, expired, creditFiberReceive]);

  async function copyText(text: string, field: 'address' | 'invoice') {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(field);
      if (copyTimer.current) window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => {
        setCopied((current) => (current === field ? null : current));
      }, 1700);
    } catch {
      notify('Could not copy automatically — select the text and copy it manually.');
    }
  }

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0) {
      setError('Enter an amount greater than $0.00.');
      return;
    }
    if (value > 10000) {
      setError('Keep receive invoices at $10,000.00 or less.');
      return;
    }
    setCreating(true);
    setError(null);
    setNodeStatus(null);
    setCopied(null);
    try {
      const res = await fetch('/api/fiber/receive', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amountUsd: Math.round(value * 100) / 100,
          description: 'Kivo receive · Fiber wallet',
        }),
      });
      const data = (await res.json()) as {
        invoice?: string;
        paymentHash?: string;
        amountUsd?: number;
        expiresAt?: string;
        error?: string;
      };
      if (!res.ok || !data.invoice || !data.paymentHash) {
        throw new Error(data.error || 'Could not create the receive invoice.');
      }
      setNow(Date.now());
      setInvoice({
        invoice: data.invoice,
        paymentHash: data.paymentHash,
        amountUsd: data.amountUsd ?? Math.round(value * 100) / 100,
        expiresAt: data.expiresAt ?? new Date(Date.now() + 900_000).toISOString(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create the receive invoice.');
    } finally {
      setCreating(false);
    }
  }

  function resetInvoice() {
    setInvoice(null);
    setNodeStatus(null);
    setError(null);
    setCopied(null);
    setReceived(null);
  }

  return (
    <Sheet open={open} onClose={onClose} title="Add money">
      {/* Mode banner at the very top of the sheet */}
      {live ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-2xl border border-mint/25 bg-mint/[0.08] px-3.5 py-3"
        >
          <span className="chip shrink-0 border-mint/35 bg-mint/10 text-mint">
            <Radio className="h-3 w-3" /> Live Fiber Testnet
          </span>
          <p className="text-[11.5px] leading-relaxed text-[#B9F3D6]">
            Connected to Kivo’s local Fiber node. Create a one-time invoice below — when another
            Fiber wallet pays it on testnet, your Kivo balance is credited.
          </p>
        </div>
      ) : (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-2xl border border-warn/30 bg-warn/[0.08] px-3.5 py-3"
        >
          <span className="chip shrink-0 border-warn/35 bg-warn/10 text-warn">
            <Info className="h-3 w-3" /> Demo mode
          </span>
          <p className="text-[11.5px] leading-relaxed text-[#F0D2A5]">
            Card, bank and live Fiber top-ups aren’t connected on this hosted demo. Nothing can
            arrive at your address from outside — add Test Dollars to try the wallet.
          </p>
        </div>
      )}

      <div className="mt-4">
        <h2 className="text-[24px] font-extrabold leading-tight tracking-[-0.03em] text-cream">
          Send USD on Fiber to <span className="text-butter-300">your address</span>
        </h2>
        <p className="mt-1.5 text-[12.5px] leading-relaxed text-cream-dim">
          {live
            ? 'Card and bank top-ups are coming to Kivo. For now, receive from another Fiber wallet on testnet — pick an amount to create a one-time invoice.'
            : 'Card and bank top-ups are coming to Kivo. On this demo your address shows where funds will land once live Fiber receiving is connected.'}
        </p>
      </div>

      {/* Unique wallet address — teal card design */}
      <section aria-label="Your address on Fiber" className={cn(TEAL_CARD_CLASS, 'mt-4 p-4')}>
        <TealRings />
        <div className="relative flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-[#0A241F]/75">Your address on Fiber</p>
            <span className="chip mt-1.5 border-[#0A241F]/25 bg-[#0A241F]/[0.07] text-[#0A241F]">
              Fiber Testnet
            </span>
            <p
              className="mt-1.5 break-all font-mono text-[17px] font-extrabold tracking-[-0.01em] text-[#0A241F]"
              title={walletAddress}
            >
              {shortAddress(walletAddress)}
            </p>
            <button
              type="button"
              onClick={() => void copyText(walletAddress, 'address')}
              aria-label="Copy wallet address"
              className="mt-2 inline-flex h-9 items-center gap-1.5 rounded-full border border-[#0A241F]/25 bg-[#0A241F]/[0.07] px-3.5 text-[12px] font-bold text-[#0A241F] transition-colors hover:bg-[#0A241F]/[0.12] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A241F]/50"
            >
              {copied === 'address' ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copied === 'address' ? 'Copied' : 'Copy'}
            </button>
          </div>
          <div
            className="shrink-0 rounded-2xl bg-white p-2 shadow-[0_12px_28px_-16px_rgba(0,0,0,0.5)]"
            aria-label={`QR code for address ${shortAddress(walletAddress)}`}
          >
            <QRCodeSVG
              value={walletAddress}
              size={92}
              level="M"
              bgColor="#FFFFFF"
              fgColor="#0B100E"
            />
          </div>
        </div>
        <p className="relative mt-3 text-[10.5px] leading-relaxed text-[#0A241F]/65">
          Unique to your wallet — every Kivo signup gets one. Fiber payments arrive as one-time
          invoices to Kivo’s recipient node rather than by sending to this address directly;
          per-user Fiber nodes are coming soon.
        </p>
      </section>

      {received ? (
        <section
          role="status"
          aria-label="Received on Fiber"
          className="mt-4 rounded-[24px] border border-mint/30 bg-mint/[0.08] p-4"
        >
          <div className="flex items-center gap-2 text-mint">
            <CircleCheck className="h-5 w-5" />
            <p className="text-[13px] font-bold">Received on Fiber</p>
          </div>
          <p className="tabular mt-2 text-[32px] font-semibold leading-none tracking-[-0.04em] text-mint">
            +{formatUsd(received.amountUsd)}
          </p>
          <p className="mt-2 text-[12px] leading-relaxed text-[#B9F3D6]">
            Paid on Fiber Testnet and credited to your Kivo balance.
          </p>
          <p className="mt-2 break-all font-mono text-[10.5px] leading-relaxed text-cream-mute">
            {received.paymentHash}
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={resetInvoice}
              className="btn-secondary h-11 text-[12.5px]"
            >
              New invoice
            </button>
            <button type="button" onClick={onClose} className="btn-primary h-11 text-[12.5px]">
              Done
            </button>
          </div>
        </section>
      ) : live ? (
        <section aria-label="Receive on Fiber" className="card mt-4 p-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[14px] font-bold text-cream">Receive on Fiber</h3>
            <span className="chip border-mint/30 bg-mint/10 text-mint">
              <ArrowDownToLine className="h-3 w-3" /> One-time invoice
            </span>
          </div>

          {invoice ? (
            <>
              {expired ? (
                <p
                  role="alert"
                  className="mt-3 rounded-2xl border border-warn/30 bg-warn/10 px-3.5 py-3 text-[12px] leading-relaxed text-[#F0D2A5]"
                >
                  This invoice expired before it was paid. Create a new one to receive.
                </p>
              ) : (
                <div className="mt-3 flex items-start gap-3">
                  <div
                    className="shrink-0 rounded-2xl bg-white p-2 shadow-[0_12px_28px_-16px_rgba(0,0,0,0.5)]"
                    aria-label="QR code for Fiber receive invoice"
                  >
                    <QRCodeSVG
                      value={invoice.invoice}
                      size={136}
                      level="L"
                      bgColor="#FFFFFF"
                      fgColor="#0B100E"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-cream-mute">
                      Amount to receive
                    </p>
                    <p className="tabular text-[24px] font-semibold leading-tight tracking-[-0.03em] text-cream">
                      {formatUsd(invoice.amountUsd)}
                    </p>
                    <p className="tabular mt-1 text-[11.5px] font-semibold text-mint">
                      Expires in {minutes}:{seconds}
                    </p>
                    <p className="mt-1.5 flex items-start gap-1.5 text-[11px] leading-relaxed text-cream-dim">
                      <Loader2 className="mt-0.5 h-3.5 w-3.5 shrink-0 animate-spin text-butter-300" />
                      <span>
                        Waiting for payment on Fiber…
                        {nodeStatus && nodeStatus.toLowerCase() !== 'open' ? ` (${nodeStatus})` : ''}
                      </span>
                    </p>
                  </div>
                </div>
              )}

              <div className="mt-3 rounded-2xl border border-white/[0.07] bg-black/25 px-3.5 py-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-cream-mute">
                    Fiber invoice
                  </span>
                  <button
                    type="button"
                    onClick={() => void copyText(invoice.invoice, 'invoice')}
                    aria-label="Copy Fiber invoice"
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold transition-colors',
                      copied === 'invoice'
                        ? 'border-mint/40 bg-mint/10 text-mint'
                        : 'border-white/10 bg-white/[0.04] text-cream-dim hover:bg-white/[0.08] hover:text-cream',
                    )}
                  >
                    {copied === 'invoice' ? (
                      <Check className="h-3 w-3" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    {copied === 'invoice' ? 'Copied' : 'Copy invoice'}
                  </button>
                </div>
                <p
                  data-testid="receive-invoice"
                  className="mt-2 max-h-[88px] overflow-y-auto break-all font-mono text-[10px] leading-relaxed text-cream-dim"
                >
                  {invoice.invoice}
                </p>
              </div>

              <button
                type="button"
                onClick={resetInvoice}
                className={cn(
                  'mt-3 h-10 w-full text-[12px]',
                  expired ? 'btn-primary' : 'btn-secondary',
                )}
              >
                {expired ? 'Create new invoice' : 'New invoice'}
              </button>
            </>
          ) : (
            <form onSubmit={handleCreate} className="mt-3">
              <label htmlFor="add-money-amount" className="label">
                Amount to receive (Test Dollars)
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[15px] font-semibold text-cream-mute">
                  $
                </span>
                <input
                  id="add-money-amount"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ''))}
                  inputMode="decimal"
                  placeholder="10.00"
                  autoComplete="off"
                  className="field h-12 pl-8 text-[15px]"
                />
              </div>
              {error ? (
                <p
                  role="alert"
                  className="mt-2 rounded-2xl border border-danger/25 bg-danger/10 px-3.5 py-2.5 text-[12px] font-semibold leading-relaxed text-[#FFC7C7]"
                >
                  {error}
                </p>
              ) : null}
              <button
                type="submit"
                disabled={creating}
                className="btn-primary mt-3 h-12 w-full text-[13.5px]"
              >
                {creating ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ArrowDownToLine className="h-4 w-4" />
                )}
                {creating ? 'Creating invoice…' : 'Create receive invoice'}
              </button>
              <p className="mt-2 text-[10.5px] leading-relaxed text-cream-mute">
                One-time invoice on Kivo’s recipient Fiber node · valid for 15 minutes · Testnet
                only (1 Test Dollar = 1 CKB in this local demo).
              </p>
            </form>
          )}
        </section>
      ) : (
        <section className="card mt-4 p-4">
          <p className="text-[12px] leading-relaxed text-cream-dim">
            In demo mode you can still try the wallet with{' '}
            <span className="font-semibold text-cream">Test Dollars</span> — demo USD units, not
            real money.
          </p>
          <Link href="/faucet" onClick={onClose} className="btn-primary mt-3 h-12 w-full text-[13.5px]">
            <Coins className="h-4 w-4" /> Add Test Dollars
          </Link>
        </section>
      )}

      <p className="mt-3 flex items-start gap-2 text-[10.5px] leading-relaxed text-cream-mute">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-mint" />
        <span>
          {live
            ? 'Live Fiber Testnet only. A payment counts once the recipient node reports the invoice as Paid; the same payment hash can never be credited twice. Card, bank and exchange top-ups are coming soon.'
            : 'Interactive Sandbox · no testnet funds move and nothing can be sent to this address from outside in demo mode.'}
        </span>
      </p>
    </Sheet>
  );
}
