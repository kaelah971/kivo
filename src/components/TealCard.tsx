import { cn } from '@/lib/format';

/** Shared teal "card" surface used for savings, the Dollar Card, balances and address cards. */
export const TEAL_CARD_CLASS =
  'relative overflow-hidden rounded-[28px] border border-[#BDEBE2]/40 bg-[linear-gradient(135deg,#A9E3D8_0%,#7CC7BA_48%,#58AFA1_100%)] text-[#0A241F] shadow-[0_24px_55px_-28px_rgba(124,199,186,0.6)]';

export function TealRings() {
  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-12 -top-16 h-48 w-48 rounded-full border border-[#0A241F]/10"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-2 -top-7 h-32 w-32 rounded-full border border-[#0A241F]/10"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-8 top-8 h-14 w-14 rounded-full border border-[#0A241F]/10"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-20 -left-12 h-44 w-44 rounded-full bg-white/25 blur-2xl"
      />
    </>
  );
}

export const TEAL_DARK_BUTTON_CLASS =
  'inline-flex items-center justify-center gap-1.5 rounded-full bg-[#0A241F] font-bold text-[#F7E08B] transition-colors hover:bg-[#0A241F]/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A241F]/50 disabled:opacity-50';

export function tealCardClass(className?: string): string {
  return cn(TEAL_CARD_CLASS, className);
}
