/**
 * Kivo Shop — a family-run test shop for the Kivo wallet.
 *
 * Families often help run a business for someone who is abroad or busy. A
 * Kivo Shop lets a paired helper take payments on the shop owner's device
 * under owner-set limits, with all money landing in the owner's Kivo wallet.
 *
 * Honest status: this is a TEST SHOP in both demo and live wallets. Till sales
 * are simulated Test Dollar ledger credits (not real customer payments and
 * never Fiber payments). Real merchant acquiring / multi-device order sync is
 * coming soon.
 */

import type { WalletTransaction } from './fiber/types';

export const SHOP_DEFAULT_PER_SALE_USD = 25;
export const SHOP_DEFAULT_DAILY_USD = 100;
export const SHOP_MAX_PRODUCTS = 24;

export interface ShopProduct {
  id: string;
  name: string;
  priceUsd: number;
}

export interface ShopState {
  id: string;
  name: string;
  tagline: string;
  openedAt: string;
  paused: boolean;
  perSaleLimitUsd: number;
  dailyLimitUsd: number;
  products: ShopProduct[];
  /** Allowance key id of the family member allowed to use the till (own-key helper). */
  helperKeyId: string | null;
  /** Shop's own balance (Test Dollars) — till sales credit this; owner withdraws to main Kivo balance. */
  balanceUsd: number;
  /** Fiber-style test wallet address for this shop (shown with QR + copy). */
  address: string;
}

export interface StallPayload {
  v: 1;
  /** shop name */
  n: string;
  /** tagline */
  t: string;
  /** products */
  p: Array<{ n: string; priceUsd: number }>;
}

function b64urlEncode(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  bytes.forEach((b) => {
    bin += String.fromCharCode(b);
  });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function b64urlDecode(token: string): string {
  const padded = token.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((token.length + 3) % 4);
  const bin = atob(padded);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export function buildStallPayload(shop: ShopState): StallPayload {
  return {
    v: 1,
    n: shop.name,
    t: shop.tagline,
    p: shop.products.slice(0, SHOP_MAX_PRODUCTS).map((product) => ({
      n: product.name,
      priceUsd: product.priceUsd,
    })),
  };
}

export function encodeStall(payload: StallPayload): string {
  return b64urlEncode(JSON.stringify(payload));
}

export function buildStallLink(shop: ShopState, origin?: string): string {
  const base = (
    origin ??
    (typeof window !== 'undefined' ? window.location.origin : 'https://kivo-ashen.vercel.app')
  ).replace(/\/+$/, '');
  return `${base}/stall?s=${encodeStall(buildStallPayload(shop))}`;
}

export function decodeStallToken(token: string): StallPayload | null {
  try {
    const obj = JSON.parse(b64urlDecode(token.trim())) as Partial<StallPayload> | null;
    if (!obj || obj.v !== 1 || typeof obj.n !== 'string' || !Array.isArray(obj.p)) return null;
    const name = obj.n.trim().slice(0, 40);
    if (!name) return null;
    const products: Array<{ n: string; priceUsd: number }> = [];
    for (const item of obj.p) {
      if (!item || typeof item !== 'object') continue;
      const p = item as { n?: unknown; priceUsd?: unknown };
      if (typeof p.n !== 'string') continue;
      const price = Number(p.priceUsd);
      if (!Number.isFinite(price) || price <= 0) continue;
      const cleanName = p.n.trim().slice(0, 40);
      if (!cleanName) continue;
      products.push({ n: cleanName, priceUsd: Math.round(Math.min(10000, price) * 100) / 100 });
      if (products.length >= SHOP_MAX_PRODUCTS) break;
    }
    return {
      v: 1,
      n: name,
      t: typeof obj.t === 'string' ? obj.t.trim().slice(0, 80) : '',
      p: products,
    };
  } catch {
    return null;
  }
}

export interface ShopSalesTodaySummary {
  totalUsd: number;
  count: number;
  averageUsd: number;
}

export function shopSalesToday(txs: WalletTransaction[], now: Date = new Date()): ShopSalesTodaySummary {
  let total = 0;
  let count = 0;
  for (const tx of txs) {
    if (tx.type !== 'shop_sale' || tx.status !== 'settled') continue;
    const d = new Date(tx.timestamp);
    if (
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate()
    ) {
      total += Math.abs(tx.amountUsd);
      count += 1;
    }
  }
  const totalUsd = Math.round(total * 100) / 100;
  return {
    totalUsd,
    count,
    averageUsd: count > 0 ? Math.round((totalUsd / count) * 100) / 100 : 0,
  };
}
