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
export const SHOP_MAX_TERMINALS = 8;
export const SHOP_PAIRING_TTL_MS = 10 * 60 * 1000;
const PAIRING_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export interface ShopProduct {
  id: string;
  name: string;
  priceUsd: number;
}

/** A paired phone / helper with its own key and tighter limits (handover of till authority). */
export interface ShopTerminal {
  id: string;
  /** Family Allowance key id bound to this terminal. */
  keyId: string;
  name: string;
  perSaleLimitUsd: number;
  dailyLimitUsd: number;
  pairedAt: string;
}

/** A one-time pairing code shown on the owner's screen (QR + 6 characters, 10 min TTL). */
export interface PendingPairing {
  code: string;
  keyId: string;
  name: string;
  perSaleLimitUsd: number;
  dailyLimitUsd: number;
  createdAt: string;
  expiresAt: string;
}

export function generatePairingCode(): string {
  let code = '';
  for (let i = 0; i < 6; i += 1) {
    let idx = 0;
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      const buf = new Uint8Array(1);
      crypto.getRandomValues(buf);
      idx = buf[0] % PAIRING_ALPHABET.length;
    } else {
      idx = Math.floor(Math.random() * PAIRING_ALPHABET.length);
    }
    code += PAIRING_ALPHABET[idx];
  }
  return code;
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
  /** Paired phones / helpers that can take payments with their own tighter limits. */
  terminals: ShopTerminal[];
  /** Outstanding one-time pairing code (shown on the owner's screen, expires in 10 minutes). */
  pendingPairing: PendingPairing | null;
  /** Stall (menu on a link/QR) has been opened. */
  stallOpen: boolean;
  /** Shop's own balance (Test Dollars) — till sales credit this; owner withdraws to main Kivo balance. */
  balanceUsd: number;
  /** Fiber-style test wallet address for this shop (shown with QR + copy). */
  address: string;
}

export interface ShopSalesTodaySummary {
  totalUsd: number;
  count: number;
  averageUsd: number;
}

/** Settled shop sales taken today by a specific terminal (allowance key). */
export function shopTerminalSalesToday(
  txs: WalletTransaction[],
  sellerKeyId: string,
  now: Date = new Date(),
): number {
  let total = 0;
  for (const tx of txs) {
    if (tx.type !== 'shop_sale' || tx.status !== 'settled' || tx.sellerKeyId !== sellerKeyId) continue;
    const d = new Date(tx.timestamp);
    if (
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate()
    ) {
      total += Math.abs(tx.amountUsd);
    }
  }
  return Math.round(total * 100) / 100;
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
