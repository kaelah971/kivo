/**
 * Kivo Dollar Card (test) + subscription catalog.
 *
 * There is no card issuer / card network partner yet, so this is an explicit
 * TEST CARD in both the demo wallet and the live app. Top-ups and card charges
 * are simulated Test Dollar ledger movements — never real card charges and
 * never Fiber payments. Real virtual card issuing is coming soon.
 */

export const CARD_DAILY_LIMIT_USD = 150;

export interface SubscriptionPlan {
  serviceId: string;
  provider: string;
  name: string;
  amountUsd: number;
  cadence: 'monthly';
  category: string;
}

export type SubscriptionPayInput = Pick<
  SubscriptionPlan,
  'serviceId' | 'provider' | 'name' | 'amountUsd' | 'cadence'
>;

export interface DollarCard {
  id: string;
  last4: string;
  expiry: string;
  cvv: string;
  holderName: string;
  balanceUsd: number;
  dailyLimitUsd: number;
  frozen: boolean;
  idVerified: boolean;
  createdAt: string;
}

export interface CardSubscription {
  id: string;
  serviceId: string;
  provider: string;
  name: string;
  amountUsd: number;
  cadence: 'monthly';
  nextDueAt: string;
  lastPaidAt?: string;
  createdAt: string;
}

/**
 * Sample subscription plans. Prices are illustrative monthly Test Dollar
 * amounts for the test card — they are not live merchant tariffs.
 */
export const SUBSCRIPTION_CATALOG: SubscriptionPlan[] = [
  { serviceId: 'dstv-compact', provider: 'DSTV', name: 'DSTV Compact', amountUsd: 24.99, cadence: 'monthly', category: 'TV' },
  { serviceId: 'dstv-premium', provider: 'DSTV', name: 'DSTV Premium', amountUsd: 44.99, cadence: 'monthly', category: 'TV' },
  { serviceId: 'gotv-max', provider: 'GOtv', name: 'GOtv Max', amountUsd: 12.99, cadence: 'monthly', category: 'TV' },
  { serviceId: 'netflix-standard', provider: 'Netflix', name: 'Netflix Standard', amountUsd: 15.49, cadence: 'monthly', category: 'Streaming' },
  { serviceId: 'showmax-entertainment', provider: 'Showmax', name: 'Showmax Entertainment', amountUsd: 8.99, cadence: 'monthly', category: 'Streaming' },
  { serviceId: 'youtube-premium', provider: 'YouTube', name: 'YouTube Premium', amountUsd: 13.99, cadence: 'monthly', category: 'Streaming' },
  { serviceId: 'spotify-family', provider: 'Spotify', name: 'Spotify Family', amountUsd: 16.99, cadence: 'monthly', category: 'Music' },
  { serviceId: 'apple-music-family', provider: 'Apple Music', name: 'Apple Music Family', amountUsd: 10.99, cadence: 'monthly', category: 'Music' },
];

export const CARD_PROVIDERS = Array.from(new Set(SUBSCRIPTION_CATALOG.map((p) => p.provider)));

export function providerMark(provider: string): string {
  switch (provider) {
    case 'DSTV':
      return 'D';
    case 'GOtv':
      return 'GO';
    case 'Netflix':
      return 'N';
    case 'Showmax':
      return 'S';
    case 'Spotify':
      return 'SP';
    case 'YouTube':
      return 'YT';
    case 'Apple Music':
      return 'AM';
    default:
      return provider.slice(0, 2).toUpperCase();
  }
}

export function addOneMonth(from: Date): Date {
  const d = new Date(from.getTime());
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + 1);
  const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, lastDay));
  return d;
}
