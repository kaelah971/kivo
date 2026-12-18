'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { CURRENCIES, CURRENCY_MAP } from '@/lib/currency';
import { useWallet } from '@/context/WalletContext';
import { cn } from '@/lib/format';

export default function CurrencySelector({
  variant = 'pill',
  className,
}: {
  variant?: 'pill' | 'list';
  className?: string;
}) {
  const { currency, setCurrency } = useWallet();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (variant === 'list') {
    return (
      <div className={cn('grid grid-cols-2 gap-2', className)}>
        {CURRENCIES.map((c) => {
          const active = c.code === currency;
          return (
            <button
              key={c.code}
              type="button"
              onClick={() => setCurrency(c.code)}
              aria-pressed={active}
              className={cn(
                'flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-3 text-left transition-all active:scale-[0.98]',
                active
                  ? 'border-butter/60 bg-butter/10'
                  : 'border-black/[0.08] bg-white hover:bg-black/[0.04]',
              )}
            >
              <span className="min-w-0">
                <span className="block text-[13px] font-bold text-cream">{c.code}</span>
                <span className="block truncate text-[11px] text-cream-mute">{c.label}</span>
              </span>
              <span
                className={cn(
                  'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border',
                  active ? 'border-butter bg-butter text-[#211905]' : 'border-black/15 text-transparent',
                )}
              >
                <Check className="h-3 w-3" strokeWidth={3} />
              </span>
            </button>
          );
        })}
      </div>
    );
  }

  const current = CURRENCY_MAP[currency];

  return (
    <div ref={ref} className={cn('relative', className)}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Display currency: ${current.code}. Tap to change.`}
        className="inline-flex items-center gap-1 rounded-full border border-black/[0.08] bg-white/80 px-2.5 py-1.5 text-[11.5px] font-extrabold text-cream shadow-[0_6px_16px_-10px_rgba(70,45,10,0.35)] transition-colors hover:bg-white"
      >
        <span className="text-cream-dim">{current.symbol}</span>
        {current.code}
        <ChevronDown
          className={cn('h-3.5 w-3.5 text-cream-mute transition-transform', open && 'rotate-180')}
        />
      </button>

      {open ? (
        <div
          className="absolute right-0 top-full z-50 mt-2 w-64 animate-pop-in overflow-hidden rounded-3xl border border-black/[0.08] bg-white p-1.5 shadow-card"
          role="listbox"
          aria-label="Display currency"
        >
          <p className="px-3 pb-1.5 pt-2 text-[10px] font-bold uppercase tracking-[0.16em] text-cream-mute">
            View balance in
          </p>
          {CURRENCIES.map((c) => {
            const active = c.code === currency;
            return (
              <button
                key={c.code}
                role="option"
                aria-selected={active}
                type="button"
                onClick={() => {
                  setCurrency(c.code);
                  setOpen(false);
                }}
                className={cn(
                  'flex w-full items-center justify-between gap-2 rounded-2xl px-3 py-2.5 text-left transition-colors',
                  active ? 'bg-butter/25' : 'hover:bg-black/[0.04]',
                )}
              >
                <span className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-black/[0.05] text-[13px] font-bold text-cream-dim">
                    {c.symbol}
                  </span>
                  <span>
                    <span className="block text-[13px] font-bold text-cream">{c.code}</span>
                    <span className="block text-[11px] text-cream-mute">
                      1 USD = {c.rate.toLocaleString('en-US')} {c.code}
                    </span>
                  </span>
                </span>
                {active ? <Check className="h-4 w-4 text-butter-300" /> : null}
              </button>
            );
          })}
          <p className="px-3 pb-2 pt-1.5 text-[10px] leading-relaxed text-cream-mute">
            Reference rates for display only. Test Dollars are demo USD units.
          </p>
        </div>
      ) : null}
    </div>
  );
}
