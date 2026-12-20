'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type TouchEvent as ReactTouchEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, Check, ExternalLink, Pause, Play, RotateCcw, X } from 'lucide-react';
import { useWallet } from '@/context/WalletContext';
import { cn } from '@/lib/format';
import {
  TOUR_STEPS,
  getDemoSurface,
  getTourStepNumber,
  type TourStep,
} from '@/lib/judge-tour';
import JudgeModeTag from './JudgeModeTag';
import KivoMark from './KivoMark';

export interface JudgeTourProps {
  open: boolean;
  /** Step to open on (slug or 1-based number); defaults to the first step. */
  initialStepId?: string;
  /** Autoplay when opened unless the visitor prefers reduced motion. */
  autoplay?: boolean;
  onClose: () => void;
  /** Called whenever the visible step changes (used to sync ?step= on the landing page). */
  onStepChange?: (stepId: string, index: number) => void;
}

const TOTAL = TOUR_STEPS.length;
const FOCUSABLE =
  'button:not([disabled]):not([tabindex="-1"]), a[href]:not([tabindex="-1"]), [tabindex]:not([tabindex="-1"])';

function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

/**
 * The guided 10-step, 60-second judge tour.
 *
 * Opens over the landing page (/?) or over the unlocked demo app (chip).
 * Autoplay honours prefers-reduced-motion (starts paused), resets on every
 * manual step change, and stops on the last step. Esc, backdrop click, arrow
 * keys, dots, Prev/Next, touch swipe and the Play/Pause button all work; focus
 * is trapped inside the dialog and returned to the trigger on close.
 */
