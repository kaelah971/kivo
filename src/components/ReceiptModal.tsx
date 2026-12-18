'use client';

import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  CircleCheck,
  Copy,
  ShieldAlert,
  ShieldCheck,
  Store,
  TriangleAlert,
} from 'lucide-react';
import { useWallet } from '@/context/WalletContext';
import { formatLocal, formatMoney, formatUsd } from '@/lib/currency';
import { PAYOUT_METHOD_LABEL, corridorRateText } from '@/lib/corridor';
import { formatDateTime, formatLatency } from '@/lib/format';
import type { WalletTransaction } from '@/lib/fiber/types';
import { Sheet } from './ui';
import { cn } from '@/lib/format';

const TYPE_LABELS: Record<WalletTransaction['type'], string> = {
  send: 'Peer-to-peer send',
  receive: 'Received',
  faucet: 'Test Dollars faucet',
  allowance_spend: 'Family allowance',
  agent_spend: 'Agent key spend',
  card_topup: 'Dollar Card top-up',
  card_spend: 'Dollar Card payment',
  savings_deposit: 'Savings deposit',
  savings_withdraw: 'Savings withdrawal',
  savings_payout: 'Family savings payout',
  shop_sale: 'Shop sale',
  shop_withdraw: 'Shop withdrawal',
};

function DetailRow({
  label,
  children,
  muted,
}: {
  label: string;
  children: React.ReactNode;
  muted?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-black/[0.06] py-3 last:border-b-0">
      <span className="shrink-0 pt-0.5 text-[12px] font-semibold text-cream-mute">{label}</span>
      <span
        className={cn(
          'min-w-0 break-words text-right text-[12.5px] font-semibold',
          muted ? 'text-cream-dim' : 'text-cream',
        )}
      >
        {children}
      </span>
    </div>
  );
}

