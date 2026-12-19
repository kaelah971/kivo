import { describe, expect, it } from 'vitest';
import { checkRateLimit, resetRateLimits } from '@/lib/rate-limit';

describe('in-memory fixed-window rate limiter', () => {
  it('allows requests up to the limit and blocks the next one in the same window', () => {
    resetRateLimits();
    const t0 = 1_000_000;
    for (let i = 0; i < 3; i += 1) {
      const res = checkRateLimit('wallet:1', 3, 60_000, t0 + i);
      expect(res.allowed).toBe(true);
      expect(res.remaining).toBe(2 - i);
    }
    const blocked = checkRateLimit('wallet:1', 3, 60_000, t0 + 10);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSec).toBeGreaterThan(0);
  });

  it('opens a fresh window after the window elapses', () => {
    resetRateLimits();
    const t0 = 5_000_000;
    expect(checkRateLimit('wallet:2', 1, 1000, t0).allowed).toBe(true);
    expect(checkRateLimit('wallet:2', 1, 1000, t0 + 500).allowed).toBe(false);
    expect(checkRateLimit('wallet:2', 1, 1000, t0 + 1000).allowed).toBe(true);
  });

  it('keeps separate buckets per key', () => {
    resetRateLimits();
    const t0 = 9_000_000;
    expect(checkRateLimit('a', 1, 60_000, t0).allowed).toBe(true);
    expect(checkRateLimit('a', 1, 60_000, t0).allowed).toBe(false);
    expect(checkRateLimit('b', 1, 60_000, t0).allowed).toBe(true);
  });

  it('resetRateLimits clears all buckets', () => {
    resetRateLimits();
    const t0 = 12_000_000;
    expect(checkRateLimit('c', 1, 60_000, t0).allowed).toBe(true);
    expect(checkRateLimit('c', 1, 60_000, t0).allowed).toBe(false);
    resetRateLimits();
    expect(checkRateLimit('c', 1, 60_000, t0).allowed).toBe(true);
  });
});