export default function JudgeTour({
  open,
  initialStepId,
  autoplay = true,
  onClose,
  onStepChange,
}: JudgeTourProps) {
  const router = useRouter();
  const { unlocked, unlockWithDemo, isDemo, profile } = useWallet();

  const [mounted, setMounted] = useState(false);
  const [index, setIndex] = useState(() => Math.max(0, getTourStepNumber(initialStepId) - 1));
  const [wantPlay, setWantPlay] = useState(false);
  const [completed, setCompleted] = useState(false);

  const dialogRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const touchRef = useRef<{ x: number; y: number } | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const onStepChangeRef = useRef(onStepChange);
  onStepChangeRef.current = onStepChange;

  useEffect(() => {
    setMounted(true);
  }, []);

  const goToStep = useCallback((next: number) => {
    setCompleted(false);
    setIndex(((next % TOTAL) + TOTAL) % TOTAL);
  }, []);

  const goRelative = useCallback((delta: number) => {
    setCompleted(false);
    setIndex((i) => (i + delta + TOTAL) % TOTAL);
  }, []);

  /* Reset to the requested step whenever the tour opens. */
  useEffect(() => {
    if (!open) return;
    setIndex(Math.max(0, getTourStepNumber(initialStepId) - 1));
    setCompleted(false);
    setWantPlay(Boolean(autoplay && !prefersReducedMotion()));
  }, [open, initialStepId, autoplay]);

  /* Warm the cache for every step image when the tour opens, so switching
     steps shows the screenshot immediately even on a slow connection. */
  useEffect(() => {
    if (!open) return;
    for (const step of TOUR_STEPS) {
      const preload = new Image();
      preload.decoding = 'async';
      preload.src = step.image;
    }
  }, [open]);

  /* Lock page scroll, move focus into the dialog, and restore both on close. */
  useEffect(() => {
    if (!open || !mounted) return;
    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = previousOverflow;
      if (previousFocus && previousFocus.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, [open, mounted]);

  /* Keyboard: Esc closes, arrows move, Tab stays inside the dialog. */
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        goRelative(1);
        return;
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        goRelative(-1);
        return;
      }
      if (event.key === 'Tab') {
        const dialog = dialogRef.current;
        if (!dialog) return;
        const nodes = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
          (el) => el.getClientRects().length > 0,
        );
        if (nodes.length === 0) {
          event.preventDefault();
          dialog.focus();
          return;
        }
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
        const active = document.activeElement as HTMLElement | null;
        const inside = Boolean(active && dialog.contains(active));
        if (event.shiftKey) {
          if (!inside || active === first || active === dialog) {
            event.preventDefault();
            last.focus();
          }
        } else if (!inside || active === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, goRelative]);

  /* Reset the timer bar when the step or open state changes. */
  useEffect(() => {
    if (barRef.current) barRef.current.style.transform = 'scaleX(0)';
    progressRef.current?.setAttribute('aria-valuenow', '0');
  }, [index, open]);

  const playing = open && wantPlay;

  /* Autoplay clock (requestAnimationFrame, one step at a time). */
  useEffect(() => {
    if (!playing) return;
    const bar = barRef.current;
    const progress = progressRef.current;
    const duration = TOUR_STEPS[index].durationMs;
    const startedAt = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const ratio = Math.max(0, Math.min(1, (now - startedAt) / duration));
      if (bar) bar.style.transform = `scaleX(${ratio})`;
      progress?.setAttribute('aria-valuenow', String(Math.round(ratio * 100)));
      if (ratio >= 1) {
        if (index >= TOTAL - 1) {
          setCompleted(true);
          setWantPlay(false);
          return;
        }
        setIndex((i) => (i >= TOTAL - 1 ? i : i + 1));
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, index]);

  /* Tell the parent which step is visible (for ?step= URL sync). */
  useEffect(() => {
    if (!open) return;
    onStepChangeRef.current?.(TOUR_STEPS[index].id, index);
  }, [open, index]);

  const step: TourStep = TOUR_STEPS[index];
  const surface = getDemoSurface(step.surfaceId);
  const external = Boolean(surface?.external);
  const actionLabel = surface?.action ?? 'Open this screen';

  function handleTogglePlay() {
    if (wantPlay) {
      setWantPlay(false);
      return;
    }
    if (completed) {
      setCompleted(false);
      setIndex(0);
    }
    setWantPlay(true);
  }

  function openCurrentSurface() {
    if (!surface) return;
    if (surface.external) {
      window.open(surface.path, '_blank', 'noopener,noreferrer');
      return;
    }
    if (!unlocked || (isDemo && profile.role !== 'owner')) {
      unlockWithDemo();
    }
    onCloseRef.current();
    router.push(surface.path);
  }

  function handleTouchStart(event: ReactTouchEvent<HTMLDivElement>) {
    const touch = event.touches[0];
    if (touch) touchRef.current = { x: touch.clientX, y: touch.clientY };
  }

  function handleTouchEnd(event: ReactTouchEvent<HTMLDivElement>) {
    const start = touchRef.current;
    touchRef.current = null;
    const touch = event.changedTouches[0];
    if (!start || !touch) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      goRelative(dx < 0 ? 1 : -1);
    }
  }

  if (!mounted || !open) return null;

  const status = playing ? 'Playing' : completed ? 'Finished' : 'Paused';
  const playLabel = wantPlay ? 'Pause tour' : completed ? 'Replay tour' : 'Play tour';
  const isFilm = step.mode === 'film';

  const controlClass =
    'flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-black/[0.08] bg-white text-[#16130F] transition-colors hover:bg-[#F3EFE8] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC531] disabled:opacity-40';

  return createPortal(
    <div
      data-testid="judge-tour"
      data-step-id={step.id}
      data-step-index={index}
      className="fixed inset-0 z-[100] flex items-center justify-center p-2.5 sm:p-5"
    >
      <div
        data-testid="judge-tour-backdrop"
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 animate-fade-in bg-[#16130F]/65 backdrop-blur-sm"
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="judge-tour-title"
        aria-describedby="judge-tour-body"
        tabIndex={-1}
        className="relative z-10 flex max-h-[95dvh] w-full max-w-[960px] animate-fade-up flex-col overflow-hidden rounded-[26px] border border-black/[0.06] bg-[#FFFDF9] text-[#16130F] shadow-[0_50px_120px_-30px_rgba(22,19,15,0.7)] outline-none md:rounded-[34px]"
      >
        {/* Top bar */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-black/[0.06] px-4 py-2.5 md:px-6 md:py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <KivoMark className="h-7 w-7 shrink-0" />
            <span className="truncate text-[13px] font-extrabold tracking-[-0.02em]">
              Kivo judge tour
            </span>
            <span className="hidden shrink-0 rounded-full border border-black/[0.08] bg-white px-2.5 py-0.5 text-[10.5px] font-bold text-[#57534B] sm:inline-flex">
              60 seconds · 10 steps
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span
              data-testid="judge-tour-counter"
              aria-hidden="true"
              className="tabular rounded-full bg-[#16130F] px-2.5 py-1 text-[11px] font-extrabold text-[#F5F0E6]"
            >
              {index + 1} / {TOTAL}
            </span>
            <button
              type="button"
              onClick={onClose}
              data-testid="judge-tour-close"
              aria-label="Close tour"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-black/[0.05] text-[#16130F] transition-colors hover:bg-black/[0.1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC531]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div
          className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto overscroll-contain md:grid-cols-[minmax(0,0.84fr)_minmax(0,1.16fr)] md:overflow-hidden"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {/* Visual stage */}
          <div
            className={cn(
              'relative flex shrink-0 items-center justify-center overflow-hidden px-4 py-3 md:px-7 md:py-7',
              isFilm ? 'bg-[#12100D]' : 'bg-[#F3EFE8]',
            )}
          >
            <div
              aria-hidden="true"
              className={cn(
                'pointer-events-none absolute inset-0',
                isFilm
                  ? 'bg-[radial-gradient(420px_260px_at_50%_20%,rgba(255,197,49,0.22),transparent_72%)]'
                  : 'bg-[radial-gradient(420px_300px_at_50%_20%,rgba(255,197,49,0.34),transparent_72%)]',
              )}
            />
            {isFilm ? (
              <img
                key={step.id}
                src={step.image}
                alt={step.alt}
                width={960}
                height={540}
                decoding="async"
                className="relative max-h-[26dvh] w-full max-w-[460px] animate-fade-in rounded-2xl border border-white/10 object-contain shadow-[0_30px_60px_-24px_rgba(0,0,0,0.8)] md:max-h-[420px]"
              />
            ) : (
              <div className="relative flex h-[27dvh] min-h-[190px] w-full items-center justify-center sm:h-[30dvh] md:h-[min(58dvh,490px)]">
                <img
                  key={step.id}
                  src={step.image}
                  alt={step.alt}
                  width={780}
                  height={1688}
                  decoding="async"
                  className="h-full w-auto max-w-full animate-fade-in rounded-[22px] border-[5px] border-[#16130F] bg-[#16130F] object-cover object-top shadow-[0_34px_60px_-26px_rgba(22,19,15,0.6)]"
                />
              </div>
            )}
          </div>

          {/* Copy */}
          <div className="flex min-h-0 flex-col px-4 pb-4 pt-4 md:overflow-y-auto md:px-8 md:py-7">
            <div className="flex flex-wrap items-center gap-2">
              <JudgeModeTag mode={step.mode} />
              <span className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#C2410C]">
                {step.kicker}
              </span>
            </div>
            <h2
              id="judge-tour-title"
              data-testid="judge-tour-title"
              className="mt-2.5 text-[24px] font-semibold leading-[1.03] tracking-[-0.04em] sm:text-[30px] md:text-[34px]"
            >
              {step.title}
            </h2>
            <p
              id="judge-tour-body"
              data-testid="judge-tour-body"
              className="mt-2.5 text-[13px] leading-relaxed text-[#57534B] md:text-[14.5px]"
            >
              {step.body}
            </p>
            {step.modeNote ? (
              <p
                data-testid="judge-tour-mode-note"
                className="mt-2.5 rounded-xl border border-black/[0.06] bg-white px-3 py-2 text-[11.5px] font-semibold leading-relaxed text-[#57534B]"
              >
                {step.modeNote}
              </p>
            ) : null}
            <p className="mt-3 inline-flex w-fit items-center gap-1.5 rounded-full border border-black/[0.07] bg-[#F3EFE8] px-3 py-1.5 text-[11.5px] font-bold leading-snug text-[#16130F]">
              <Check className="h-3.5 w-3.5 shrink-0 text-[#C2410C]" strokeWidth={3} />
              {step.proof}
            </p>

            <div className="mt-4 md:mt-auto md:pt-5">
              <button
                type="button"
                onClick={openCurrentSurface}
                data-testid="judge-tour-open-screen"
                data-surface-id={step.surfaceId}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#16130F] px-5 py-2.5 text-center text-[13px] font-extrabold leading-snug text-[#F5F0E6] shadow-[0_16px_34px_-18px_rgba(22,19,15,0.7)] transition-colors hover:bg-[#2A241C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC531] focus-visible:ring-offset-2 sm:w-auto"
              >
                {actionLabel}
                {external ? (
                  <ExternalLink className="h-4 w-4 shrink-0" />
                ) : (
                  <ArrowRight className="h-4 w-4 shrink-0" />
                )}
              </button>
              {!external ? (
                <p className="mt-2 text-[11px] leading-relaxed text-[#8C867C]">
                  Opens the seeded demo wallet on this screen. No signup, no passkey. Test Dollars only.
                </p>
              ) : (
                <p className="mt-2 text-[11px] leading-relaxed text-[#8C867C]">
                  Opens the recorded release film in a new tab. The hosted demo stays in Interactive Sandbox.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="shrink-0 border-t border-black/[0.06] bg-white px-3 pb-3 pt-2.5 md:px-6">
          <div
            ref={progressRef}
            role="progressbar"
            aria-label="Time on this step"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={0}
            className="h-1.5 w-full overflow-hidden rounded-full bg-black/[0.07]"
          >
            <div
              ref={barRef}
              data-testid="judge-tour-progress-bar"
              className="h-full w-full origin-left rounded-full bg-gradient-to-r from-[#FFC531] to-[#FF6A1A]"
              style={{ transform: 'scaleX(0)' }}
            />
          </div>
          <div className="mt-2.5 flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => goRelative(-1)}
              data-testid="judge-tour-prev"
              aria-label="Previous step"
              className={controlClass}
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleTogglePlay}
              data-testid="judge-tour-play"
              aria-label={playLabel}
              className={cn(controlClass, 'border-transparent bg-[#FFC531] hover:bg-[#FFD25A]')}
            >
              {wantPlay ? (
                <Pause className="h-4 w-4" fill="currentColor" />
              ) : completed ? (
                <RotateCcw className="h-4 w-4" />
              ) : (
                <Play className="h-4 w-4" fill="currentColor" />
              )}
            </button>
            <div
              role="group"
              aria-label="Tour steps"
              className="flex min-w-0 flex-1 items-center justify-center gap-1.5"
            >
              {TOUR_STEPS.map((s, i) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => goToStep(i)}
                  data-testid={`judge-tour-dot-${s.id}`}
                  aria-label={`Step ${i + 1}: ${s.title}`}
                  aria-current={i === index ? 'step' : undefined}
                  tabIndex={i === index ? 0 : -1}
                  className={cn(
                    'h-2.5 shrink-0 rounded-full transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC531] focus-visible:ring-offset-2',
                    i === index ? 'w-6 bg-[#16130F]' : 'w-2.5 bg-black/15 hover:bg-black/35',
                  )}
                />
              ))}
            </div>
            <span
              data-testid="judge-tour-status"
              className="hidden shrink-0 rounded-full bg-black/[0.05] px-2 py-1 text-[10px] font-bold text-[#57534B] lg:inline-flex"
            >
              {status}
            </span>
            <button
              type="button"
              onClick={() => goRelative(1)}
              data-testid="judge-tour-next"
              aria-label="Next step"
              className={controlClass}
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <p className="sr-only" aria-live="polite" data-testid="judge-tour-live">
          Step {index + 1} of {TOTAL}: {step.title}
        </p>
      </div>
    </div>,
    document.body,
  );
}