export default function ReceiptModal() {
  const { activeReceipt, closeReceipt, currency, keys, card, notify } = useWallet();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCopied(false);
  }, [activeReceipt?.id]);

  if (!activeReceipt) return null;

  const tx = activeReceipt;
  const refused = tx.status === 'refused';
  const isFaucet = tx.type === 'faucet';
  const isCardSpend = tx.type === 'card_spend';
  const isCardTopup = tx.type === 'card_topup';
  const isCard = isCardSpend || isCardTopup;
  const isSavingsDeposit = tx.type === 'savings_deposit';
  const isSavingsWithdraw = tx.type === 'savings_withdraw';
  const isSavingsPayout = tx.type === 'savings_payout';
  const isSavings = isSavingsDeposit || isSavingsWithdraw || isSavingsPayout;
  const isShop = tx.type === 'shop_sale' || tx.type === 'shop_withdraw';
  const isShopWithdraw = tx.type === 'shop_withdraw';
  const isReceive = tx.type === 'receive';
  const isSandbox = tx.mode === 'sandbox';
  const isTestCard = tx.mode === 'test' || isCard;
  const key = tx.keyId ? keys.find((k) => k.id === tx.keyId) : undefined;
  const payee = tx.title.includes('→')
    ? tx.title
        .split('→')
        .slice(1)
        .join('→')
        .trim()
    : null;
  const corridor = tx.corridor && tx.corridor.sendCurrency !== tx.corridor.receiveCurrency ? tx.corridor : null;

  const absLabel = formatMoney(Math.abs(tx.amountUsd), currency);
  const bigAmount = refused
    ? `-${absLabel}`
    : tx.amountUsd > 0
      ? `+${absLabel}`
      : `-${absLabel}`;
  const usdEquivalent =
    currency === 'USD'
      ? `${formatUsd(Math.abs(tx.amountUsd))} Test Dollars`
      : `${formatUsd(tx.amountUsd)} USD equivalent`;

  async function copyHash() {
    if (!tx.paymentHash) return;
    try {
      await navigator.clipboard.writeText(tx.paymentHash);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      notify('Could not copy hash, long-press to copy manually.');
    }
  }

  return (
    <Sheet open onClose={closeReceipt} title={refused ? 'Refused attempt' : 'Receipt'}>
      <div className="pb-1 pt-1">
        {/* Status mark */}
        <div className="flex flex-col items-center text-center">
          <div
            className={cn(
              'flex h-16 w-16 items-center justify-center rounded-full border',
              refused
                ? 'border-danger/30 bg-danger/10 text-danger'
                : 'border-mint/30 bg-mint/10 text-mint',
            )}
          >
            {refused ? (
              <ShieldAlert className="h-8 w-8" strokeWidth={1.8} />
            ) : (
              <CircleCheck className="h-8 w-8" strokeWidth={1.8} />
            )}
          </div>
          <h2 className="mt-3 text-[20px] font-bold tracking-[-0.02em] text-cream">
            {refused
              ? isShop
                ? 'Blocked by shop limits'
                : isCard
                  ? 'Blocked by card checks'
                  : 'Blocked by Policy Layer'
              : isShop
                ? isShopWithdraw
                  ? 'Shop balance withdrawn'
                  : 'Shop sale recorded'
                : isSavings
                  ? isSavingsDeposit
                    ? 'Moved to savings'
                    : isSavingsWithdraw
                      ? 'Withdrawn to Kivo wallet'
                      : 'Family payout released'
                  : isCard
                    ? isCardTopup
                      ? 'Card topped up'
                      : 'Paid with test card'
                    : isFaucet
                      ? 'Test Dollars added'
                      : isReceive
                        ? 'Received on Fiber'
                        : 'Payment settled'}
          </h2>
          <p
            className={cn(
              'tabular mt-1.5 text-[34px] font-semibold leading-none tracking-[-0.04em]',
              refused ? 'text-cream-dim line-through decoration-danger/70' : tx.amountUsd > 0 ? 'text-mint' : 'text-cream',
            )}
          >
            {bigAmount}
          </p>
          <p className="mt-1.5 text-[11.5px] font-medium text-cream-mute">
            {usdEquivalent}
            {refused ? ' · no funds moved' : ''}
          </p>
          <p className="mt-3 max-w-[330px] text-[13.5px] font-semibold leading-snug text-cream-dim">
            {tx.title}
          </p>
          {tx.memo ? <p className="mt-0.5 text-[12px] text-cream-mute">“{tx.memo}”</p> : null}
        </div>

        {/* Cross-border corridor band (reference-rate quote shown before sending) */}
        {corridor ? (
          <div
            className="mt-4 rounded-2xl border border-butter/25 bg-butter/[0.06] px-3.5 py-3 text-left"
            aria-label="Cross-border corridor"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-butter-300">
                Cross-border corridor
              </span>
              <span className="chip border-butter/30 bg-butter/10 text-butter-300">
                {corridor.sendCurrency} → {corridor.receiveCurrency}
              </span>
            </div>
            <div className="mt-2.5 flex items-end justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-cream-mute">
                  You send
                </p>
                <p className="tabular mt-0.5 truncate text-[18px] font-extrabold leading-tight text-cream">
                  {formatLocal(corridor.sendAmount, corridor.sendCurrency)}
                </p>
              </div>
              <ArrowRight className="mb-1 h-4 w-4 shrink-0 text-butter-300" />
              <div className="min-w-0 text-right">
                <p className="max-w-[150px] truncate text-[10px] font-bold uppercase tracking-[0.12em] text-cream-mute">
                  {payee ? `${payee} receives` : 'They receive'}
                </p>
                <p className="tabular mt-0.5 truncate text-[18px] font-extrabold leading-tight text-mint">
                  {formatLocal(corridor.receiveAmount, corridor.receiveCurrency)}
                </p>
              </div>
            </div>
            <p className="mt-2 text-[10.5px] leading-relaxed text-cream-mute">
              ≈ {formatUsd(Math.abs(tx.amountUsd))} Test Dollars ·{' '}
              {corridorRateText(corridor.sendCurrency, corridor.receiveCurrency)} · Shown at Kivo
              reference rate ·{' '}
              {tx.mode === 'live'
                ? 'Settles in Test Dollars over Fiber Testnet'
                : 'Simulated in Interactive Sandbox'}
            </p>
          </div>
        ) : null}

        {refused ? (
          <div className="mt-4 rounded-2xl border border-danger/25 bg-danger/10 px-4 py-3">
            <p className="flex items-start gap-2 text-[13px] font-semibold leading-relaxed text-[#B91C1C]">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{tx.refusalReason || 'Blocked by Kivo Policy Layer.'}</span>
            </p>
            <p className="mt-1.5 pl-6 text-[11.5px] leading-relaxed text-[#991B1B]">
              {isShop
                ? 'No test sale was recorded. $0.00 moved.'
                : isCard
                  ? 'No card charge was made. $0.00 moved.'
                  : 'No Fiber payment was dispatched. $0.00 moved.'}
            </p>
          </div>
        ) : (
          <div
            className={cn(
              'mt-4 flex items-start gap-2 rounded-2xl border px-4 py-3 text-[12px] leading-relaxed',
              isShop
                ? 'border-[#0EA5E9]/25 bg-[#0EA5E9]/10 text-[#075985]'
                : isSavings
                  ? 'border-mint/25 bg-mint/10 text-[#166534]'
                  : isTestCard
                    ? 'border-butter/25 bg-butter/10 text-[#854D0E]'
                    : isSandbox
                      ? 'border-warn/25 bg-warn/10 text-[#92400E]'
                      : 'border-mint/25 bg-mint/10 text-[#166534]',
            )}
          >
            {isShop ? (
              <Store className="mt-0.5 h-4 w-4 shrink-0" />
            ) : isTestCard && !isSavings ? (
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
            ) : isSavings ? (
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
            ) : isSandbox ? (
              <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
            ) : (
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
            )}
            <span>
              {isShop
                ? isShopWithdraw
                  ? 'Test shop withdrawal, moved Test Dollars from your shop balance to your main Kivo balance. No real customer payment, real money or Fiber payment is involved; real merchant acquiring is coming soon.'
                  : 'Test shop sale, simulated customer payment credited to your shop balance in Test Dollars. Withdraw it to your main Kivo balance anytime. No real customer, real money or Fiber payment is involved. Real merchant acquiring is coming soon.'
                : isSavings
                  ? isSavingsDeposit
                    ? 'Test savings deposit, moved Test Dollars from your Kivo balance into savings. Yield is simulated test yield at an indicative rate; it changes and isn’t a promise.'
                    : isSavingsWithdraw
                      ? 'Test savings withdrawal, moved Test Dollars from personal savings back to your Kivo balance. Yield is simulated test yield at an indicative rate; it changes and isn’t a promise.'
                      : 'Family savings payout, moved Test Dollars from Family savings into your Kivo wallet on your payout plan. Yield is simulated test yield at an indicative rate; it changes and isn’t a promise.'
                  : isTestCard
                    ? isCardTopup
                      ? 'Test card top-up, moved Test Dollars from your Kivo balance to your test card ledger. No card issuer or card network is involved; real card issuing with a licensed partner is coming soon.'
                      : 'Test card payment, simulated on your Kivo Dollar Card. No real card network, no real charge, and not a Fiber payment. Real card issuing with a licensed partner is coming soon.'
                    : isSandbox
                      ? 'Interactive Sandbox receipt, simulated for this demo. No testnet funds moved. Start local fnn nodes to settle live over Fiber Testnet.'
                      : isReceive
                        ? 'Live Fiber Testnet, a one-time Fiber invoice for your wallet was paid and confirmed by the recipient node. The payment hash below is real.'
                        : 'Live Fiber Testnet, settled over Fiber channels in test CKB (1 Test Dollar = 1 CKB). Every value below was returned by the node.'}
            </span>
          </div>
        )}

        {/* Details */}
        <div className="mt-4 rounded-2xl border border-black/[0.07] bg-black/[0.03] px-4">
          <DetailRow label="Type">
            {corridor ? 'Cross-border send' : TYPE_LABELS[tx.type]}
          </DetailRow>
          <DetailRow label={key ? 'Key' : isCardSpend ? 'Card' : 'From'}>
            {key ? (
              <span>
                {key.label}
                <span className="mt-0.5 block font-mono text-[10.5px] font-normal text-cream-mute">
                  {key.keyFingerprint}
                </span>
              </span>
            ) : isCardTopup ? (
              'Kivo balance (Test Dollars)'
            ) : isCardSpend ? (
              `Kivo Dollar Card ···· ${card?.last4 ?? '••••'} (test)`
            ) : isSavingsDeposit ? (
              'Kivo balance (Test Dollars)'
            ) : isSavingsWithdraw ? (
              'Personal savings (test)'
            ) : isSavingsPayout ? (
              'Family savings (test)'
            ) : isShopWithdraw ? (
              'Shop balance (test)'
            ) : isShop ? (
              'Customer (test sale)'
            ) : isFaucet ? (
              'Kivo Test Dollars faucet'
            ) : isReceive ? (
              'Another Fiber wallet (testnet)'
            ) : (
              'Owner wallet'
            )}
          </DetailRow>
          {payee ? <DetailRow label="Payee">{payee}</DetailRow> : null}
          {tx.payout ? (
            <DetailRow label="Payout details">
              <span>
                {PAYOUT_METHOD_LABEL[tx.payout.method]}
                {tx.payout.provider ? ` · ${tx.payout.provider}` : ''} · •••• {tx.payout.last4}
                <span className="mt-0.5 block text-[10.5px] font-normal leading-relaxed text-cream-mute">
                  Saved contact · bank / mobile money payout rail coming soon
                </span>
              </span>
            </DetailRow>
          ) : null}
          <DetailRow label="Mode">
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-bold',
                isShop
                  ? 'border-[#0EA5E9]/30 bg-[#0EA5E9]/10 text-[#0369A1]'
                  : isSavings
                    ? 'border-mint/30 bg-mint/10 text-mint'
                    : isTestCard
                      ? 'border-butter/30 bg-butter/10 text-butter-300'
                      : isSandbox
                        ? 'border-warn/30 bg-warn/10 text-warn'
                        : 'border-mint/30 bg-mint/10 text-mint',
              )}
            >
              <span
                className={cn(
                  'h-1.5 w-1.5 rounded-full',
                  isShop
                    ? 'bg-[#0EA5E9]'
                    : isSavings
                      ? 'bg-mint'
                      : isTestCard
                        ? 'bg-butter'
                        : isSandbox
                          ? 'bg-warn'
                          : 'bg-mint',
                )}
              />
              {isShop
                ? 'Shop · test (simulated)'
                : isSavings
                  ? 'Savings · test (simulated)'
                  : isTestCard
                    ? 'Test card · simulated'
                    : isSandbox
                      ? 'Interactive Sandbox'
                      : 'Live Fiber Testnet'}
            </span>
          </DetailRow>
          <DetailRow
            label={
              isFaucet
                ? 'Credited'
                : isCard
                  ? 'Card check'
                  : isShop
                    ? isShopWithdraw
                      ? 'Withdrawal'
                      : 'Sale check'
                    : isSavings
                      ? 'Movement'
                      : isReceive
                        ? 'Paid'
                        : 'Settlement'
            }
          >
            {refused
              ? isCard
                ? 'Not charged'
                : isShop
                  ? 'Not recorded'
                  : 'Not dispatched'
              : isFaucet
                ? 'Instant · demo credit'
                : isCard
                  ? 'Instant · simulated test card'
                  : isShop
                    ? isShopWithdraw
                      ? 'Instant · test shop withdrawal'
                      : 'Instant · test shop sale'
                    : isSavings
                      ? 'Instant · test savings'
                      : isReceive
                        ? 'Paid on Fiber Testnet · confirmed by node'
                        : formatLatency(tx.latencyMs)}
          </DetailRow>
          <DetailRow label="Routing fee">
            {refused
              ? '-'
              : isCard
                ? '$0.00 (test card, no fee)'
                : isShop
                  ? '$0.00 (test shop, no fee)'
                  : isSavings
                    ? '$0.00 (test savings, no fee)'
                    : `${formatUsd(tx.routingFeeUsd)}${
                        tx.routingFeeUsd === 0 && !isFaucet && !isSandbox && !isReceive
                          ? ' (measured)'
                          : ''
                      }`}
          </DetailRow>
          <DetailRow label="Timestamp">{formatDateTime(tx.timestamp)}</DetailRow>
        </div>

        {tx.paymentHash ? (
          <div className="mt-3 rounded-2xl border border-black/[0.07] bg-black/[0.04] px-4 py-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-cream-mute">
                Payment hash
              </span>
              <button
                type="button"
                onClick={copyHash}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold transition-colors',
                  copied
                    ? 'border-mint/40 bg-mint/10 text-mint'
                    : 'border-black/[0.08] bg-black/[0.045] text-cream-dim hover:bg-black/[0.07] hover:text-cream',
                )}
              >
                {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <p className="mt-2 break-all font-mono text-[11.5px] leading-relaxed text-cream-dim">
              {tx.paymentHash}
            </p>
          </div>
        ) : null}

        <p className="mt-3 text-center text-[10.5px] text-cream-mute">
          Receipt ID <span className="font-mono">{tx.id}</span>
        </p>

        <button type="button" onClick={closeReceipt} className="btn-primary mt-4 h-12 w-full text-[14px]">
          Done
        </button>
      </div>
    </Sheet>
  );
}
