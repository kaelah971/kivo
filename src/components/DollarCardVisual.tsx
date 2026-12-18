'use client';

import { Snowflake, Wifi } from 'lucide-react';
import { formatUsd } from '@/lib/currency';
import { cn } from '@/lib/format';

export default function DollarCardVisual({
  balanceUsd = 0,
  last4,
  expiry,
  holder,
  frozen = false,
  issued = true,
  className,
}: {
  balanceUsd?: number;
  last4?: string;
  expiry?: string;
  holder: string;
  frozen?: boolean;
  issued?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'relative aspect-[1.6/1] w-full overflow-hidden rounded-[26px] border border-butter-300/50 bg-[linear-gradient(135deg,#F9E7A4_0%,#F7E08B_42%,#E6C45C_100%)] p-5 text-[#211905] shadow-[0_24px_55px_-26px_rgba(247,224,139,0.55)]',
        className,
      )}
      aria-label={
        issued
          ? `Kivo test Dollar Card${frozen ? ' (frozen)' : ''}, balance ${formatUsd(balanceUsd)}`
          : 'Kivo test Dollar Card preview'
      }
    >
      {/* Soft brand light + pattern */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-14 -top-16 h-52 w-52 rounded-full bg-white/35 blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-20 -left-12 h-48 w-48 rounded-full bg-[#211905]/[0.1] blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_78%_0%,rgba(255,255,255,0.45),transparent_46%)]"
      />

      <div className="relative flex h-full flex-col justify-between">
        {/* Top row */}
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[21px] font-extrabold leading-none tracking-[-0.05em]">kivo</p>
            <p className="mt-1 text-[9px] font-extrabold uppercase tracking-[0.22em] text-[#211905]/70">
              Dollar Card
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#211905]/25 bg-[#211905]/[0.07] px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-[0.14em]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#211905]/70" />
            Test card
          </span>
        </div>

        {/* Chip + balance */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="relative flex h-8 w-11 items-center justify-center overflow-hidden rounded-[7px] border border-[#211905]/30 bg-gradient-to-br from-[#F5E7B2] via-[#D8B65C] to-[#A9853A]">
              <span className="absolute inset-x-1.5 top-1/2 h-px -translate-y-1/2 bg-[#211905]/35" />
              <span className="absolute inset-y-1.5 left-1/2 w-px -translate-x-1/2 bg-[#211905]/35" />
              <span className="h-3 w-4 rounded-[3px] border border-[#211905]/35" />
            </span>
            <Wifi className="h-6 w-6 rotate-90 text-[#211905]/85" strokeWidth={2.4} />
          </div>
          <div className="min-w-0 text-right">
            <p className="text-[9px] font-extrabold uppercase tracking-[0.18em] text-[#211905]/65">
              {issued ? 'Card balance' : 'For subscriptions'}
            </p>
            <p className="tabular truncate text-[22px] font-extrabold leading-tight tracking-[-0.03em]">
              {issued ? formatUsd(balanceUsd) : 'Dollars anywhere'}
            </p>
          </div>
        </div>

        {/* Holder + number */}
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[8.5px] font-extrabold uppercase tracking-[0.16em] text-[#211905]/60">
              Card holder
            </p>
            <p className="truncate text-[12px] font-extrabold uppercase tracking-[0.04em]">
              {holder || 'Kivo Owner'}
            </p>
          </div>
          <div className="shrink-0 text-right">
            <p className="font-mono text-[12px] font-bold tracking-[0.04em]">
              •••• •••• •••• {issued ? last4 || '2424' : '••••'}
            </p>
            <p className="mt-0.5 text-[9px] font-extrabold uppercase tracking-[0.12em] text-[#211905]/65">
              {issued ? `Exp ${expiry || '12/29'}` : 'Issuer coming soon'}
            </p>
          </div>
        </div>
      </div>

      {frozen ? (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-[#0B100E]/65 backdrop-blur-[3px]">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-cream">
            <Snowflake className="h-6 w-6" />
          </span>
          <span className="text-[13px] font-extrabold uppercase tracking-[0.2em] text-cream">
            Frozen
          </span>
        </div>
      ) : null}
    </div>
  );
}
