import { NextRequest } from 'next/server';
import { sealSession, unsealSession, SESSION_TTL_SECONDS, type PolicySession } from '@/lib/session';
import type { SpendingKey, WalletRules } from '@/lib/fiber/types';

export const TEST_SECRET = 'test-session-secret-0123456789abcdef0123456789abcdef';
export const TEST_LIVE_TOKEN = 'test-live-owner-token';

export const DEFAULT_RULES: WalletRules = {
  globalMaxPerTapUsd: 50,
  defaultWeeklyAllowanceUsd: 30,
  requirePasskeyAboveUsd: 25,
  panicFreezeAll: false,
  restrictToAllowlist: true,
  allowedPayees: ['Campus Cafe', "Mia's Bakery", 'Transit', 'Bookshop'],
};

export function samKey(overrides: Partial<SpendingKey> = {}): SpendingKey {
  return {
    id: 'key_sam',
    kind: 'allowance',
    label: 'Sam (Uni Brother)',
    period: 'weekly',
    periodLimitUsd: 30,
    spentInPeriodUsd: 1.5,
    maxPerTapUsd: 10,
    expiresAt: '2027-12-31T23:59:59.000Z',
    frozen: false,
    keyFingerprint: 'kivo_key_test0001',
    createdAt: '2026-12-15T00:00:00.000Z',
    ...overrides,
  };
}

export function agentKey(overrides: Partial<SpendingKey> = {}): SpendingKey {
  return samKey({
    id: 'key_agent',
    kind: 'agent',
    label: 'Claude Research Agent',
    period: 'daily',
    periodLimitUsd: 10,
    spentInPeriodUsd: 0,
    maxPerTapUsd: 2,
    ...overrides,
  });
}

export function sessionFixture(overrides: Partial<PolicySession> = {}): PolicySession {
  const now = Math.floor(Date.now() / 1000);
  return {
    v: 1,
    walletId: 'wallet_test_0001',
    ownerName: 'Test Owner',
    balanceUsd: 45,
    rules: { ...DEFAULT_RULES, allowedPayees: [...DEFAULT_RULES.allowedPayees] },
    keys: [samKey()],
    liveAuthorized: false,
    iat: now,
    exp: now + SESSION_TTL_SECONDS,
    ...overrides,
  };
}

export function sessionCookie(session: PolicySession, secret = TEST_SECRET): string {
  return `kivo_session=${encodeURIComponent(sealSession(session, secret))}`;
}

export function snapshotFor(session: PolicySession): Record<string, unknown> {
  return {
    walletId: session.walletId,
    ownerName: session.ownerName,
    balanceUsd: session.balanceUsd,
    rules: session.rules,
    keys: session.keys,
  };
}

export function jsonRequest(
  url: string,
  body: unknown,
  options: { method?: string; cookie?: string; headers?: Record<string, string> } = {},
): NextRequest {
  const headers: Record<string, string> = { 'content-type': 'application/json', ...(options.headers ?? {}) };
  if (options.cookie) headers.cookie = options.cookie;
  return new NextRequest(url, {
    method: options.method ?? 'POST',
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

export function getRequest(
  url: string,
  options: { cookie?: string; headers?: Record<string, string> } = {},
): NextRequest {
  const headers: Record<string, string> = { ...(options.headers ?? {}) };
  if (options.cookie) headers.cookie = options.cookie;
  return new NextRequest(url, { method: 'GET', headers });
}

/** Decode the kivo_session cookie from a route response's Set-Cookie header. */
export function sessionFromSetCookie(res: Response, secret = TEST_SECRET): PolicySession | null {
  const raw = res.headers.get('set-cookie');
  if (!raw) return null;
  const match = /kivo_session=([^;]+)/.exec(raw);
  if (!match) return null;
  return unsealSession(decodeURIComponent(match[1]), secret);
}
