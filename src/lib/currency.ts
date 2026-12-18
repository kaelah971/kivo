import type { CurrencyCode } from './fiber/types';

export interface CurrencyInfo {
  code: CurrencyCode;
  label: string;
  shortLabel: string;
  /** Reference rate: 1 USD = rate units of this currency. Demo/display only. */
  rate: number;
  decimals: number;
  symbol: string;
}

/**
 * Reference display rates used for local-currency previews.
 * Test Dollars are demo USD units; these rates are indicative only and are
 * never used to settle real money.
 */
export const CURRENCIES: CurrencyInfo[] = [
  { code: 'USD', label: 'US Dollar', shortLabel: 'USD', rate: 1, decimals: 2, symbol: '$' },
  { code: 'NGN', label: 'Nigerian Naira', shortLabel: 'NGN', rate: 1600, decimals: 0, symbol: '₦' },
  { code: 'KES', label: 'Kenyan Shilling', shortLabel: 'KES', rate: 129.5, decimals: 0, symbol: 'KSh' },
  { code: 'IDR', label: 'Indonesian Rupiah', shortLabel: 'IDR', rate: 16200, decimals: 0, symbol: 'Rp' },
  { code: 'EUR', label: 'Euro', shortLabel: 'EUR', rate: 0.92, decimals: 2, symbol: '€' },
  { code: 'GBP', label: 'British Pound', shortLabel: 'GBP', rate: 0.79, decimals: 2, symbol: '£' },
  { code: 'SGD', label: 'Singapore Dollar', shortLabel: 'SGD', rate: 1.34, decimals: 2, symbol: 'S$' },
];

export const CURRENCY_MAP: Record<CurrencyCode, CurrencyInfo> = CURRENCIES.reduce(
  (acc, c) => {
    acc[c.code] = c;
    return acc;
  },
  {} as Record<CurrencyCode, CurrencyInfo>,
);

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function convertFromUsd(usd: number, code: CurrencyCode): number {
  return usd * CURRENCY_MAP[code].rate;
}

/** Format an amount that is already in `code` units (no conversion). */
export function formatLocal(value: number, code: CurrencyCode, opts?: { decimals?: number }): string {
  const info = CURRENCY_MAP[code];
  const decimals = opts?.decimals ?? info.decimals;
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(Math.abs(value));
  const negative = value < 0 ? '-' : '';
  return `${negative}${info.symbol}${formatted}`;
}

/** Format a USD amount in the display currency (reference rate). */
export function formatMoney(usd: number, code: CurrencyCode, opts?: { decimals?: number }): string {
  return formatLocal(convertFromUsd(usd, code), code, opts);
}

/** Format USD with a leading $ (policy limits and Test Dollar labels). */
export function formatUsd(usd: number, opts?: { signed?: boolean }): string {
  const abs = Math.abs(usd);
  const text = `$${new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(abs)}`;
  if (usd < 0) return `-${text}`;
  if (opts?.signed && usd > 0) return `+${text}`;
  return text;
}

/** Format a policy figure without trailing .00 where it reads cleaner. */
export function formatRuleUsd(usd: number): string {
  const whole = Math.round(usd);
  if (Math.abs(usd - whole) < 0.005) return `$${whole}`;
  return formatUsd(usd);
}

export function currencySymbol(code: CurrencyCode): string {
  return CURRENCY_MAP[code].symbol;
}
