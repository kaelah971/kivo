import type {
  CorridorTransfer,
  CurrencyCode,
  FiberMode,
  PayoutMethod,
  SavedContact,
} from './fiber/types';
import { CURRENCY_MAP, formatLocal, round2 } from './currency';

/**
 * Cross-border corridor helpers (display + quote only).
 *
 * Kivo settles everything in Test Dollars (demo USD units) over Fiber. The
 * corridor layer lets the sender think in their currency (USD / GBP / EUR /
 * SGD) and the recipient in their local currency (NGN / KES / IDR / …) at
 * Kivo reference rates. Those rates are illustrative — no FX conversion, local
 * payout or real remittance happens.
 */

/** Currencies the sender can think in. */
export const SEND_CURRENCIES: CurrencyCode[] = ['USD', 'GBP', 'EUR', 'SGD'];

/** Destination currencies offered in the Send screen's "They receive" selector. */
export const RECEIVE_CURRENCIES: CurrencyCode[] = ['NGN', 'KES', 'IDR', 'GBP', 'EUR', 'USD'];

export interface CorridorPreset {
  id: string;
  label: string;
  sendCurrency: CurrencyCode;
  receiveCurrency: CurrencyCode;
}

/** Quick corridor chips that flip the send/receive currencies live. */
export const CORRIDOR_PRESETS: CorridorPreset[] = [
  { id: 'us-ng', label: 'US → Nigeria', sendCurrency: 'USD', receiveCurrency: 'NGN' },
  { id: 'uk-ke', label: 'UK → Kenya', sendCurrency: 'GBP', receiveCurrency: 'KES' },
  { id: 'sg-id', label: 'SG → Indonesia', sendCurrency: 'SGD', receiveCurrency: 'IDR' },
  { id: 'eu-ng', label: 'EU → Nigeria', sendCurrency: 'EUR', receiveCurrency: 'NGN' },
];

export const PAYOUT_METHOD_LABEL: Record<PayoutMethod, string> = {
  bank: 'Bank account',
  mobile_money: 'Mobile money',
};

/**
 * Seeded contacts for the **demo wallet only** (the judge's "Try the demo"
 * playground). Real wallets start with no saved contacts — the owner saves
 * their own contacts with real payout details on the Send screen.
 */
export const DEMO_SEED_CONTACTS: Array<Omit<SavedContact, 'id' | 'createdAt'>> = [
  {
    name: 'Sam',
    city: 'Lagos',
    country: 'Nigeria',
    currency: 'NGN',
    method: 'mobile_money',
    provider: 'OPay',
    accountNumber: '0803 555 0142',
  },
  {
    name: 'Ada',
    city: 'Lagos',
    country: 'Nigeria',
    currency: 'NGN',
    method: 'bank',
    provider: 'GTBank',
    accountNumber: '0123456789',
  },
  {
    name: 'Budi',
    city: 'Jakarta',
    country: 'Indonesia',
    currency: 'IDR',
    method: 'bank',
    provider: 'BCA',
    accountNumber: '1234567890',
  },
  {
    name: 'Wanjiku',
    city: 'Nairobi',
    country: 'Kenya',
    currency: 'KES',
    method: 'mobile_money',
    provider: 'M-Pesa',
    accountNumber: '0712 345 678',
  },
];

/** Last 4 characters of an account/mobile-money number. */
export function accountLast4(accountNumber: string): string {
  return accountNumber.replace(/[^0-9A-Za-z]/g, '').slice(-4);
}

/** `•••• 6789` style mask — full numbers never leave the saved contact record. */
export function maskAccount(accountNumber: string): string {
  return `•••• ${accountLast4(accountNumber)}`;
}

/** `Lagos · NGN` tag (or just `NGN` when no city was saved). */
export function contactTag(contact: { city?: string; currency: CurrencyCode }): string {
  return contact.city ? `${contact.city} · ${contact.currency}` : contact.currency;
}

/** `Bank account · GTBank · •••• 6789` */
export function payoutSummary(contact: {
  method: PayoutMethod;
  provider?: string;
  accountNumber: string;
}): string {
  const parts = [PAYOUT_METHOD_LABEL[contact.method]];
  if (contact.provider) parts.push(contact.provider);
  parts.push(maskAccount(contact.accountNumber));
  return parts.join(' · ');
}

export function isSenderCurrency(code: CurrencyCode): boolean {
  return SEND_CURRENCIES.includes(code);
}

/** The sender-side currency to quote in: their display currency if supported, else USD. */
export function senderCurrencyFor(displayCurrency: CurrencyCode): CurrencyCode {
  return isSenderCurrency(displayCurrency) ? displayCurrency : 'USD';
}

