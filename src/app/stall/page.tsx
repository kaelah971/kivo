'use client';

import { Suspense, useMemo } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, ArrowRight, Info, ShieldAlert, ShoppingBag, Store } from 'lucide-react';
import KivoMark from '@/components/KivoMark';
import { formatUsd } from '@/lib/currency';
import { decodeStallToken } from '@/lib/shop';

function StallContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('s') ?? '';
  const stall = useMemo(() => decodeStallToken(token), [token]);

  if (!stall) {
    return (
      <div className="animate-fade-up pt-3">
        <div className="flex items-center gap-2.5">
          <KivoMark className="h-9 w-9" />
          <span className="text-[22px] font-extrabold tracking-[-0.04em] text-cream">kivo</span>
        </div>
        <div className="card mt-8 p-5 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-danger/30 bg-danger/10 text-danger">
            <ShieldAlert className="h-5 w-5" />
          </span>
          <h1 className="mt-3 text-[20px] font-bold tracking-[-0.02em] text-cream">
            This stall link isn’t valid
          </h1>
          <p className="mx-auto mt-1.5 max-w-[300px] text-[12.5px] leading-relaxed text-cream-dim">
            The link may be incomplete. Ask the shop to share a fresh stall link or QR.
          </p>
          <Link href="/" className="btn-primary mt-4 flex h-12 w-full items-center justify-center text-[13.5px]">
            <ArrowLeft className="h-4 w-4" /> Go to Kivo
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-up">
      <header className="mb-5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <KivoMark className="h-9 w-9" />
          <span className="text-[22px] font-extrabold tracking-[-0.04em] text-cream">kivo</span>
        </div>
        <span className="chip">
          <Store className="h-3 w-3 text-butter-300" /> Stall
        </span>
      </header>

      <section className="relative overflow-hidden rounded-[28px] border border-butter/25 bg-gradient-to-b from-butter/[0.13] via-butter/[0.04] to-transparent p-4">
        <p className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-butter-300">
          Stall menu
        </p>
        <h1 className="mt-1 flex items-center gap-2.5 text-[28px] font-extrabold leading-[1.05] tracking-[-0.04em] text-cream">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-butter text-[#211905] shadow-glowButter">
            <Store className="h-5 w-5" />
          </span>
          {stall.n}
        </h1>
        {stall.t ? <p className="mt-2 text-[12.5px] leading-relaxed text-cream-dim">{stall.t}</p> : null}
      </section>

      <section className="mt-4" aria-labelledby="stall-menu-title">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <h2 id="stall-menu-title" className="section-title">
            Menu
          </h2>
          <span className="text-[10.5px] font-semibold text-cream-mute">Prices in Test Dollars</span>
        </div>

        {stall.p.length > 0 ? (
          <div className="space-y-2">
            {stall.p.map((item, index) => {
              const href = `/pay?to=${encodeURIComponent(stall.n)}&amount=${item.priceUsd.toFixed(2)}&memo=${encodeURIComponent(item.n)}`;
              return (
                <div
                  key={`${item.n}-${index}`}
                  className="card flex items-center gap-3 px-3.5 py-3"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-butter/20 bg-butter/10 text-butter-300">
                    <ShoppingBag className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-bold text-cream">{item.n}</p>
                    <p className="tabular mt-0.5 text-[12px] font-bold text-butter-300">
                      {formatUsd(item.priceUsd)}
                    </p>
                  </div>
                  <Link
                    href={href}
                    aria-label={`Pay with Kivo · ${item.n} ${formatUsd(item.priceUsd)}`}
                    className="btn-primary h-9 shrink-0 px-3.5 text-[11.5px]"
                  >
                    Pay with Kivo <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="card px-4 py-6 text-center text-[12.5px] text-cream-mute">
            Nothing on the menu yet — check back soon.
          </div>
        )}
      </section>

      <p className="mt-4 flex items-start gap-2 rounded-2xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-3 text-[10.5px] leading-relaxed text-cream-mute">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        <span>
          Paying opens Kivo Pay on your device: wallet sends settle in Interactive Sandbox, or over
          Live Fiber Testnet when local nodes are reachable. Test Dollars are demo USD units.
          External stall orders don’t sync back to the shop owner’s device yet — coming with a
          backend.
        </span>
      </p>

      <Link
        href="/"
        className="btn-secondary mt-4 flex h-12 w-full items-center justify-center text-[13.5px]"
      >
        <ArrowLeft className="h-4 w-4" /> Open Kivo
      </Link>
    </div>
  );
}

export default function StallPage() {
  return (
    <Suspense
      fallback={<div className="card p-6 text-center text-[12.5px] text-cream-mute">Opening stall…</div>}
    >
      <StallContent />
    </Suspense>
  );
}
