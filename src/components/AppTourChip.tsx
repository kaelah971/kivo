'use client';

import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import JudgeTour from './JudgeTour';

/**
 * App-level "Judge tour · 60s" chip for the unlocked demo wallet.
 *
 * It renders inline at the top of the app content (in MobileShell) so it
 * never covers buttons or cards while a judge scrolls or follows a tip.
 * Opens the same 10-step tour over the app; each step's action navigates the
 * already-unlocked demo straight to that screen.
 */
export default function AppTourChip() {
  const [open, setOpen] = useState(false);
  const [nonce, setNonce] = useState(0);

  return (
    <>
      <div className="mb-3 flex justify-end" data-testid="app-tour-bar">
        <button
          type="button"
          data-testid="app-tour-chip"
          onClick={() => {
            setNonce((n) => n + 1);
            setOpen(true);
          }}
          aria-label="Open the 60-second judge tour"
          className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.08] bg-white/95 px-3 py-1.5 text-[11px] font-extrabold text-[#16130F] shadow-[0_10px_22px_-16px_rgba(70,45,10,0.5)] transition-all hover:bg-white active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/70"
        >
          <Sparkles className="h-3.5 w-3.5 text-[#C2410C]" aria-hidden="true" />
          Judge tour · 60s
        </button>
      </div>
      <JudgeTour key={nonce} open={open} onClose={() => setOpen(false)} />
    </>
  );
}
