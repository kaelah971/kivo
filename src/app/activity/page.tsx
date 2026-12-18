'use client';

import { useMemo, useState } from 'react';
import { ReceiptText } from 'lucide-react';
import ModeBadge from '@/components/ModeBadge';
import PageHeader from '@/components/PageHeader';
import TxRow from '@/components/TxRow';
import { useWallet } from '@/context/WalletContext';
import { formatMoney, formatUsd } from '@/lib/currency';
import { cn } from '@/lib/format';

type Filter = 'all' | 'mine' | 'allowances' | 'refused';

const FILTERS: Array<{ id: Filter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'mine', label: 'My Spend' },
  { id: 'allowances', label: 'Allowances' },
  { id: 'refused', label: 'Refused' },
];

const MINE_TYPES = new Set([
  'send',
  'receive',
  'faucet',
  'card_topup',
  'card_spend',
  'savings_deposit',
  'savings_withdraw',
  'savings_payout',
  'shop_sale',
  'shop_withdraw',
]);
const KEY_TYPES = new Set(['allowance_spend', 'agent_spend']);
/** Internal Test Dollar moves, not income or spending, so excluded from the net summary. */
const SUMMARY_EXCLUDED_TYPES = new Set([
  'card_topup',
  'savings_deposit',
  'savings_withdraw',
  'savings_payout',
  'shop_withdraw',
]);

