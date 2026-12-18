'use client';

import Link from 'next/link';
import { Plus, Radio } from 'lucide-react';
import { useWallet } from '@/context/WalletContext';
import { CURRENCY_MAP, formatMoney, formatUsd } from '@/lib/currency';
import { TEAL_CARD_CLASS, TealRings } from './TealCard';

export default function BalanceCard({ onAddMoney }: { onAddMoney?: () => void } = {}) {
  const { balanceUsd, currency } = useWallet();
  const info = CURRENCY_MAP[currency];
  const addButtonClass =
    'inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#0A241F] px-4 text-[13px] font-bold text-[#F7E08B] transition-colors hover:bg-[#0A241F]/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A241F]/50';

  return (
    <section
      aria-label={`Available balance: ${formatMoney(balanceUsd, currency)}`}
      className={`${TEAL_CARD_CLASS} p-5`}
    >
      <TealRings />
      <div className="relative">
        <div className="flex items-center justify-between gap-3">
          <span className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-[#0A241F]/65">
            Available balance
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#0A241F]/20 bg-[#0A241F]/[0.06] px-2.5 py-1 text-[10.5px] font-bold text-[#0A241F]/80">
            <Radio className="h-3 w-3" />
            Fiber Channel
          </span>
        </div>

        <div className="mt-3 flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="tabular text-[44px] font-semibold leading-none tracking-[-0.045em] text-[#0A241F]">
              {formatMoney(balanceUsd, currency)}
            </p>
            <p className="mt-2.5 text-[12.5px] font-medium text-[#0A241F]/75">
              <span className="font-bold text-[#0A241F]">{formatUsd(balanceUsd)} Test Dollars</span>
              <span className="mx-1.5 text-[#0A241F]/45">·</span>
              Fiber Channel
            </p>
          </div>
          {onAddMoney ? (
            <button type="button" onClick={onAddMoney} className={addButtonClass}>
              <Plus className="h-4 w-4" strokeWidth={2.7} />
              Add
            </button>
          ) : (
            <Link href="/faucet" className={addButtonClass}>
              <Plus className="h-4 w-4" strokeWidth={2.7} />
              Add
            </Link>
          )}
        </div>

        <p className="mt-3 text-[10.5px] leading-relaxed text-[#0A241F]/65">
          {currency === 'USD'
            ? 'Test Dollars are demo USD units, not real money.'
            : `Shown at reference rate · 1 USD = ${info.rate.toLocaleString('en-US')} ${currency}. Test Dollars are demo USD units.`}
        </p>
      </div>
    </section>
  );
}
