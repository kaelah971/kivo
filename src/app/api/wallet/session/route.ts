import { NextRequest, NextResponse } from 'next/server';
import { publicSession, sanitizePolicySnapshot } from '@/lib/policy-snapshot';
import { checkRateLimit } from '@/lib/rate-limit';
import {
  buildSessionCookieHeader,
  clientIp,
  isValidLiveToken,
  liveTokenFromRequest,
  loadSessionFromRequest,
  readSessionToken,
  resolveSessionSecret,
  sealSession,
  SESSION_TTL_SECONDS,
  unsealSession,
  type PolicySession,
} from '@/lib/session';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'no-store' };

function secretMissing() {
  return NextResponse.json(
    {
      error:
        'KIVO_SESSION_SECRET is not configured on the server. Set a 32+ character secret in the environment (see .env.example).',
      code: 'SESSION_SECRET_MISSING',
    },
    { status: 503, headers: NO_STORE },
  );
}

/**
 * GET /api/wallet/session
 * Returns the sanitised view of the current opaque wallet session, or 401.
 */
export async function GET(request: NextRequest) {
  const secret = resolveSessionSecret();
  if (!secret) return secretMissing();
  const loaded = loadSessionFromRequest(request);
  if (!loaded.ok) {
    return NextResponse.json(
      { error: 'No active wallet session. Open the Kivo app so it can create one.', code: 'SESSION_REQUIRED' },
      { status: 401, headers: NO_STORE },
    );
  }
  return NextResponse.json(
    { ok: true, session: publicSession(loaded.session) },
    { headers: NO_STORE },
  );
}

/**
 * POST /api/wallet/session
 *
 * Owner-side bootstrap and sync of the wallet's policy state. The server
 * validates and sanitises the snapshot, preserves server-recorded spent totals
 * for existing keys, and seals everything into an HttpOnly AES-256-GCM cookie
 * (kivo_session). /api/fiber/pay reads policy state ONLY from that cookie.
 *
 * Live-dispatch authorization: the session is marked liveAuthorized when the
 * request carries a valid `x-kivo-live-token` header matching
 * KIVO_LIVE_API_TOKEN (or when the same wallet's existing session was already
 * authorized). No token, no live dispatch.
 */
export async function POST(request: NextRequest) {
  const secret = resolveSessionSecret();
  if (!secret) return secretMissing();

  const rl = checkRateLimit(`session:${clientIp(request)}`, 120, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many session updates. Try again shortly.', code: 'RATE_LIMITED' },
      {
        status: 429,
        headers: { ...NO_STORE, 'Retry-After': String(rl.retryAfterSec) },
      },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400, headers: NO_STORE });
  }

  // Reuse an existing session only when it belongs to the same wallet.
  const existingToken = readSessionToken(request);
  let existing: PolicySession | null = null;
  if (existingToken) {
    const candidate = unsealSession(existingToken, secret);
    if (candidate) {
      const incomingWallet =
        body && typeof body === 'object' && !Array.isArray(body) &&
        typeof (body as Record<string, unknown>).walletId === 'string'
          ? String((body as Record<string, unknown>).walletId).trim()
          : '';
      if (!incomingWallet || incomingWallet === candidate.walletId) existing = candidate;
    }
  }

  const now = new Date();
  const sanitized = sanitizePolicySnapshot(body, existing, now);
  if (!sanitized.ok) {
    return NextResponse.json(
      {
        error: sanitized.error,
        field: sanitized.field,
        code: sanitized.code ?? 'INVALID_POLICY_SNAPSHOT',
      },
      { status: 400, headers: NO_STORE },
    );
  }

  const nowSec = Math.floor(now.getTime() / 1000);
  const liveAuthorized = isValidLiveToken(liveTokenFromRequest(request)) || Boolean(existing?.liveAuthorized);
  const session: PolicySession = {
    v: 1,
    ...sanitized.value,
    liveAuthorized,
    iat: nowSec,
    exp: nowSec + SESSION_TTL_SECONDS,
  };
  const token = sealSession(session, secret);
  return NextResponse.json(
    { ok: true, session: publicSession(session) },
    { headers: { ...NO_STORE, 'Set-Cookie': buildSessionCookieHeader(token) } },
  );
}
