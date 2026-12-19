import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { NextRequest } from 'next/server';

vi.mock('@/lib/fiber/sandbox', async (importOriginal) => {
  const actual = (await importOriginal()) as typeof import('@/lib/fiber/sandbox');
  return {
    ...actual,
    settleSandboxPayment: vi.fn(async () => ({
      invoice: 'fibt1sandbox1testinvoice',
      paymentHash: '0x' + 'ab'.repeat(32),
      simulatedDelayMs: 1,
    })),
  };
});

vi.mock('@/lib/fiber/rpc', async (importOriginal) => {
  const actual = (await importOriginal()) as typeof import('@/lib/fiber/rpc');
  return {
    ...actual,
    nodeInfo: vi.fn(),
    newInvoice: vi.fn(),
    sendPayment: vi.fn(),
    getPayment: vi.fn(),
    getInvoiceStatus: vi.fn(),
  };
});

import { POST as payPOST } from '@/app/api/fiber/pay/route';
import { getPayment, newInvoice, nodeInfo, sendPayment } from '@/lib/fiber/rpc';
import { settleSandboxPayment } from '@/lib/fiber/sandbox';
import { resetRateLimits } from '@/lib/rate-limit';
import {
  agentKey,
  DEFAULT_RULES,
  jsonRequest,
  samKey,
  sessionCookie,
  sessionFixture,
  sessionFromSetCookie,
  TEST_LIVE_TOKEN,
  TEST_SECRET,
} from '@/tests/helpers';

const URL = 'http://localhost:3000/api/fiber/pay';
const LIVE_HASH = '0x' + 'cd'.repeat(32);

let fetchSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  vi.stubEnv('KIVO_SESSION_SECRET', TEST_SECRET);
  vi.stubEnv('KIVO_LIVE_API_TOKEN', TEST_LIVE_TOKEN);
  vi.stubEnv('NODE_ENV', 'test');
  vi.stubEnv('FIBER_OWNER_RPC_URL', 'http://127.0.0.1:8227');
  vi.stubEnv('FIBER_RECIPIENT_RPC_URL', 'http://127.0.0.1:8237');
  resetRateLimits();
  vi.mocked(nodeInfo).mockReset();
  vi.mocked(newInvoice).mockReset();
  vi.mocked(sendPayment).mockReset();
  vi.mocked(getPayment).mockReset();
  vi.mocked(settleSandboxPayment).mockClear();
  // Default: no local fnn node answers, so the route runs Interactive Sandbox.
  vi.mocked(nodeInfo).mockRejectedValue(new Error('node_info could not reach http://127.0.0.1:8227'));
  fetchSpy = vi.spyOn(globalThis, 'fetch');
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

function sandboxSession(overrides = {}) {
  return sessionFixture({ liveAuthorized: false, ...overrides });
}

