'use client';

import { ArrowDownLeft, ArrowUpRight, CreditCard, PiggyBank, ShieldAlert, Store } from 'lucide-react';
import type { CurrencyCode, WalletTransaction } from '@/lib/fiber/types';
import { formatMoney } from '@/lib/currency';
import { cn, timeAgo } from '@/lib/format';

export default function TxRow({
  tx,
  currency,
  onOpen,
}: {
  tx: WalletTransaction;
  currency: CurrencyCode;
  onOpen: (tx: WalletTransaction) => void;
}) {
  const refused = tx.status === 'refused';
  const inbound = tx.amountUsd > 0;
  const isCard = tx.type === 'card_spend' || tx.type === 'card_topup';
  const isSavings =
    tx.type === 'savings_deposit' || tx.type === 'savings_withdraw' || tx.type === 'savings_payout';
  const isShop = tx.type === 'shop_sale' || tx.type === 'shop_withdraw';

  return (
    <button
      type="button"
      onClick={() => onOpen(tx)}
      className="group flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-white/[0.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-butter/50"
    >
      <span
        className={cn(
          'flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border',
          refused
            ? 'border-danger/25 bg-danger/10 text-danger'
            : isShop
              ? 'border-[#C9E4FF]/25 bg-[#C9E4FF]/10 text-[#C9E4FF]'
              : isSavings
                ? 'border-mint/25 bg-mint/10 text-mint'
                : isCard
                  ? 'border-butter/25 bg-butter/10 text-butter-300'
                  : inbound
                    ? 'border-mint/25 bg-mint/10 text-mint'
                    : 'border-white/[0.08] bg-white/[0.04] text-cream-dim',
        )}
      >
        {refused ? (
          <ShieldAlert className="h-[18px] w-[18px]" />
        ) : isShop ? (
          <Store className="h-[18px] w-[18px]" />
        ) : isSavings ? (
          <PiggyBank className="h-[18px] w-[18px]" />
        ) : isCard ? (
          <CreditCard className="h-[18px] w-[18px]" />
        ) : inbound ? (
          <ArrowDownLeft className="h-[18px] w-[18px]" />
        ) : (
          <ArrowUpRight className="h-[18px] w-[18px]" />
        )}
      </span>

      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-bold text-cream">{tx.title}</span>
        <span className="mt-0.5 block truncate text-[11px] text-cream-mute">
          {timeAgo(tx.timestamp)}
          {tx.memo ? ` · ${tx.memo}` : ''}
          {refused ? ' · no funds moved' : ''}
        </span>
      </span>

      <span className="shrink-0 text-right">
        <span
          className={cn(
            'tabular block text-[13px] font-bold',
            refused
              ? 'text-cream-mute line-through decoration-danger/60'
              : inbound
                ? 'text-mint'
                : 'text-cream',
          )}
        >
          {refused ? '-' : inbound ? '+' : '-'}
          {formatMoney(Math.abs(tx.amountUsd), currency)}
        </span>
        <span
          className={cn(
            'mt-0.5 block text-[9.5px] font-bold uppercase tracking-[0.1em]',
            refused ? 'text-danger' : 'text-cream-mute',
          )}
        >
          {refused
            ? 'Refused'
            : tx.mode === 'live'
              ? 'Live'
              : tx.mode === 'test'
                ? isShop
                  ? 'Shop'
                  : isSavings
                    ? 'Savings'
                    : 'Test card'
                : 'Sandbox'}
        </span>
      </span>
    </button>
  );
}
