import type { CurrencyCode } from './fiber/types';
import { CURRENCY_MAP, round2 } from './currency';

/**
 * Kivo Codes — self-describing payment requests shared as QR codes or links.
 *
 *   https://kivo.app/pay?to=Campus%20Cafe&amount=1.50&memo=Lunch&ref=campus-cafe
 *   https://kivo.app/pay?to=Sam&amount=10.00&memo=Textbooks&cur=NGN&local=16000
 *
 * A Kivo Code carries only the request (payee, amount, memo). Optional `cur` +
 * `local` record the local currency the requester asked in (reference-rate
 * display only — `amount` in Test Dollars is always what settles). When the
 * payer confirms, Kivo runs the Policy Layer and settles through Fiber (fresh
 * invoice on the recipient node in Live mode, or the labelled Interactive
 * Sandbox).
 */

export interface KivoCodePayload {
  payee: string;
  amountUsd: number;
  memo?: string;
  ref?: string;
  /** Local currency the request was quoted in (e.g. NGN). Display only. */
  localCurrency?: CurrencyCode;
  /** Amount in `localCurrency` the requester typed (e.g. 16000). */
  localAmount?: number;
}

export const MAX_KIVO_CODE_USD = 10000;

export type KivoCodeSource = 'camera' | 'paste' | 'image' | 'demo' | 'link';

export const DEMO_CODES: Array<KivoCodePayload & { id: string; hint: string }> = [
  {
    id: 'campus-cafe',
    payee: 'Campus Cafe',
    amountUsd: 1.5,
    memo: 'Lunch',
    ref: 'campus-cafe',
    hint: 'Allowlisted · inside Sam’s $10 cap',
  },
  {
    id: 'mias-bakery',
    payee: "Mia's Bakery",
    amountUsd: 3.5,
    memo: 'Bread & pastry',
    ref: 'mias-bakery',
    hint: 'Allowlisted · inside cap',
  },
  {
    id: 'sneaker-store',
    payee: 'Sneaker Store',
    amountUsd: 12,
    memo: 'Sneakers',
    ref: 'sneaker-store',
    hint: 'Over Sam’s $10 / tap cap · should refuse',
  },
];

export function buildKivoCodeLink(payload: KivoCodePayload, origin?: string): string {
  const base = (
    origin ??
    (typeof window !== 'undefined' ? window.location.origin : 'https://kivo-ashen.vercel.app')
  ).replace(/\/+$/, '');
  const params = new URLSearchParams();
  params.set('to', payload.payee.trim().slice(0, 60));
  params.set('amount', round2(payload.amountUsd).toFixed(2));
  if (payload.memo && payload.memo.trim()) params.set('memo', payload.memo.trim().slice(0, 80));
  if (payload.ref && payload.ref.trim()) params.set('ref', payload.ref.trim().slice(0, 32));
  if (
    payload.localCurrency &&
    payload.localCurrency !== 'USD' &&
    typeof payload.localAmount === 'number' &&
    Number.isFinite(payload.localAmount) &&
    payload.localAmount > 0
  ) {
    params.set('cur', payload.localCurrency);
    params.set('local', String(Math.round(payload.localAmount * 100) / 100));
  }
  return `${base}/pay?${params.toString()}`;
}

export type KivoCodeParseResult =
  | { ok: true; payload: KivoCodePayload }
  | { ok: false; error: string };

export function parseKivoCode(raw: string): KivoCodeParseResult {
  const cleaned = (raw ?? '').trim();
  if (!cleaned) return { ok: false, error: 'Paste a Kivo payment link first.' };
  if (cleaned.length > 1200) return { ok: false, error: 'That code is too long to be a Kivo Code.' };

  let url: URL;
  try {
    if (/^kivo:\/\//i.test(cleaned)) {
      url = new URL(cleaned.replace(/^kivo:\/\//i, 'https://kivo.app/'));
    } else {
      url = new URL(cleaned);
    }
  } catch {
    return { ok: false, error: 'That isn’t a valid Kivo Code link.' };
  }

  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    return { ok: false, error: 'That isn’t a Kivo Code link.' };
  }
  if (!/\/pay\/?$/i.test(url.pathname)) {
    return { ok: false, error: 'That QR isn’t a Kivo Code — expected a Kivo /pay link.' };
  }

  const payee = (url.searchParams.get('to') ?? '').trim();
  const amountRaw = (url.searchParams.get('amount') ?? '').trim();
  const memo = (url.searchParams.get('memo') ?? '').trim();
  const ref = (url.searchParams.get('ref') ?? '').trim();

  if (!payee) return { ok: false, error: 'This Kivo Code is missing a payee.' };
  if (payee.length > 60) return { ok: false, error: 'This Kivo Code’s payee name is too long.' };

  const amount = Number(amountRaw);
  if (!amountRaw || !Number.isFinite(amount) || amount <= 0) {
    return { ok: false, error: 'This Kivo Code is missing a valid amount.' };
  }
  if (amount > MAX_KIVO_CODE_USD) {
    return {
      ok: false,
      error: `This Kivo Code asks for more than $${MAX_KIVO_CODE_USD.toLocaleString()} — not opening it.`,
    };
  }

  const localRaw = (url.searchParams.get('local') ?? '').trim();
  const curRaw = (url.searchParams.get('cur') ?? '').trim().toUpperCase();
  let localCurrency: CurrencyCode | undefined;
  let localAmount: number | undefined;
  if (localRaw && curRaw && curRaw !== 'USD' && curRaw in CURRENCY_MAP) {
    const local = Number(localRaw);
    if (Number.isFinite(local) && local > 0 && local <= 1_000_000_000_000) {
      localCurrency = curRaw as CurrencyCode;
      localAmount = Math.round(local * 100) / 100;
    }
  }

  return {
    ok: true,
    payload: {
      payee: payee.slice(0, 60),
      amountUsd: round2(amount),
      memo: memo ? memo.slice(0, 80) : undefined,
      ref: ref ? ref.slice(0, 32) : undefined,
      ...(localCurrency && localAmount ? { localCurrency, localAmount } : {}),
    },
  };
}
