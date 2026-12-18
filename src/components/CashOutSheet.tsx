'use client';

import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ChevronRight, Info, Search } from 'lucide-react';
import { Sheet } from '@/components/ui';
import { useWallet } from '@/context/WalletContext';
import { formatMoney } from '@/lib/currency';
import { cn } from '@/lib/format';

interface CashOutCountry {
  id: string;
  name: string;
  /** Planned payout rails, nothing is connected in demo mode. */
  methods: string;
  currency: string;
  tint: string;
}

const CASH_OUT_COUNTRIES: CashOutCountry[] = [
  { id: 'gb', name: 'United Kingdom', methods: 'Bank account', currency: 'GBP', tint: 'border-mint/30 bg-mint/10 text-mint' },
  { id: 'gh', name: 'Ghana', methods: 'Mobile money · Bank account', currency: 'GHS', tint: 'border-butter/30 bg-butter/10 text-butter-300' },
  { id: 'ke', name: 'Kenya', methods: 'M-Pesa · Bank account', currency: 'KES', tint: 'border-[#0EA5E9]/30 bg-[#0EA5E9]/10 text-[#0369A1]' },
  { id: 'ng', name: 'Nigeria', methods: 'Bank transfer · Mobile money', currency: 'NGN', tint: 'border-[#FFB4A2]/30 bg-[#FFB4A2]/10 text-[#C2410C]' },
  { id: 'za', name: 'South Africa', methods: 'Bank account', currency: 'ZAR', tint: 'border-[#C9B8FF]/30 bg-[#C9B8FF]/10 text-[#6D28D9]' },
  { id: 'id', name: 'Indonesia', methods: 'Bank transfer · E-wallet', currency: 'IDR', tint: 'border-mint/30 bg-mint/10 text-mint' },
  { id: 'ca', name: 'Canada', methods: 'Interac · Bank account', currency: 'CAD', tint: 'border-butter/30 bg-butter/10 text-butter-300' },
  { id: 'eu', name: 'Europe', methods: 'SEPA · Bank account', currency: 'EUR', tint: 'border-[#0EA5E9]/30 bg-[#0EA5E9]/10 text-[#0369A1]' },
  { id: 'us', name: 'United States', methods: 'Bank account', currency: 'USD', tint: 'border-[#FFB4A2]/30 bg-[#FFB4A2]/10 text-[#C2410C]' },
  { id: 'au', name: 'Australia', methods: 'Bank account', currency: 'AUD', tint: 'border-[#C9B8FF]/30 bg-[#C9B8FF]/10 text-[#6D28D9]' },
  { id: 'hk', name: 'Hong Kong', methods: 'Bank account', currency: 'HKD', tint: 'border-mint/30 bg-mint/10 text-mint' },
  { id: 'cn', name: 'China', methods: 'Bank account', currency: 'CNY', tint: 'border-butter/30 bg-butter/10 text-butter-300' },
];

/**
 * "Cash out" sheet, Kova-style cash-out screen with an honest roadmap.
 * Demo mode is announced at the top; no payout partner is connected, so no
 * money leaves the Kivo balance and no bank/mobile-money transfer is started.
 */
