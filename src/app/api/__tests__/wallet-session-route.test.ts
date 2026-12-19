import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { GET, POST } from '@/app/api/wallet/session/route';
import { resetRateLimits } from '@/lib/rate-limit';
import { sealSession, SESSION_COOKIE } from '@/lib/session';
import {
  agentKey,
  DEFAULT_RULES,
  getRequest,
  jsonRequest,
  samKey,
  sessionCookie,
  sessionFixture,
  sessionFromSetCookie,
  snapshotFor,
  TEST_LIVE_TOKEN,
  TEST_SECRET,
} from '@/tests/helpers';

const URL = 'http://localhost:3000/api/wallet/session';

beforeEach(() => {
  vi.stubEnv('KIVO_SESSION_SECRET', TEST_SECRET);
  vi.stubEnv('KIVO_LIVE_API_TOKEN', TEST_LIVE_TOKEN);
  vi.stubEnv('NODE_ENV', 'test');
  resetRateLimits();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

function snapshot(overrides: Record<string, unknown> = {}) {
  return { ...snapshotFor(sessionFixture()), ...overrides };
}

describe('POST /api/wallet/session: bootstrap and sync', () => {
  it('accepts a valid owner snapshot and seals it into an HttpOnly cookie (sandbox-only by default)', async () => {
    const res = await POST(jsonRequest(URL, snapshot()));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.session).toMatchObject({
      walletId: 'wallet_test_0001',
      ownerName: 'Test Owner',
      balanceUsd: 45,
      liveAuthorized: false,
    });
    expect(Object.keys(body.session).sort()).toEqual(
      ['balanceUsd', 'expiresAt', 'keys', 'liveAuthorized', 'ownerName', 'rules', 'walletId'].sort(),
    );
    const setCookie = res.headers.get('set-cookie') ?? '';
    expect(setCookie).toContain(`${SESSION_COOKIE}=`);
    expect(setCookie).toContain('HttpOnly');
    expect(setCookie).toContain('SameSite=Lax');
    expect(setCookie).toContain('Path=/');
    expect(setCookie).toContain('Max-Age=43200');
    const sealed = sessionFromSetCookie(res);
    expect(sealed?.walletId).toBe('wallet_test_0001');
    expect(sealed?.liveAuthorized).toBe(false);
    expect(sealed?.v).toBe(1);
  });

  it('authorizes live dispatch only when the request carries the matching owner live token', async () => {
    const wrong = await POST(
      jsonRequest(URL, snapshot(), { headers: { 'x-kivo-live-token': 'not-the-token' } }),
    );
    expect(wrong.status).toBe(200);
    expect((await wrong.json()).session.liveAuthorized).toBe(false);
    expect(sessionFromSetCookie(wrong)?.liveAuthorized).toBe(false);

    const good = await POST(
      jsonRequest(URL, snapshot(), { headers: { 'x-kivo-live-token': TEST_LIVE_TOKEN } }),
    );
    expect(good.status).toBe(200);
    expect((await good.json()).session.liveAuthorized).toBe(true);
    expect(sessionFromSetCookie(good)?.liveAuthorized).toBe(true);
  });

  it('never authorizes live dispatch when KIVO_LIVE_API_TOKEN is unset on the server', async () => {
    vi.stubEnv('KIVO_LIVE_API_TOKEN', '');
    const res = await POST(
      jsonRequest(URL, snapshot(), { headers: { 'x-kivo-live-token': TEST_LIVE_TOKEN } }),
    );
    expect(res.status).toBe(200);
    expect((await res.json()).session.liveAuthorized).toBe(false);
  });

  it('preserves server-recorded spent totals and live authorization for the same wallet', async () => {
    const existing = sessionFixture({
      liveAuthorized: true,
      balanceUsd: 45,
      keys: [samKey({ spentInPeriodUsd: 1.5 })],
    });
    const res = await POST(
      jsonRequest(
        URL,
        snapshot({ keys: [samKey({ spentInPeriodUsd: 0 })] }),
        { cookie: sessionCookie(existing) },
      ),
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.session.keys[0].spentInPeriodUsd).toBe(1.5);
    expect(body.session.liveAuthorized).toBe(true);
    expect(sessionFromSetCookie(res)?.keys[0].spentInPeriodUsd).toBe(1.5);
    expect(sessionFromSetCookie(res)?.liveAuthorized).toBe(true);
  });

  it('updates a key allowance or freeze state while keeping its recorded spend', async () => {
    const existing = sessionFixture({ keys: [samKey({ spentInPeriodUsd: 4 })] });
    const res = await POST(
      jsonRequest(
        URL,
        snapshot({
          rules: { ...DEFAULT_RULES, panicFreezeAll: true },
          keys: [samKey({ spentInPeriodUsd: 0, frozen: true, maxPerTapUsd: 5 })],
        }),
        { cookie: sessionCookie(existing) },
      ),
    );
    expect(res.status).toBe(200);
    const sealed = sessionFromSetCookie(res);
    expect(sealed?.rules.panicFreezeAll).toBe(true);
    expect(sealed?.keys[0]).toMatchObject({ frozen: true, maxPerTapUsd: 5, spentInPeriodUsd: 4 });
  });

  it('does not carry spent totals or live authorization across wallets', async () => {
    const existing = sessionFixture({
      walletId: 'wallet_other',
      liveAuthorized: true,
      keys: [samKey({ spentInPeriodUsd: 9 })],
    });
    const res = await POST(
      jsonRequest(URL, snapshot({ keys: [samKey({ spentInPeriodUsd: 0 })] }), {
        cookie: sessionCookie(existing),
      }),
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.session.walletId).toBe('wallet_test_0001');
    expect(body.session.keys[0].spentInPeriodUsd).toBe(0);
    expect(body.session.liveAuthorized).toBe(false);
  });

  it('accepts an owner-defined agent key in the snapshot and strips unknown fields', async () => {
    const res = await POST(
      jsonRequest(
        URL,
        snapshot({
          injected: 'nope',
          rules: { ...DEFAULT_RULES, injected: true },
          keys: [{ ...agentKey(), injected: 'nope', spentInPeriodUsd: 0 }],
        }),
      ),
    );
    expect(res.status).toBe(200);
    const sealed = sessionFromSetCookie(res);
    expect(sealed?.keys[0].kind).toBe('agent');
    expect(JSON.stringify(sealed)).not.toContain('nope');
  });

  it('rejects an invalid expiresAt such as not-a-date with 400 and sets no cookie', async () => {
    for (const bad of ['not-a-date', '', '2026-13-45']) {
      const res = await POST(jsonRequest(URL, snapshot({ keys: [samKey({ expiresAt: bad })] })));
      expect(res.status).toBe(400);
      expect(await res.json()).toMatchObject({ field: 'keys[0].expiresAt', code: 'INVALID_POLICY_SNAPSHOT' });
      expect(res.headers.get('set-cookie')).toBeNull();
    }
  });

  it('rejects a request body that is not valid JSON or is not an object', async () => {
    const badJson = await POST(
      new NextRequest(URL, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{not json',
      }),
    );
    expect(badJson.status).toBe(400);
    const array = await POST(jsonRequest(URL, [1, 2, 3]));
    expect(array.status).toBe(400);
  });

  it('rejects non-finite and negative limits, oversized allowlists and extra-long input', async () => {
    const cases: Array<[Record<string, unknown>, string]> = [
      [{ rules: { ...DEFAULT_RULES, globalMaxPerTapUsd: -1 } }, 'rules.globalMaxPerTapUsd'],
      [{ rules: { ...DEFAULT_RULES, restrictToAllowlist: false, allowedPayees: Array.from({ length: 25 }, (_, i) => `P${i}`) } }, 'rules.allowedPayees'],
      [{ keys: [samKey({ maxPerTapUsd: 100001 })] }, 'keys[0].maxPerTapUsd'],
      [{ balanceUsd: -5 }, 'balanceUsd'],
      [{ keys: [samKey({ label: 'x'.repeat(61) })] }, 'keys[0].label'],
      [{ ownerName: 'x'.repeat(61) }, 'ownerName'],
    ];
    for (const [override, field] of cases) {
      const res = await POST(jsonRequest(URL, snapshot(override)));
      expect(res.status).toBe(400);
      expect(await res.json()).toMatchObject({ field, code: 'INVALID_POLICY_SNAPSHOT' });
    }
  });

  it('fails closed with 503 in production when KIVO_SESSION_SECRET is missing', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('KIVO_SESSION_SECRET', '');
    const res = await POST(jsonRequest(URL, snapshot()));
    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ code: 'SESSION_SECRET_MISSING' });
    expect(res.headers.get('set-cookie')).toBeNull();
  });
});

