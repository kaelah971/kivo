/**
 * Savings — Personal & Family pots with simulated test yield.
 *
 * Yield is a simulated test rate inspired by the reference concept ("about
 * 1.2% a year lately"): it changes, it is not a promise, and no real yield is
 * paid. Everything here moves Test Dollars inside the Kivo wallet ledger.
 */

export const SAVINGS_TEST_APY_PCT = 1.2;
export const SAVINGS_YEAR_MS = 365 * 24 * 60 * 60 * 1000;
export const SAVINGS_DAY_MS = 24 * 60 * 60 * 1000;
export const SAVINGS_FAST_FORWARD_DAYS = 30;

export type SavingsScope = 'personal' | 'family';

export interface SavingsBucket {
  balanceUsd: number;
  earnedUsd: number;
  lastAccruedAt: string;
}

export interface FamilyPayoutPlan {
  /** How much can leave Family savings for the Kivo wallet each payout (capped by balance at payout time). */
  amountUsd: number;
  /** 1–28 */
  dayOfMonth: number;
  /** "HH:MM" 24h local time */
  time: string;
  nextRunAt: string;
  lastRunAt?: string;
  createdAt: string;
}

export interface SavingsState {
  personal: SavingsBucket;
  family: SavingsBucket;
  familyPlan: FamilyPayoutPlan | null;
}

export function emptySavings(now: Date = new Date()): SavingsState {
  const iso = now.toISOString();
  return {
    personal: { balanceUsd: 0, earnedUsd: 0, lastAccruedAt: iso },
    family: { balanceUsd: 0, earnedUsd: 0, lastAccruedAt: iso },
    familyPlan: null,
  };
}

export function ordinal(day: number): string {
  const d = Math.max(1, Math.min(31, Math.round(day)));
  const mod100 = d % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${d}th`;
  switch (d % 10) {
    case 1:
      return `${d}st`;
    case 2:
      return `${d}nd`;
    case 3:
      return `${d}rd`;
    default:
      return `${d}th`;
  }
}

/** "09:00" -> "9:00 AM" */
export function formatPayoutTime(time: string): string {
  const [hRaw, mRaw] = time.split(':').map((n) => Number(n));
  if (!Number.isFinite(hRaw) || !Number.isFinite(mRaw)) return time;
  const h = Math.min(23, Math.max(0, Math.floor(hRaw)));
  const m = Math.min(59, Math.max(0, Math.floor(mRaw)));
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function formatPayoutDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatPayoutDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const date = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const time = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  return `${date} · ${time}`;
}

/** Next occurrence of day-of-month + local time; strictly after `from`. */
export function nextPayoutAt(
  dayOfMonth: number,
  time: string,
  from: Date = new Date(),
): string {
  const day = Math.min(28, Math.max(1, Math.round(dayOfMonth)));
  const [hRaw, mRaw] = time.split(':').map((n) => Number(n));
  const h = Number.isFinite(hRaw) ? Math.min(23, Math.max(0, Math.floor(hRaw))) : 9;
  const m = Number.isFinite(mRaw) ? Math.min(59, Math.max(0, Math.floor(mRaw))) : 0;
  const next = new Date(from.getTime());
  next.setDate(day);
  next.setHours(h, m, 0, 0);
  if (next.getTime() <= from.getTime()) {
    next.setMonth(next.getMonth() + 1);
    next.setDate(day);
    next.setHours(h, m, 0, 0);
  }
  return next.toISOString();
}

function accrueBucket(bucket: SavingsBucket, now: Date): { bucket: SavingsBucket; changed: boolean } {
  const last = new Date(bucket.lastAccruedAt).getTime();
  if (!Number.isFinite(last)) {
    return { bucket: { ...bucket, lastAccruedAt: now.toISOString() }, changed: true };
  }
  const elapsed = now.getTime() - last;
  // Ignore sub-second deltas so frequent ticks don't churn state.
  if (elapsed < 1000) return { bucket, changed: false };
  // Clamp runaway elapsed time (e.g. clock jumps) to two years.
  const effective = Math.min(elapsed, 2 * SAVINGS_YEAR_MS);
  const earn =
    bucket.balanceUsd > 0
      ? bucket.balanceUsd * (SAVINGS_TEST_APY_PCT / 100) * (effective / SAVINGS_YEAR_MS)
      : 0;
  return {
    bucket: {
      balanceUsd: bucket.balanceUsd + earn,
      earnedUsd: bucket.earnedUsd + earn,
      lastAccruedAt: now.toISOString(),
    },
    changed: true,
  };
}

/** Accrue simulated test yield on both pots up to `now`. Returns the same object if nothing changed. */
export function accrueSavings(savings: SavingsState, now: Date = new Date()): SavingsState {
  const p = accrueBucket(savings.personal, now);
  const f = accrueBucket(savings.family, now);
  if (!p.changed && !f.changed) return savings;
  return { ...savings, personal: p.bucket, family: f.bucket };
}

/** Projected test yield for a balance over N days at the indicative rate (not a promise). */
export function projectedYield(balanceUsd: number, days: number = SAVINGS_FAST_FORWARD_DAYS): number {
  if (!Number.isFinite(balanceUsd) || balanceUsd <= 0) return 0;
  return balanceUsd * (SAVINGS_TEST_APY_PCT / 100) * (days / 365);
}

/** 7-day equivalent at today's test rate — used for the "what it paid lately" hint. */
export function sevenDayEquivalent(balanceUsd: number): number {
  return projectedYield(balanceUsd, 7);
}
