import { cn } from '@/lib/format';

export function KivoMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[30%] bg-gradient-to-br from-[#FBF2CC] via-butter to-[#E6CC66] shadow-[0_6px_18px_-6px_rgba(247,224,139,0.55)]',
        className,
      )}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" className="h-[62%] w-[62%]" fill="none">
        <circle cx="8.6" cy="12" r="3.1" stroke="#211905" strokeWidth="2.3" />
        <path
          d="M11.7 12H20M17.2 12V14.7M19.5 12V13.8"
          stroke="#211905"
          strokeWidth="2.3"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

export default KivoMark;
