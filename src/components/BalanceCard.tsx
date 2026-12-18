'use client';

import Link from 'next/link';
import { Plus, Radio } from 'lucide-react';
import { useWallet } from '@/context/WalletContext';
import { CURRENCY_MAP, formatMoney, formatUsd } from '@/lib/currency';

export default function BalanceCard() {
  const { balanceUsd, currency } = useWallet();
  const info = CURRENCY_MAP[currency];

  return (
    <section
      aria-label={`Available balance: ${formatMoney(balanceUsd, currency)}`}
      className="relative overflow-hidden rounded-[28px] border border-white/[0.08] bg-[#0F1A16] p-5 shadow-card"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -top-24 h-60 w-60 rounded-full bg-butter/[0.28] blur-[55px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 -left-16 h-60 w-60 rounded-full bg-mint/[0.16] blur-[55px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(135deg,rgba(255,255,255,0.07),transparent_46%)]"
      />

      <div className="relative">
        <div className="flex items-center justify-between gap-3">
          <span className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-cream-dim">
            Available balance
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-black/25 px-2.5 py-1 text-[10.5px] font-bold text-cream-dim">
            <Radio className="h-3 w-3 text-mint" />
            Fiber Channel
          </span>
        </div>

        <div className="mt-3 flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="tabular text-[44px] font-semibold leading-none tracking-[-0.045em] text-cream">
              {formatMoney(balanceUsd, currency)}
            </p>
            <p className="mt-2.5 text-[12.5px] font-medium text-cream-dim">
              <span className="font-bold text-cream">{formatUsd(balanceUsd)} Test Dollars</span>
              <span className="mx-1.5 text-cream-mute">·</span>
              Fiber Channel
            </p>
          </div>
          <Link href="/faucet" className="btn-primary h-11 shrink-0 px-4 text-[13px]">
            <Plus className="h-4 w-4" strokeWidth={2.7} />
            Add
          </Link>
        </div>

        <p className="mt-3 text-[10.5px] leading-relaxed text-cream-mute">
          {currency === 'USD'
            ? 'Test Dollars are demo USD units, not real money.'
            : `Shown at reference rate · 1 USD = ${info.rate.toLocaleString('en-US')} ${currency}. Test Dollars are demo USD units.`}
        </p>
      </div>
    </section>
  );
}