export default function ActivityPage() {
  const { txs: allTxs, openReceipt, currency, profile } = useWallet();
  const [filter, setFilter] = useState<Filter>('all');

  /* Dependents only see activity on their own allowance key. */
  const txs = useMemo(
    () =>
      profile.role === 'dependent' && profile.keyId
        ? allTxs.filter((t) => t.keyId === profile.keyId)
        : allTxs,
    [allTxs, profile],
  );

  const filters = useMemo(
    () => (profile.role === 'dependent' ? FILTERS.filter((f) => f.id !== 'mine') : FILTERS),
    [profile.role],
  );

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

  const summary = useMemo(() => {
    const now = new Date();
    const month = now.getMonth();
    const year = now.getFullYear();
    let moneyIn = 0;
    let moneyOut = 0;
    for (const tx of txs) {
      if (tx.status !== 'settled') continue;
      // Card top-ups and savings moves are internal transfers, not income/spending.
      if (SUMMARY_EXCLUDED_TYPES.has(tx.type)) continue;
      const d = new Date(tx.timestamp);
      if (Number.isNaN(d.getTime()) || d.getMonth() !== month || d.getFullYear() !== year) continue;
      if (tx.amountUsd > 0) moneyIn += tx.amountUsd;
      else moneyOut += Math.abs(tx.amountUsd);
    }
    moneyIn = Math.round(moneyIn * 100) / 100;
    moneyOut = Math.round(moneyOut * 100) / 100;
    const net = Math.round((moneyIn - moneyOut) * 100) / 100;

    const days: Array<{ key: string; label: string; isToday: boolean; outUsd: number }> = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      days.push({
        key: `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`,
        label: d.toLocaleDateString('en-US', { weekday: 'narrow' }),
        isToday: i === 0,
        outUsd: 0,
      });
    }
    const byKey = new Map(days.map((d) => [d.key, d]));
    for (const tx of txs) {
      if (tx.status !== 'settled' || tx.amountUsd >= 0) continue;
      if (SUMMARY_EXCLUDED_TYPES.has(tx.type)) continue;
      const d = new Date(tx.timestamp);
      if (Number.isNaN(d.getTime())) continue;
      const day = byKey.get(`${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`);
      if (day) day.outUsd = Math.round((day.outUsd + Math.abs(tx.amountUsd)) * 100) / 100;
    }
    const maxOut = Math.max(...days.map((d) => d.outUsd), 0);
    return {
      monthLabel: now.toLocaleDateString('en-US', { month: 'long' }),
      moneyIn,
      moneyOut,
      net,
      days,
      maxOut,
    };
  }, [txs]);

  const activeLabel = filters.find((f) => f.id === filter)?.label ?? 'All';

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Activity"
        subtitle={
          profile.role === 'dependent'
            ? `${profile.name}’s allowance spends and Policy Layer refusals.`
            : 'Settled receipts and Policy Layer refusals.'
        }
        right={<ModeBadge />}
      />

      {/* Monthly summary + 7-day money-out bars */}
      <section className="card mb-4 p-4" aria-label="Activity summary">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-cream-mute">
              {summary.monthLabel} net
            </p>
            <p className="tabular mt-1 text-[34px] font-semibold leading-none tracking-[-0.04em] text-cream">
              {summary.net > 0 ? '+' : ''}
              {formatMoney(summary.net, currency)}
            </p>
            <p className="mt-1.5 text-[11px] leading-relaxed text-cream-mute">
              {currency === 'USD'
                ? 'Settled only · refused attempts excluded'
                : `${formatUsd(summary.net, { signed: summary.net > 0 })} Test Dollars equivalent`}
            </p>
          </div>
          <span className="chip shrink-0">Test Dollars</span>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <div className="rounded-2xl border border-black/[0.06] bg-black/[0.035] px-3 py-2.5">
            <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-cream-mute">
              <span className="h-1.5 w-1.5 rounded-full bg-mint" /> Money in
            </p>
            <p className="tabular mt-1 text-[15px] font-bold text-mint">
              +{formatMoney(summary.moneyIn, currency)}
            </p>
          </div>
          <div className="rounded-2xl border border-black/[0.06] bg-black/[0.035] px-3 py-2.5">
            <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-cream-mute">
              <span className="h-1.5 w-1.5 rounded-full bg-butter" /> Money out
            </p>
            <p className="tabular mt-1 text-[15px] font-bold text-cream">
              -{formatMoney(summary.moneyOut, currency)}
            </p>
          </div>
        </div>

        <div className="mt-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-cream-mute">
              Last 7 days · money out
            </span>
            <span className="text-[10px] font-semibold text-cream-mute">
              {summary.maxOut > 0 ? `peak ${formatUsd(summary.maxOut)}` : 'no spend yet'}
            </span>
          </div>
          <div className="flex items-end justify-between gap-2">
            {summary.days.map((day) => {
              const height =
                day.outUsd > 0
                  ? Math.max(8, Math.round((day.outUsd / Math.max(summary.maxOut, 0.01)) * 54))
                  : 6;
              return (
                <div
                  key={day.key}
                  className="flex flex-1 flex-col items-center gap-1.5"
                  title={`${day.outUsd > 0 ? formatUsd(day.outUsd) : '$0.00'} out`}
                >
                  <div className="flex h-[56px] w-full items-end justify-center">
                    <div
                      className={cn(
                        'w-full max-w-[26px] rounded-t-md transition-all duration-500',
                        day.outUsd > 0
                          ? 'bg-gradient-to-t from-butter-600 to-butter-300'
                          : 'bg-black/[0.07]',
                      )}
                      style={{ height: `${height}px` }}
                    />
                  </div>
                  <span
                    className={cn(
                      'text-[10px] font-bold',
                      day.isToday ? 'text-butter-300' : 'text-cream-mute',
                    )}
                  >
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Filters */}
      <div
        className="no-scrollbar -mx-1 mb-4 flex gap-2 overflow-x-auto px-1 pb-1"
        role="tablist"
        aria-label="Filter activity"
      >
        {filters.map((f) => {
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
                  ? 'bg-[#16130F] text-white'
                  : 'border border-black/[0.08] bg-black/[0.035] text-cream-dim hover:bg-black/[0.065] hover:text-cream',
              )}
            >
              {f.label}
              <span
                className={cn(
                  'tabular text-[10.5px] font-bold',
                  active ? 'text-white/70' : 'text-cream-mute',
                )}
              >
                {counts[f.id]}
              </span>
            </button>
          );
        })}
      </div>

      {filtered.length > 0 ? (
        <div className="card divide-y divide-black/[0.07] overflow-hidden py-1">
          {filtered.map((tx) => (
            <TxRow key={tx.id} tx={tx} currency={currency} onOpen={openReceipt} />
          ))}
        </div>
      ) : (
        <div className="card flex flex-col items-center px-5 py-10 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-black/[0.045] text-cream-mute">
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
        Tap any row to open its receipt. Refused attempts move nothing, no Fiber payment is
        dispatched and your balance stays unchanged.
      </p>
    </div>
  );
}
