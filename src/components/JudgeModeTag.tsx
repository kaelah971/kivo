import { TOUR_MODES, type TourModeKey } from '@/lib/judge-tour';
import { cn } from '@/lib/format';

const MODE_STYLES: Record<TourModeKey, string> = {
  sandbox: 'border-[#16130F]/10 bg-[#16130F] text-[#F5F0E6]',
  film: 'border-[#FFC531]/30 bg-[#16130F] text-[#FFC531]',
  testPreview: 'border-[#F0A90A]/40 bg-[#FFF1C9] text-[#7A3B00]',
  simulated: 'border-[#2C8C7D]/30 bg-[#DFF3EF] text-[#0A4A40]',
  roadmap: 'border-black/[0.10] bg-white text-[#57534B]',
};

const MODE_DOTS: Record<TourModeKey, string> = {
  sandbox: 'bg-[#FFC531]',
  film: 'bg-[#FFC531]',
  testPreview: 'bg-[#F0A90A]',
  simulated: 'bg-[#2C8C7D]',
  roadmap: 'bg-[#8C867C]',
};

/** One consistent, honest mode tag for every screen, card and tour step. */
export default function JudgeModeTag({
  mode,
  className,
}: {
  mode: TourModeKey;
  className?: string;
}) {
  return (
    <span
      data-mode={mode}
      className={cn(
        'inline-flex w-fit items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-extrabold leading-none',
        MODE_STYLES[mode],
        className,
      )}
    >
      <span aria-hidden="true" className={cn('h-1.5 w-1.5 shrink-0 rounded-full', MODE_DOTS[mode])} />
      {TOUR_MODES[mode]}
    </span>
  );
}
