import type { SpendingKey } from './fiber/types';

export interface AvatarColors {
  bg: string;
  fg: string;
}

/** Pastel avatar pairs — no coral/orange; butter-cream leads the palette. */
export const AVATAR_PALETTE: AvatarColors[] = [
  { bg: '#F9E7A4', fg: '#4A3905' }, // butter cream
  { bg: '#C9E4FF', fg: '#0C2F52' }, // sky
  { bg: '#CDEFE0', fg: '#0E3B2A' }, // mint
  { bg: '#DCD3FF', fg: '#2B1B66' }, // lavender
  { bg: '#F8D8E4', fg: '#5A1B34' }, // rose
];

export function avatarFor(name: string): AvatarColors {
  const code = name.trim().charCodeAt(0) || 0;
  return AVATAR_PALETTE[code % AVATAR_PALETTE.length];
}

export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

export function initials(label: string): string {
  const clean = label
    .replace(/\(.*?\)/g, ' ')
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .trim();
  if (!clean) return 'K';
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

/** A short display name for titles: "Sam (Uni Brother)" -> "Sam". */
export function shortName(label: string): string {
  return label.replace(/\s*\(.*?\)\s*/g, ' ').trim() || label;
}

export function timeAgo(iso: string): string {
  const then = new Date(iso).getTime();
  if (!Number.isFinite(then)) return '';
  const diff = Math.max(0, Date.now() - then);
  const min = Math.floor(diff / 60000);
  if (min < 1) return 'just now';
  if (min < 60) return `${min}m ago`;
  const hrs = Math.floor(min / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return 'yesterday';
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return iso;
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

/** Display a date-only value without timezone drift. */
export function formatDateOnly(value: string): string {
  const datePart = value.slice(0, 10);
  const [y, m, d] = datePart.split('-').map(Number);
  if (!y || !m || !d) return value;
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function shortHash(hash: string, head = 10, tail = 6): string {
  if (hash.length <= head + tail + 1) return hash;
  return `${hash.slice(0, head)}…${hash.slice(-tail)}`;
}

export function shortFingerprint(fp: string): string {
  if (fp.length <= 17) return fp;
  return `${fp.slice(0, 12)}…${fp.slice(-3)}`;
}

export function keyRemaining(key: SpendingKey): number {
  return Math.max(0, Math.round((key.periodLimitUsd - key.spentInPeriodUsd) * 100) / 100);
}

export function keyProgressPct(key: SpendingKey): number {
  if (key.periodLimitUsd <= 0) return 0;
  return Math.min(100, Math.max(0, (key.spentInPeriodUsd / key.periodLimitUsd) * 100));
}

export function isKeyExpired(key: SpendingKey, now: Date = new Date()): boolean {
  const t = new Date(key.expiresAt).getTime();
  return Number.isFinite(t) && t < now.getTime();
}

export function periodLabel(key: Pick<SpendingKey, 'period'>): string {
  return key.period === 'weekly' ? 'this week' : 'today';
}

/** Human label for the fee label in a receipt. */
export function formatLatency(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return '—';
  if (ms < 1000) return `${Math.round(ms)} ms`;
  return `${(ms / 1000).toFixed(2)} s`;
}
