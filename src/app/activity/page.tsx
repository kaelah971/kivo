'use client';

import { useMemo, useState } from 'react';
import { ReceiptText } from 'lucide-react';
import ModeBadge from '@/components/ModeBadge';
import PageHeader from '@/components/PageHeader';
import TxRow from '@/components/TxRow';
import { useWallet } from '@/context/WalletContext';
import { cn } from '@/lib/format';

type Filter = 'all' | 'mine' | 'allowances' | 'refused';

const FILTERS: Array<{ id: Filter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'mine', label: 'My Spend' },
  { id: 'allowances', label: 'Allowances' },
  { id: 'refused', label: 'Refused' },
];

const MINE_TYPES = new Set(['send', 'receive', 'faucet']);
const KEY_TYPES = new Set(['allowance_spend', 'agent_spend']);

export default function ActivityPage() {
  const { txs, openReceipt, currency } = useWallet();
  const [filter, setFilter] = useState<Filter>('all');

  const sorted = useMemo(
    () => [...txs].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()),
    [txs],
  );

  const counts = useMemo<Record<Filter, number>>(
    () => ({
      all: sorted.length,
      mine: sorted.filter((t) => MINE_TYPES.has(t.type)).length,
      allowances: sorted.filter((t) => KEY_TYPES.has(t.type)).length,
      refused: sorted.filter((t) => t.status === 'refused').length,
    }),
    [sorted],
  );

  const filtered = sorted.filter((t) => {
    if (filter === 'all') return true;
    if (filter === 'refused') return t.status === 'refused';
    if (filter === 'mine') return MINE_TYPES.has(t.type);
    return KEY_TYPES.has(t.type);
  });

  const activeLabel = FILTERS.find((f) => f.id === filter)?.label ?? 'All';

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Activity"
        subtitle="Settled receipts and Policy Layer refusals."
        right={<ModeBadge />}
      />

      {/* Filters */}
      <div
        className="no-scrollbar -mx-1 mb-4 flex gap-2 overflow-x-auto px-1 pb-1"
        role="tablist"
        aria-label="Filter activity"
      >
        {FILTERS.map((f) => {
          const active = filter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(f.id)}
              className={cn(
                'inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-[12px] font-bold transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/60',
                active
                  ? 'bg-cream text-[#121815]'
                  : 'border border-white/10 bg-white/[0.03] text-cream-dim hover:bg-white/[0.07] hover:text-cream',
              )}
            >
              {f.label}
              <span
                className={cn(
                  'tabular text-[10.5px] font-bold',
                  active ? 'text-[#121815]/60' : 'text-cream-mute',
                )}
              >
                {counts[f.id]}
              </span>
            </button>
          );
        })}
      </div>

      {filtered.length > 0 ? (
        <div className="card divide-y divide-white/[0.06] overflow-hidden py-1">
          {filtered.map((tx) => (
            <TxRow key={tx.id} tx={tx} currency={currency} onOpen={openReceipt} />
          ))}
        </div>
      ) : (
        <div className="card flex flex-col items-center px-5 py-10 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/[0.04] text-cream-mute">
            <ReceiptText className="h-5 w-5" />
          </div>
          <p className="mt-3 text-[14px] font-bold text-cream">Nothing here yet</p>
          <p className="mt-1 max-w-[260px] text-[12px] leading-relaxed text-cream-dim">
            No {activeLabel.toLowerCase()} activity to show. Every settled payment and refused
            attempt will appear here.
          </p>
        </div>
      )}

      <p className="mt-4 px-2 text-center text-[10.5px] leading-relaxed text-cream-mute">
        Tap any row to open its receipt. Refused attempts move nothing — no Fiber payment is
        dispatched and your balance stays unchanged.
      </p>
    </div>
  );
}
