'use client';

import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { Sheet } from '@/components/ui';
import { useWallet } from '@/context/WalletContext';
import { STICKERS } from '@/lib/stickers';
import { cn } from '@/lib/format';

/** "Pick your sticker" sheet: choose the playful avatar shown on Home. */
export default function StickerSheet({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { sticker, setSticker } = useWallet();
  const [picked, setPicked] = useState<string>(STICKERS[0]);

  useEffect(() => {
    if (open) setPicked(sticker ?? STICKERS[0]);
  }, [open, sticker]);

  function useThisSticker() {
    setSticker(picked);
    onClose();
  }

  return (
    <Sheet open={open} onClose={onClose} title="Sticker">
      <div className="pb-1 text-center">
        <h2 className="text-[22px] font-extrabold tracking-[-0.03em] text-cream">
          Pick your sticker
        </h2>
        <p className="mt-1 text-[12.5px] font-semibold text-cream-dim">
          Change it whenever you like
        </p>

        <div className="mx-auto mt-4 flex h-[140px] w-[140px] items-center justify-center rounded-full bg-gradient-to-br from-butter/70 via-[#FFE9B8] to-[#FFD1E8] shadow-[0_24px_45px_-24px_rgba(240,169,10,0.55)]">
          <span
            key={picked}
            className="animate-pop-in text-[84px] leading-none drop-shadow-sm"
            aria-hidden="true"
          >
            {picked}
          </span>
        </div>

        <div className="mt-5 grid grid-cols-4 gap-2.5" role="group" aria-label="Stickers">
          {STICKERS.map((s) => {
            const active = picked === s;
            return (
              <button
                key={s}
                type="button"
                aria-pressed={active}
                aria-label={`Sticker ${s}`}
                onClick={() => setPicked(s)}
                className={cn(
                  'relative flex h-[62px] items-center justify-center rounded-[20px] border-2 text-[32px] leading-none transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/70',
                  active
                    ? 'border-[#16130F] bg-white shadow-[0_10px_20px_-12px_rgba(70,45,10,0.4)]'
                    : 'border-transparent bg-surface-2 hover:bg-white',
                )}
              >
                <span aria-hidden="true">{s}</span>
                {active ? (
                  <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#16130F] text-white">
                    <Check className="h-3 w-3" strokeWidth={3} />
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={useThisSticker}
          className="mt-5 w-full rounded-full bg-[#16130F] py-3.5 text-[14px] font-extrabold text-white transition-all hover:bg-[#2A251F] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/70"
        >
          Use this sticker
        </button>
      </div>
    </Sheet>
  );
}