describe('GET /api/wallet/session', () => {
  it('returns 401 when no session cookie is present', async () => {
    const res = await GET(getRequest(URL));
    expect(res.status).toBe(401);
    expect(await res.json()).toMatchObject({ code: 'SESSION_REQUIRED' });
  });

  it('returns the sanitised session view for a valid sealed cookie', async () => {
    const session = sessionFixture({ liveAuthorized: true });
    const res = await GET(getRequest(URL, { cookie: sessionCookie(session) }));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.session).toMatchObject({ walletId: session.walletId, liveAuthorized: true, balanceUsd: 45 });
    expect(body.session).not.toHaveProperty('iat');
    expect(body.session).not.toHaveProperty('exp');
  });

  it('returns 401 for a tampered, wrongly-keyed or expired cookie', async () => {
    const good = sessionCookie(sessionFixture());
    const tampered = good.replace(/(kivo_session=)(.{8})/, (_m, p: string, s: string) => `${p}${s.slice(0, 7)}${s[7] === 'A' ? 'B' : 'A'}`);
    expect((await GET(getRequest(URL, { cookie: tampered }))).status).toBe(401);
    const wrongKey = `kivo_session=${encodeURIComponent(sealSession(sessionFixture(), 'other-secret-0123456789abcdef0123456789abcdef'))}`;
    expect((await GET(getRequest(URL, { cookie: wrongKey }))).status).toBe(401);
    const now = Math.floor(Date.now() / 1000);
    const expired = sessionCookie(sessionFixture({ iat: now - 100, exp: now - 1 }));
    expect((await GET(getRequest(URL, { cookie: expired }))).status).toBe(401);
  });

  it('fails closed with 503 in production when KIVO_SESSION_SECRET is missing', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('KIVO_SESSION_SECRET', '');
    const res = await GET(getRequest(URL, { cookie: sessionCookie(sessionFixture()) }));
    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ code: 'SESSION_SECRET_MISSING' });
  });
});
