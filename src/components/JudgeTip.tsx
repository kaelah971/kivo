'use client';

import { Suspense, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { Compass, X } from 'lucide-react';
import { JUDGE_TIPS } from '@/lib/judge-tour';

function JudgeTipInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const raw = searchParams.get('tip');
  const tip = raw && Object.prototype.hasOwnProperty.call(JUDGE_TIPS, raw) ? JUDGE_TIPS[raw] : null;
  const [dismissed, setDismissed] = useState<string | null>(null);

  if (!tip || tip.route !== pathname || dismissed === tip.id) return null;
  const activeTip = tip;

  function dismiss() {
    setDismissed(activeTip.id);
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('tip');
      window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
    } catch {
      /* ignore */
    }
  }

  return (
    <aside
      role="note"
      aria-label="Judge tip"
      data-testid="judge-tip"
      data-tip-id={activeTip.id}
      className="mb-4 flex animate-fade-up items-start gap-2.5 rounded-2xl border border-butter/45 bg-[#FFF7DF] px-3.5 py-3 text-cream shadow-[0_14px_30px_-24px_rgba(70,45,10,0.45)]"
    >
      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-butter text-[#1A1408]">
        <Compass className="h-4 w-4" strokeWidth={2.4} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#8A5A00]">
          Judge tip
        </p>
        <p className="mt-0.5 text-[12.5px] font-extrabold leading-snug text-cream">
          {activeTip.title}
        </p>
        <p className="mt-0.5 text-[11.5px] leading-relaxed text-cream-dim">{activeTip.body}</p>
      </div>
      <button
        type="button"
        onClick={dismiss}
        aria-label="Dismiss judge tip"
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-black/[0.05] text-cream transition-colors hover:bg-black/[0.09] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/70"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </aside>
  );
}

/** Renders the matching judge tip when a deep link carries ?tip=<id>. */
export default function JudgeTip() {
  return (
    <Suspense fallback={null}>
      <JudgeTipInner />
    </Suspense>
  );
}