export default function CashOutSheet({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { balanceUsd, currency } = useWallet();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open) return;
    setSelectedId(null);
    setQuery('');
  }, [open]);

  const selected = useMemo(
    () => CASH_OUT_COUNTRIES.find((country) => country.id === selectedId) ?? null,
    [selectedId],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return CASH_OUT_COUNTRIES;
    return CASH_OUT_COUNTRIES.filter((country) =>
      `${country.name} ${country.currency} ${country.methods}`.toLowerCase().includes(q),
    );
  }, [query]);

  return (
    <Sheet open={open} onClose={onClose} title="Cash out">
      {/* Demo-mode banner at the top */}
      <div
        role="status"
        className="flex items-start gap-2.5 rounded-2xl border border-warn/30 bg-warn/[0.08] px-3.5 py-3"
      >
        <span className="chip shrink-0 border-warn/35 bg-warn/10 text-warn">
          <Info className="h-3 w-3" /> Demo mode
        </span>
        <p className="text-[11.5px] leading-relaxed text-[#92400E]">
          Cash out to a bank or mobile money isn’t connected yet. No payout is started and nothing
          leaves your Kivo balance.
        </p>
      </div>

      <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.16em] text-cream-mute">
        From your Kivo dollars
      </p>
      <p className="tabular mt-1 text-[36px] font-semibold leading-none tracking-[-0.04em] text-cream">
        {formatMoney(balanceUsd, currency)}
      </p>

      {selected ? (
        /* Country detail, roadmap view */
        <div className="mt-5">
          <button
            type="button"
            onClick={() => setSelectedId(null)}
            className="inline-flex items-center gap-1.5 text-[12px] font-bold text-butter-300 transition-colors hover:text-butter-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/60"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> All countries
          </button>

          <div className="mt-3 flex items-center gap-3">
            <span
              className={cn(
                'flex h-12 w-12 shrink-0 items-center justify-center rounded-full border text-[11px] font-extrabold tracking-[0.02em]',
                selected.tint,
              )}
            >
              {selected.currency}
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="truncate text-[20px] font-extrabold leading-tight tracking-[-0.02em] text-cream">
                {selected.name}
              </h3>
              <p className="mt-0.5 text-[11.5px] text-cream-mute">
                Cash out · {selected.currency}
              </p>
            </div>
            <span className="chip shrink-0 border-warn/35 bg-warn/10 text-warn">Soon</span>
          </div>

          <div className="mt-4 rounded-2xl border border-black/[0.07] bg-black/[0.03] px-4">
            <div className="flex items-start justify-between gap-4 border-b border-black/[0.06] py-3">
              <span className="shrink-0 pt-0.5 text-[12px] font-semibold text-cream-mute">
                Planned rails
              </span>
              <span className="text-right text-[12.5px] font-semibold text-cream">
                {selected.methods}
              </span>
            </div>
            <div className="flex items-start justify-between gap-4 border-b border-black/[0.06] py-3">
              <span className="shrink-0 pt-0.5 text-[12px] font-semibold text-cream-mute">
                Currency
              </span>
              <span className="text-right text-[12.5px] font-semibold text-cream">
                {selected.currency}
              </span>
            </div>
            <div className="flex items-start justify-between gap-4 py-3">
              <span className="shrink-0 pt-0.5 text-[12px] font-semibold text-cream-mute">
                Status
              </span>
              <span className="text-right text-[12.5px] font-semibold text-warn">
                On the roadmap · coming soon
              </span>
            </div>
          </div>

          <div className="mt-3 rounded-2xl border border-warn/25 bg-warn/[0.07] px-4 py-3 text-[12px] leading-relaxed text-[#92400E]">
            Cash out to {selected.name} is on Kivo’s roadmap. It needs a licensed payout partner and
            a one-time ID check first, until then, demo mode starts no payout and no money leaves
            your Kivo balance.
          </div>

          <button
            type="button"
            onClick={() => setSelectedId(null)}
            className="btn-secondary mt-3 h-11 w-full text-[13px]"
          >
            <ArrowLeft className="h-4 w-4" /> Back to countries
          </button>
        </div>
      ) : (
        /* "Where to?", roadmap countries list */
        <div className="mt-5">
          <div className="flex items-end justify-between gap-3">
            <div>
              <h3 className="text-[20px] font-extrabold leading-tight tracking-[-0.02em] text-cream">
                Where to?
              </h3>
              <p className="mt-0.5 text-[11px] text-cream-mute">
                Roadmap countries · payout partners coming soon
              </p>
            </div>
            <span className="chip shrink-0 border-warn/35 bg-warn/10 text-warn">Roadmap</span>
          </div>

          <label className="mt-3 flex h-11 items-center gap-2 rounded-2xl border border-black/[0.08] bg-black/[0.035] px-3.5 focus-within:border-butter/50">
            <Search className="h-4 w-4 shrink-0 text-cream-mute" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search a country or currency"
              placeholder="Search a country or currency"
              autoComplete="off"
              className="w-full bg-transparent text-[13px] text-cream outline-none placeholder:text-cream-mute"
            />
          </label>

          <div className="mt-2.5 divide-y divide-black/[0.07] overflow-hidden rounded-2xl border border-black/[0.07] bg-black/[0.025]">
            {filtered.map((country) => (
              <button
                key={country.id}
                type="button"
                onClick={() => setSelectedId(country.id)}
                className="flex w-full items-center gap-3 px-3.5 py-3 text-left transition-colors hover:bg-black/[0.045] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-butter/50"
              >
                <span
                  className={cn(
                    'flex h-10 w-10 shrink-0 items-center justify-center rounded-full border text-[10px] font-extrabold tracking-[0.02em]',
                    country.tint,
                  )}
                >
                  {country.currency}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13.5px] font-bold text-cream">
                    {country.name}
                  </span>
                  <span className="block truncate text-[11px] text-cream-mute">
                    Planned · {country.methods}
                  </span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="tabular block text-[12px] font-bold text-cream-dim">
                    {country.currency}
                  </span>
                  <span className="mt-0.5 inline-flex rounded-full border border-warn/30 bg-warn/10 px-1.5 py-px text-[9px] font-bold uppercase tracking-[0.08em] text-warn">
                    Soon
                  </span>
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-cream-mute" />
              </button>
            ))}
            {filtered.length === 0 ? (
              <p className="px-3.5 py-6 text-center text-[12px] text-cream-mute">
                No roadmap country matches “{query.trim()}”.
              </p>
            ) : null}
          </div>

          <p className="mt-3 text-[10.5px] leading-relaxed text-cream-mute">
            Countries and rails listed here are planned, none are live yet. Real cash out will
            require licensed payout partners, a one-time ID check and applicable local limits.
          </p>
        </div>
      )}
    </Sheet>
  );
}
