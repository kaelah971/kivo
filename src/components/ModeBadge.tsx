'use client';

import { useWallet } from '@/context/WalletContext';
import { cn } from '@/lib/format';

export default function ModeBadge({ className }: { className?: string }) {
  const { fiberMode, fiberLoading } = useWallet();

  if (fiberLoading) {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full border border-black/[0.08] bg-black/[0.045] px-2.5 py-1 text-[10.5px] font-bold tracking-wide text-cream-dim',
          className,
        )}
        title="Checking Fiber node status…"
      >
        <span className="h-1.5 w-1.5 animate-soft-pulse rounded-full bg-cream-dim" />
        Checking Fiber
      </span>
    );
  }

  const live = fiberMode === 'live';
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-bold tracking-wide',
        live ? 'border-mint/30 bg-mint/10 text-mint' : 'border-warn/30 bg-warn/10 text-warn',
        className,
      )}
      title={
        live
          ? 'Connected to a local Fiber testnet node, payments settle over Fiber.'
          : 'No local fnn node reachable, payments run in the clearly-labelled Interactive Sandbox.'
      }
    >
      <span
        className={cn(
          'h-1.5 w-1.5 rounded-full',
          live ? 'animate-soft-pulse bg-mint' : 'bg-warn',
        )}
      />
      {live ? 'Live Fiber Testnet' : 'Interactive Sandbox'}
    </span>
  );
}
