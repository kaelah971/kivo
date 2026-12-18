'use client';

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { cn } from '@/lib/format';

/**
 * GoHenry-style "slide to save" bar: drag the coin to the end (or press
 * ArrowRight / Enter) to move a small Test Dollar amount into savings.
 */
export default function SlideToSave({
  label,
  onComplete,
  icon = '🪙',
  className,
}: {
  label: string;
  onComplete: () => void;
  icon?: string;
  className?: string;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const startX = useRef(0);
  const [x, setX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [snapping, setSnapping] = useState(false);

  const THUMB = 46;

  function maxX() {
    return Math.max(0, (trackRef.current?.clientWidth ?? 0) - THUMB - 8);
  }

  function reset() {
    setSnapping(true);
    setX(0);
    window.setTimeout(() => setSnapping(false), 240);
  }

  function complete() {
    setDragging(false);
    reset();
    onComplete();
  }

  function handleDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== undefined && event.button !== 0) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    startX.current = event.clientX - x;
    setDragging(true);
  }

  function handleMove(event: PointerEvent<HTMLDivElement>) {
    if (!dragging) return;
    const next = Math.min(maxX(), Math.max(0, event.clientX - startX.current));
    setX(next);
  }

  function handleUp() {
    if (!dragging) return;
    setDragging(false);
    if (x >= maxX() - 6) complete();
    else reset();
  }

  function handleKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'ArrowRight' || event.key === 'End' || event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      complete();
    }
  }

  const max = maxX();
  const pct = max > 0 ? Math.round((x / max) * 100) : 0;

  return (
    <div
      ref={trackRef}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      onPointerDown={handleDown}
      onPointerMove={handleMove}
      onPointerUp={handleUp}
      onPointerCancel={handleUp}
      onKeyDown={handleKey}
      className={cn(
        'relative h-[52px] w-full touch-none select-none overflow-hidden rounded-full bg-white/25 text-white outline-none focus-visible:ring-2 focus-visible:ring-white/80',
        className,
      )}
    >
      <span
        className="pointer-events-none absolute inset-0 flex items-center justify-center pl-9 text-[12.5px] font-extrabold tracking-wide"
        style={{ opacity: Math.max(0, 1 - pct / 70) }}
      >
        {label}
      </span>
      <span
        className={cn(
          'absolute left-1 top-1 flex h-[44px] w-[44px] items-center justify-center rounded-full bg-white text-[22px] leading-none shadow-[0_8px_16px_-6px_rgba(70,45,10,0.45)]',
          dragging ? 'cursor-grabbing' : 'cursor-grab',
          !dragging && x === 0 && !snapping && 'slide-hint',
          snapping && 'transition-transform duration-200 ease-out',
        )}
        style={{ transform: `translateX(${x}px)` }}
        aria-hidden="true"
      >
        {icon}
      </span>
    </div>
  );
}
