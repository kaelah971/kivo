import type { SpendingKey, WalletRules } from '@/lib/fiber/types';

export interface PolicySessionSnapshot {
  walletId?: string;
  ownerName?: string;
  balanceUsd: number;
  rules: WalletRules;
  keys: SpendingKey[];
}

/**
 * Sync the owner-side wallet snapshot to POST /api/wallet/session so the
 * server can seal policy state into the opaque HttpOnly kivo_session cookie.
 * /api/fiber/pay then accepts intent only and reads limits, expiry, freeze,
 * allowlist, spent totals, balance and key kind from that session.
 *
 * Live Fiber Testnet dispatch needs a live-authorized session. Locally only,
 * NEXT_PUBLIC_KIVO_LIVE_DEMO_TOKEN may carry the same value as the server's
 * KIVO_LIVE_API_TOKEN so the browser demo can authorize its own session. Never
 * set that public variable on a hosted deployment.
 */
export async function syncPolicySession(snapshot: PolicySessionSnapshot): Promise<boolean> {
  try {
    const liveToken = process.env.NEXT_PUBLIC_KIVO_LIVE_DEMO_TOKEN;
    const res = await fetch('/api/wallet/session', {
      method: 'POST',
      credentials: 'same-origin',
      cache: 'no-store',
      headers: {
        'Content-Type': 'application/json',
        ...(liveToken ? { 'x-kivo-live-token': liveToken } : {}),
      },
      body: JSON.stringify(snapshot),
    });
    return res.ok;
  } catch {
    return false;
  }
}