/** Round a local-currency amount to that currency's display precision. */
export function roundToLocal(value: number, code: CurrencyCode): number {
  const decimals = CURRENCY_MAP[code]?.decimals ?? 2;
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

/** "Settles in Test Dollars over Fiber Testnet" / "Simulated in Interactive Sandbox". */
export function settleNote(mode: FiberMode): string {
  return mode === 'live'
    ? 'Settles in Test Dollars over Fiber Testnet'
    : 'Simulated in Interactive Sandbox';
}

export interface CorridorQuote extends CorridorTransfer {
  /** Test Dollars (USD) that would actually settle over Fiber. */
  usdAmount: number;
  /** Reference rate: 1 sendCurrency = rate receiveCurrency. */
  rate: number;
  sendText: string;
  receiveText: string;
  /** e.g. "1 USD = ₦1,600" */
  rateText: string;
  /** Illustrative traditional-remittance comparison (~6% fee, 1–3 days). */
  remittanceFee: number;
  remittanceFeeText: string;
  remittanceReceiveText: string;
  /** False when both sides use the same currency (no corridor to show). */
  crossCurrency: boolean;
}

function formatRate(rate: number, code: CurrencyCode): string {
  const info = CURRENCY_MAP[code];
  const integerLike = Math.abs(rate - Math.round(rate)) < 0.01;
  const decimals = integerLike && rate >= 10 ? 0 : 2;
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(rate);
  const spacer = /[A-Za-z]$/.test(info.symbol) ? ' ' : '';
  return `${info.symbol}${spacer}${formatted}`;
}

export function corridorRateText(sendCurrency: CurrencyCode, receiveCurrency: CurrencyCode): string {
  const send = CURRENCY_MAP[sendCurrency];
  const receive = CURRENCY_MAP[receiveCurrency];
  if (!send || !receive) return '';
  return `1 ${sendCurrency} = ${formatRate(receive.rate / send.rate, receiveCurrency)}`;
}

/** Build the live conversion quote shown on the Send screen. */
export function buildCorridorQuote(
  sendCurrency: CurrencyCode,
  sendAmount: number,
  receiveCurrency: CurrencyCode,
): CorridorQuote | null {
  const sendInfo = CURRENCY_MAP[sendCurrency];
  const receiveInfo = CURRENCY_MAP[receiveCurrency];
  if (!sendInfo || !receiveInfo) return null;
  const send = Number(sendAmount);
  if (!Number.isFinite(send) || send <= 0) return null;
  const usdAmount = round2(send / sendInfo.rate);
  if (usdAmount <= 0) return null;
  const rawReceive = usdAmount * receiveInfo.rate;
  const receiveAmount = roundToLocal(rawReceive, receiveCurrency);
  const rate = receiveInfo.rate / sendInfo.rate;
  const remittanceFee = roundToLocal(send * 0.06, sendCurrency);
  return {
    sendCurrency,
    receiveCurrency,
    sendAmount: send,
    receiveAmount,
    usdAmount,
    rate,
    sendText: formatLocal(send, sendCurrency),
    receiveText: formatLocal(receiveAmount, receiveCurrency),
    rateText: `1 ${sendCurrency} = ${formatRate(rate, receiveCurrency)}`,
    remittanceFee,
    remittanceFeeText: formatLocal(remittanceFee, sendCurrency),
    remittanceReceiveText: formatLocal(roundToLocal(rawReceive * 0.94, receiveCurrency), receiveCurrency),
    crossCurrency: sendCurrency !== receiveCurrency,
  };
}

/** Strip a quote down to the corridor metadata stored on the transaction. */
export function corridorFromQuote(quote: CorridorQuote | null | undefined): CorridorTransfer | undefined {
  if (!quote || !quote.crossCurrency) return undefined;
  return {
    sendCurrency: quote.sendCurrency,
    receiveCurrency: quote.receiveCurrency,
    sendAmount: quote.sendAmount,
    receiveAmount: quote.receiveAmount,
  };
}

/**
 * Corridor metadata for a payment request quoted in USD (e.g. a Kivo Code that
 * asks for ₦16,000 ≈ $10.00). `receiveAmountOverride` keeps the requester's
 * exact local amount on the receipt.
 */
export function corridorFromUsd(
  usdAmount: number,
  sendCurrency: CurrencyCode,
  receiveCurrency: CurrencyCode,
  receiveAmountOverride?: number,
): CorridorTransfer | undefined {
  const sendInfo = CURRENCY_MAP[sendCurrency];
  const receiveInfo = CURRENCY_MAP[receiveCurrency];
  if (!sendInfo || !receiveInfo) return undefined;
  if (!Number.isFinite(usdAmount) || usdAmount <= 0) return undefined;
  const receiveAmount =
    typeof receiveAmountOverride === 'number' && Number.isFinite(receiveAmountOverride) && receiveAmountOverride > 0
      ? receiveAmountOverride
      : roundToLocal(usdAmount * receiveInfo.rate, receiveCurrency);
  const sendAmount = roundToLocal(usdAmount * sendInfo.rate, sendCurrency);
  if (!(sendAmount > 0) || !(receiveAmount > 0)) return undefined;
  if (sendCurrency === receiveCurrency && Math.abs(sendAmount - receiveAmount) < 0.01) {
    return undefined;
  }
  return { sendCurrency, receiveCurrency, sendAmount, receiveAmount };
}

const VALID_CODES: CurrencyCode[] = ['USD', 'NGN', 'KES', 'IDR', 'EUR', 'GBP', 'SGD'];

/** Defensive normalization for corridor metadata passed into ledger calls. */
export function sanitizeCorridor(raw: unknown): CorridorTransfer | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const r = raw as Partial<CorridorTransfer>;
  const sendCurrency = r.sendCurrency as CurrencyCode;
  const receiveCurrency = r.receiveCurrency as CurrencyCode;
  if (!VALID_CODES.includes(sendCurrency) || !VALID_CODES.includes(receiveCurrency)) return undefined;
  const sendAmount = round2(Number(r.sendAmount));
  const receiveAmount = Number(r.receiveAmount);
  if (!Number.isFinite(sendAmount) || sendAmount <= 0) return undefined;
  if (!Number.isFinite(receiveAmount) || receiveAmount <= 0) return undefined;
  if (sendCurrency === receiveCurrency && Math.abs(sendAmount - receiveAmount) < 0.01) return undefined;
  // Keep local amounts bounded and sane (display values only).
  if (sendAmount > 1_000_000 || receiveAmount > 10_000_000_000) return undefined;
  return { sendCurrency, receiveCurrency, sendAmount, receiveAmount };
}