describe('POST /api/fiber/pay: server-side policy session', () => {
  it('allows the in-cap $1.50 spend, settles in sandbox, returns recipientMode and updates the sealed session', async () => {
    const res = await payPOST(
      jsonRequest(URL, { amountUsd: 1.5, payee: 'Campus Cafe', keyId: 'key_sam', memo: 'Lunch' }, { cookie: sessionCookie(sandboxSession()) }),
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toMatchObject({
      status: 'settled',
      mode: 'sandbox',
      paymentHash: '0x' + 'ab'.repeat(32),
      routingFeeUsd: 0,
      recipientMode: 'single_configured_demo_node',
    });
    expect(typeof body.latencyMs).toBe('number');
    expect(body.latencyMs).toBeGreaterThanOrEqual(0);

    const updated = sessionFromSetCookie(res);
    expect(updated).not.toBeNull();
    expect(updated?.keys[0].spentInPeriodUsd).toBe(3);
    expect(updated?.balanceUsd).toBe(43.5);
    expect(updated?.liveAuthorized).toBe(false);

    expect(settleSandboxPayment).toHaveBeenCalledTimes(1);
    expect(settleSandboxPayment).toHaveBeenCalledWith({ amountUsd: 1.5, payee: 'Campus Cafe', keyId: 'key_sam' });
    expect(newInvoice).not.toHaveBeenCalled();
    expect(sendPayment).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('refuses the $12 spend on a $10 per-tap key with 403 KEY_TAP_LIMIT, makes no RPC call and moves nothing', async () => {
    const cookie = sessionCookie(sandboxSession());
    const res = await payPOST(jsonRequest(URL, { amountUsd: 12, payee: 'Sneaker Store', keyId: 'key_sam' }, { cookie }));
    expect(res.status).toBe(403);
    const body = await res.json();
    expect(body.status).toBe('refused');
    expect(body.ruleTriggered).toBe('KEY_TAP_LIMIT');
    expect(body.reason).toBe("Blocked: Exceeds Sam (Uni Brother)'s $10.00 max per tap.");
    expect(res.headers.get('set-cookie')).toBeNull();
    expect(settleSandboxPayment).not.toHaveBeenCalled();
    expect(nodeInfo).not.toHaveBeenCalled();
    expect(newInvoice).not.toHaveBeenCalled();
    expect(sendPayment).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('rejects a tampered policy snapshot with 400 and cannot turn a refusal into a settlement', async () => {
    const cookie = sessionCookie(sandboxSession());
    // Step 1: the honest over-cap attempt is refused.
    const refusedRes = await payPOST(jsonRequest(URL, { amountUsd: 12, payee: 'Sneaker Store', keyId: 'key_sam' }, { cookie }));
    expect(refusedRes.status).toBe(403);
    // Step 2: the old bypass attempt (tampered key/rules/balance in the body) is rejected with 400.
    const tamperedRes = await payPOST(
      jsonRequest(
        URL,
        {
          amountUsd: 12,
          payee: 'Sneaker Store',
          keyId: 'key_sam',
          key: samKey({ maxPerTapUsd: 1000, spentInPeriodUsd: 0, periodLimitUsd: 1000 }),
          rules: { ...DEFAULT_RULES, globalMaxPerTapUsd: 1000, restrictToAllowlist: false },
          ownerBalanceUsd: 100000,
        },
        { cookie },
      ),
    );
    expect(tamperedRes.status).toBe(400);
    expect(await tamperedRes.json()).toMatchObject({ code: 'POLICY_STATE_NOT_ACCEPTED', field: 'key' });
    expect(tamperedRes.headers.get('set-cookie')).toBeNull();
    // Step 3: the same valid over-cap request is still refused.
    const again = await payPOST(jsonRequest(URL, { amountUsd: 12, payee: 'Sneaker Store', keyId: 'key_sam' }, { cookie }));
    expect(again.status).toBe(403);
    expect(settleSandboxPayment).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it.each([
    'key',
    'keys',
    'rules',
    'ownerBalanceUsd',
    'balanceUsd',
    'spentInPeriodUsd',
    'frozen',
    'maxPerTapUsd',
    'periodLimitUsd',
    'period',
    'kind',
    'allowedPayees',
    'expiresAt',
    'globalMaxPerTapUsd',
    'panicFreezeAll',
    'restrictToAllowlist',
    'liveAuthorized',
    'walletId',
    'ownerName',
  ])('rejects a payment body carrying policy field %j with 400', async (field) => {
    const res = await payPOST(
      jsonRequest(URL, { amountUsd: 1.5, payee: 'Campus Cafe', keyId: 'key_sam', [field]: 'x' }, { cookie: sessionCookie(sandboxSession()) }),
    );
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ code: 'POLICY_STATE_NOT_ACCEPTED', field });
    expect(settleSandboxPayment).not.toHaveBeenCalled();
  });

  it('rejects an oversized no-key body with a policy field (the old 49999 bypass) with 400', async () => {
    const res = await payPOST(
      jsonRequest(URL, { amountUsd: 49999, payee: 'anyone', ownerBalanceUsd: 50000 }, { cookie: sessionCookie(sandboxSession()) }),
    );
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ code: 'POLICY_STATE_NOT_ACCEPTED', field: 'ownerBalanceUsd' });
    expect(settleSandboxPayment).not.toHaveBeenCalled();
  });

  it('rejects an invalid expiresAt in the payment body with 400 and never settles', async () => {
    const res = await payPOST(
      jsonRequest(URL, { amountUsd: 1.5, payee: 'Campus Cafe', keyId: 'key_sam', expiresAt: 'not-a-date' }, { cookie: sessionCookie(sandboxSession()) }),
    );
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ code: 'POLICY_STATE_NOT_ACCEPTED', field: 'expiresAt' });
    expect(settleSandboxPayment).not.toHaveBeenCalled();
  });

  it('refuses a session key whose stored expiresAt is unparseable (INVALID_KEY_EXPIRY), never settles', async () => {
    const broken = sandboxSession({ keys: [samKey({ expiresAt: 'not-a-date' })] });
    const res = await payPOST(
      jsonRequest(URL, { amountUsd: 1.5, payee: 'Campus Cafe', keyId: 'key_sam' }, { cookie: sessionCookie(broken) }),
    );
    expect(res.status).toBe(403);
    expect(await res.json()).toMatchObject({ status: 'refused', ruleTriggered: 'INVALID_KEY_EXPIRY' });
    expect(settleSandboxPayment).not.toHaveBeenCalled();
  });

  it('treats a client-supplied kind: "agent" as a 400 and keeps the allowlist for allowance keys', async () => {
    const cookie = sessionCookie(sandboxSession());
    const withKind = await payPOST(
      jsonRequest(URL, { amountUsd: 1, payee: 'Quick Mart', keyId: 'key_sam', kind: 'agent' }, { cookie }),
    );
    expect(withKind.status).toBe(400);
    const offList = await payPOST(jsonRequest(URL, { amountUsd: 1, payee: 'Quick Mart', keyId: 'key_sam' }, { cookie }));
    expect(offList.status).toBe(403);
    expect(await offList.json()).toMatchObject({ status: 'refused', ruleTriggered: 'PAYEE_NOT_ALLOWED' });
    expect(settleSandboxPayment).not.toHaveBeenCalled();
  });

  it('lets a server-side agent key pay a non-allowlisted provider within its caps', async () => {
    const session = sandboxSession({ keys: [samKey(), agentKey()] });
    const ok = await payPOST(
      jsonRequest(URL, { amountUsd: 1, payee: 'Research API', keyId: 'key_agent' }, { cookie: sessionCookie(session) }),
    );
    expect(ok.status).toBe(200);
    const updated = sessionFromSetCookie(ok);
    expect(updated?.keys.find((k) => k.id === 'key_agent')?.spentInPeriodUsd).toBe(1);
    const over = await payPOST(
      jsonRequest(URL, { amountUsd: 5, payee: 'Research API', keyId: 'key_agent' }, { cookie: sessionCookie(updated ?? session) }),
    );
    expect(over.status).toBe(403);
    expect(await over.json()).toMatchObject({ ruleTriggered: 'KEY_TAP_LIMIT' });
  });

  it('returns 404 for a keyId that is not in the wallet session', async () => {
    const res = await payPOST(
      jsonRequest(URL, { amountUsd: 1, payee: 'Campus Cafe', keyId: 'key_missing' }, { cookie: sessionCookie(sandboxSession()) }),
    );
    expect(res.status).toBe(404);
    expect(await res.json()).toMatchObject({ code: 'KEY_NOT_FOUND' });
  });

  it('handles an owner send (no keyId): decrements balance, settled sandbox with recipientMode', async () => {
    const res = await payPOST(
      jsonRequest(URL, { amountUsd: 2, payee: 'Ada' }, { cookie: sessionCookie(sandboxSession()) }),
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ status: 'settled', mode: 'sandbox' });
    const updated = sessionFromSetCookie(res);
    expect(updated?.balanceUsd).toBe(43);
    expect(updated?.keys[0].spentInPeriodUsd).toBe(1.5);
  });

  it('refuses an owner send above the session balance with 403 INSUFFICIENT_CHANNEL_BALANCE', async () => {
    const session = sandboxSession({ balanceUsd: 1 });
    const res = await payPOST(jsonRequest(URL, { amountUsd: 2, payee: 'Ada' }, { cookie: sessionCookie(session) }));
    expect(res.status).toBe(403);
    expect(await res.json()).toMatchObject({ ruleTriggered: 'INSUFFICIENT_CHANNEL_BALANCE' });
    expect(settleSandboxPayment).not.toHaveBeenCalled();
  });

  it('returns 400 for invalid amounts and missing payee before touching any RPC', async () => {
    const cookie = sessionCookie(sandboxSession());
    for (const body of [
      { amountUsd: 0, payee: 'Campus Cafe' },
      { amountUsd: -5, payee: 'Campus Cafe' },
      { amountUsd: 100001, payee: 'Campus Cafe' },
      { amountUsd: '5', payee: 'Campus Cafe' },
      { amountUsd: 5, payee: '   ' },
      { amountUsd: 5 },
    ]) {
      const res = await payPOST(jsonRequest(URL, body, { cookie }));
      expect(res.status).toBe(400);
    }
    expect(settleSandboxPayment).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

describe('POST /api/fiber/pay: authentication and session failures', () => {
  it('returns 401 SESSION_REQUIRED with no cookie and dispatches nothing', async () => {
    const res = await payPOST(jsonRequest(URL, { amountUsd: 1, payee: 'Campus Cafe', keyId: 'key_sam' }));
    expect(res.status).toBe(401);
    expect(await res.json()).toMatchObject({ code: 'SESSION_REQUIRED' });
    expect(settleSandboxPayment).not.toHaveBeenCalled();
    expect(nodeInfo).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('returns 401 for a tampered or expired session cookie', async () => {
    const good = sessionCookie(sandboxSession());
    const tampered = good.replace(/kivo_session=([^;]{10})/, (_m, p1: string) => `kivo_session=${p1.slice(0, 5)}${p1[5] === 'A' ? 'B' : 'A'}${p1.slice(6)}`);
    const tamperedRes = await payPOST(jsonRequest(URL, { amountUsd: 1, payee: 'Campus Cafe' }, { cookie: tampered }));
    expect(tamperedRes.status).toBe(401);
    const now = Math.floor(Date.now() / 1000);
    const expired = sessionFixture({ iat: now - 1000, exp: now - 5 });
    const expiredRes = await payPOST(jsonRequest(URL, { amountUsd: 1, payee: 'Campus Cafe' }, { cookie: sessionCookie(expired) }));
    expect(expiredRes.status).toBe(401);
    expect(settleSandboxPayment).not.toHaveBeenCalled();
  });

  it('fails closed with 503 when KIVO_SESSION_SECRET is missing in production', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('KIVO_SESSION_SECRET', '');
    const res = await payPOST(
      jsonRequest(URL, { amountUsd: 1, payee: 'Campus Cafe' }, { cookie: sessionCookie(sandboxSession()) }),
    );
    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ code: 'SESSION_SECRET_MISSING' });
    expect(settleSandboxPayment).not.toHaveBeenCalled();
  });
});

describe('POST /api/fiber/pay: live Fiber dispatch authorization and failures', () => {
  function liveSession(overrides = {}) {
    return sessionFixture({ liveAuthorized: true, ...overrides });
  }

  beforeEach(() => {
    vi.mocked(nodeInfo).mockResolvedValue({ version: '0.10.1', pubkey: '02owner' });
    vi.mocked(newInvoice).mockResolvedValue({
      invoice_address: 'fibt1liveinvoice0001',
      paymentHash: '0x' + '11'.repeat(32),
    });
    vi.mocked(sendPayment).mockResolvedValue({ payment_hash: LIVE_HASH, status: 'Success', fee: '0x0' });
    vi.mocked(getPayment).mockResolvedValue({ payment_hash: LIVE_HASH, status: 'Success', fee: '0x0' });
  });

  it('blocks live dispatch without owner authorization (403 LIVE_AUTH_REQUIRED) and calls no dispatch RPC', async () => {
    const session = sandboxSession(); // live reachable, but liveAuthorized false
    const res = await payPOST(
      jsonRequest(URL, { amountUsd: 1.5, payee: 'Campus Cafe', keyId: 'key_sam' }, { cookie: sessionCookie(session) }),
    );
    expect(res.status).toBe(403);
    expect(await res.json()).toMatchObject({ code: 'LIVE_AUTH_REQUIRED' });
    expect(nodeInfo).toHaveBeenCalledTimes(1);
    expect(newInvoice).not.toHaveBeenCalled();
    expect(sendPayment).not.toHaveBeenCalled();
    expect(getPayment).not.toHaveBeenCalled();
    expect(settleSandboxPayment).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(res.headers.get('set-cookie')).toBeNull();
  });

  it('still refuses an over-cap live-mode spend before any node probe', async () => {
    const res = await payPOST(
      jsonRequest(URL, { amountUsd: 12, payee: 'Sneaker Store', keyId: 'key_sam' }, { cookie: sessionCookie(liveSession()) }),
    );
    expect(res.status).toBe(403);
    expect(await res.json()).toMatchObject({ ruleTriggered: 'KEY_TAP_LIMIT' });
    expect(nodeInfo).not.toHaveBeenCalled();
    expect(newInvoice).not.toHaveBeenCalled();
    expect(sendPayment).not.toHaveBeenCalled();
  });

  it('settles a live payment with an authorized session, returns the mode and updates the sealed session', async () => {
    const res = await payPOST(
      jsonRequest(URL, { amountUsd: 1.5, payee: 'Campus Cafe', keyId: 'key_sam' }, { cookie: sessionCookie(liveSession()) }),
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toMatchObject({
      status: 'settled',
      mode: 'live',
      paymentHash: LIVE_HASH,
      routingFeeUsd: 0,
      recipientMode: 'single_configured_demo_node',
    });
    expect(newInvoice).toHaveBeenCalledTimes(1);
    expect(sendPayment).toHaveBeenCalledWith('http://127.0.0.1:8227', 'fibt1liveinvoice0001', 4000);
    const updated = sessionFromSetCookie(res);
    expect(updated?.keys[0].spentInPeriodUsd).toBe(3);
    expect(updated?.balanceUsd).toBe(43.5);
    expect(updated?.liveAuthorized).toBe(true);
    expect(settleSandboxPayment).not.toHaveBeenCalled();
  });

  it('returns 502 on a live RPC failure and never silently falls back to sandbox', async () => {
    vi.mocked(newInvoice).mockRejectedValue(new Error('recipient node refused the invoice'));
    const res = await payPOST(
      jsonRequest(URL, { amountUsd: 1.5, payee: 'Campus Cafe', keyId: 'key_sam' }, { cookie: sessionCookie(liveSession()) }),
    );
    expect(res.status).toBe(502);
    expect(await res.json()).toMatchObject({ status: 'failed' });
    expect(settleSandboxPayment).not.toHaveBeenCalled();
    expect(res.headers.get('set-cookie')).toBeNull();
    expect(sendPayment).not.toHaveBeenCalled();
  });

  it('returns 502 when send_payment resolves with status Failed and never falls back', async () => {
    vi.mocked(sendPayment).mockResolvedValue({
      payment_hash: LIVE_HASH,
      status: 'Failed',
      failed_error: 'no route to destination',
      fee: '0x0',
    });
    const res = await payPOST(
      jsonRequest(URL, { amountUsd: 1.5, payee: 'Campus Cafe', keyId: 'key_sam' }, { cookie: sessionCookie(liveSession()) }),
    );
    expect(res.status).toBe(502);
    const body = await res.json();
    expect(body).toMatchObject({ status: 'failed', error: 'no route to destination', paymentHash: LIVE_HASH });
    expect(getPayment).not.toHaveBeenCalled();
    expect(settleSandboxPayment).not.toHaveBeenCalled();
    expect(res.headers.get('set-cookie')).toBeNull();
  });
});

describe('POST /api/fiber/pay: rate limit', () => {
  it('returns 429 RATE_LIMITED with Retry-After after too many attempts from one session', async () => {
    const cookie = sessionCookie(sandboxSession());
    let lastStatus = 0;
    let lastHeaders: Headers | null = null;
    for (let i = 0; i < 45; i += 1) {
      const res = await payPOST(jsonRequest(URL, { amountUsd: 12, payee: 'Sneaker Store', keyId: 'key_sam' }, { cookie }));
      lastStatus = res.status;
      lastHeaders = res.headers;
      if (lastStatus === 429) break;
    }
    expect(lastStatus).toBe(429);
    expect(lastHeaders?.get('retry-after')).toBeTruthy();
    const afterLimit = await payPOST(jsonRequest(URL, { amountUsd: 12, payee: 'Sneaker Store', keyId: 'key_sam' }, { cookie }));
    expect(await afterLimit.json()).toMatchObject({ code: 'RATE_LIMITED' });
  });
});

// Keep the helper import referenced for type-only use in editors that strip unused imports.
export type _Req = NextRequest;
