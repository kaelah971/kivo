'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from '@/lib/format';

export function Switch({
  checked,
  onChange,
  label,
  tone = 'default',
  disabled,
  id,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  tone?: 'default' | 'danger' | 'warn';
  disabled?: boolean;
  id?: string;
}) {
  const onTrack =
    tone === 'danger'
      ? 'border-danger/70 bg-danger/90'
      : tone === 'warn'
        ? 'border-warn/70 bg-warn/90'
        : 'border-butter/70 bg-butter';
  return (
    <button
      type="button"
      role="switch"
      id={id}
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex h-[28px] w-[50px] shrink-0 items-center rounded-full border transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/60 focus-visible:ring-offset-2 focus-visible:ring-offset-shell disabled:opacity-50',
        checked ? onTrack : 'border-black/10 bg-black/[0.08]',
      )}
    >
      <span
        className={cn(
          'pointer-events-none inline-block h-[22px] w-[22px] rounded-full shadow-[0_2px_6px_rgba(0,0,0,0.45)] transition-transform duration-200 ease-out',
          checked
            ? 'translate-x-[23px] bg-[#140A06]'
            : 'translate-x-[3px] bg-white shadow-[0_1px_4px_rgba(0,0,0,0.25)]',
        )}
      />
    </button>
  );
}

export function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  children: ReactNode;
}) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  if (!open || !mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-end justify-center">
      <div
        className="absolute inset-0 animate-fade-in bg-[#16130F]/45 backdrop-blur-[3px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        className="relative z-10 max-h-[92dvh] w-full max-w-[430px] animate-sheet-up overflow-hidden rounded-t-[32px] border-t border-black/[0.06] bg-[#FFFDF9] shadow-sheet"
      >
        <div className="mx-auto mt-2.5 h-1.5 w-11 rounded-full bg-black/15" aria-hidden="true" />
        <div className="flex items-center justify-between gap-3 px-5 pb-1 pt-3">
          <div className="min-w-0 truncate text-[12px] font-extrabold uppercase tracking-[0.16em] text-cream-mute">
            {title}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-black/[0.05] text-cream transition-colors hover:bg-black/[0.09] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/70"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="max-h-[calc(92dvh-60px)] overflow-y-auto overscroll-contain px-5 pb-[max(env(safe-area-inset-bottom),1.5rem)] pt-2">
          {children}
        </div>
      </div>
    </div>,
    document.body,
  );
}
