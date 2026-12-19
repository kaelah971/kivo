import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buildSessionCookieHeader,
  isValidLiveToken,
  loadSessionFromRequest,
  readSessionToken,
  resolveSessionSecret,
  sealSession,
  SESSION_COOKIE,
  SESSION_TTL_SECONDS,
  unsealSession,
  type PolicySession,
} from '@/lib/session';
import { getRequest, sessionCookie, sessionFixture, TEST_LIVE_TOKEN, TEST_SECRET } from '@/tests/helpers';

beforeEach(() => {
  vi.stubEnv('KIVO_SESSION_SECRET', TEST_SECRET);
  vi.stubEnv('KIVO_LIVE_API_TOKEN', TEST_LIVE_TOKEN);
  vi.stubEnv('NODE_ENV', 'test');
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('session cookie crypto (AES-256-GCM)', () => {
  it('seals and unseals a policy session round-trip', () => {
    const session = sessionFixture({ liveAuthorized: true });
    const token = sealSession(session, TEST_SECRET);
    expect(token.startsWith('v1.')).toBe(true);
    expect(unsealSession(token, TEST_SECRET)).toEqual(session);
  });

  it('produces a different ciphertext each time (random IV)', () => {
    const session = sessionFixture();
    expect(sealSession(session, TEST_SECRET)).not.toBe(sealSession(session, TEST_SECRET));
  });

  it('rejects a tampered ciphertext', () => {
    const token = sealSession(sessionFixture(), TEST_SECRET);
    const parts = token.split('.');
    const body = parts[2];
    const flipped = (body[0] === 'A' ? 'B' : 'A') + body.slice(1);
    expect(unsealSession([parts[0], parts[1], flipped, parts[3]].join('.'), TEST_SECRET)).toBeNull();
  });

  it('rejects a tampered auth tag', () => {
    const token = sealSession(sessionFixture(), TEST_SECRET);
    const parts = token.split('.');
    const tag = parts[3];
    const flipped = (tag[0] === 'A' ? 'B' : 'A') + tag.slice(1);
    expect(unsealSession([parts[0], parts[1], parts[2], flipped].join('.'), TEST_SECRET)).toBeNull();
  });

  it('rejects the right token decrypted with the wrong secret', () => {
    const token = sealSession(sessionFixture(), TEST_SECRET);
    expect(unsealSession(token, 'another-secret-that-is-also-long-enough-000')).toBeNull();
  });

  it('rejects an expired session', () => {
    const now = Math.floor(Date.now() / 1000);
    const expired = sessionFixture({ iat: now - 1000, exp: now - 1 });
    const token = sealSession(expired, TEST_SECRET);
    expect(unsealSession(token, TEST_SECRET)).toBeNull();
    expect(unsealSession(token, TEST_SECRET, now - 2)).not.toBeNull();
  });

  it.each(['', 'v1', 'v2.a.b.c', 'v1.only.three', 'v1.@@@.@@@.@@@', 'garbage'])(
    'rejects malformed token %j',
    (token) => {
      expect(unsealSession(token, TEST_SECRET)).toBeNull();
    },
  );
});

describe('session cookie helpers', () => {
  it('reads the kivo_session cookie from a cookie header with other cookies', () => {
    const req = getRequest('http://localhost/x', { cookie: `theme=dark; kivo_session=abc.def.ghi.jkl; other=1` });
    expect(readSessionToken(req)).toBe('abc.def.ghi.jkl');
  });

  it('returns null when the cookie is absent', () => {
    expect(readSessionToken(getRequest('http://localhost/x', { cookie: 'theme=dark' }))).toBeNull();
  });

  it('builds an HttpOnly, SameSite=Lax, Path=/ cookie with Secure in production mode', () => {
    const prod = buildSessionCookieHeader('tok', { secure: true });
    expect(prod).toContain(`${SESSION_COOKIE}=tok`);
    expect(prod).toContain('Path=/');
    expect(prod).toContain('HttpOnly');
    expect(prod).toContain('SameSite=Lax');
    expect(prod).toContain(`Max-Age=${SESSION_TTL_SECONDS}`);
    expect(prod).toContain('Secure');
    const dev = buildSessionCookieHeader('tok', { secure: false });
    expect(dev).not.toContain('Secure');
  });
});

describe('resolveSessionSecret fail-closed behaviour', () => {
  it('uses KIVO_SESSION_SECRET when it is 32+ characters', () => {
    expect(resolveSessionSecret()).toBe(TEST_SECRET);
  });

  it('uses a development fallback outside production when the secret is missing', () => {
    vi.stubEnv('KIVO_SESSION_SECRET', '');
    expect(resolveSessionSecret()).not.toBeNull();
  });

  it('returns null in production when the secret is missing or too short (fail closed)', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('KIVO_SESSION_SECRET', '');
    expect(resolveSessionSecret()).toBeNull();
    vi.stubEnv('KIVO_SESSION_SECRET', 'too-short');
    expect(resolveSessionSecret()).toBeNull();
    vi.stubEnv('KIVO_SESSION_SECRET', TEST_SECRET);
    expect(resolveSessionSecret()).toBe(TEST_SECRET);
  });
});

describe('loadSessionFromRequest', () => {
  it('reports SESSION_SECRET_MISSING in production without a secret', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('KIVO_SESSION_SECRET', '');
    const req = getRequest('http://localhost/x', { cookie: sessionCookie(sessionFixture()) });
    expect(loadSessionFromRequest(req)).toEqual({ ok: false, code: 'SESSION_SECRET_MISSING' });
  });

  it('reports SESSION_REQUIRED when the cookie is missing or tampered', () => {
    expect(loadSessionFromRequest(getRequest('http://localhost/x'))).toEqual({
      ok: false,
      code: 'SESSION_REQUIRED',
    });
    const bad = getRequest('http://localhost/x', { cookie: 'kivo_session=not-a-real-token' });
    expect(loadSessionFromRequest(bad)).toEqual({ ok: false, code: 'SESSION_REQUIRED' });
  });

  it('loads a valid sealed session', () => {
    const session = sessionFixture();
    const req = getRequest('http://localhost/x', { cookie: sessionCookie(session) });
    const loaded = loadSessionFromRequest(req);
    expect(loaded.ok).toBe(true);
    if (loaded.ok) {
      expect(loaded.session.walletId).toBe('wallet_test_0001');
      expect(loaded.secret).toBe(TEST_SECRET);
    }
  });
});

describe('live authorization token', () => {
  it('accepts only the exact configured token', () => {
    expect(isValidLiveToken(TEST_LIVE_TOKEN)).toBe(true);
    expect(isValidLiveToken('wrong-token')).toBe(false);
    expect(isValidLiveToken('')).toBe(false);
    expect(isValidLiveToken(null)).toBe(false);
    expect(isValidLiveToken(undefined)).toBe(false);
  });

  it('accepts nothing when KIVO_LIVE_API_TOKEN is unset', () => {
    vi.stubEnv('KIVO_LIVE_API_TOKEN', '');
    expect(isValidLiveToken(TEST_LIVE_TOKEN)).toBe(false);
    expect(isValidLiveToken('')).toBe(false);
  });
});

describe('session type sanity', () => {
  it('keeps the fixture within the session TTL', () => {
    const s: PolicySession = sessionFixture();
    expect(s.exp - s.iat).toBe(SESSION_TTL_SECONDS);
  });
});
