import { NextRequest, NextResponse } from 'next/server';
import {
  getFiberConfig,
  getInvoiceStatus,
  newInvoice,
  nodeInfo,
  usdToLiveUnits,
} from '@/lib/fiber/rpc';
import { clientIp, loadSessionFromRequest, resolveSessionSecret } from '@/lib/session';
import { checkRateLimit } from '@/lib/rate-limit';
import type {
  FiberReceiveInvoiceResponse,
  FiberReceiveStatusResponse,
} from '@/lib/fiber/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const HASH_RE = /^0x[0-9a-f]{64}$/i;
const INVOICE_TTL_SECONDS = 900;
const NO_STORE = { 'Cache-Control': 'no-store' };
const RECEIVE_POST_LIMIT = 20;
const RECEIVE_GET_LIMIT = 120;
const RECEIVE_RATE_WINDOW_MS = 60_000;

function rateLimited(request: Request, bucket: string, limit: number): NextResponse | null {
  const rl = checkRateLimit(`${bucket}:${clientIp(request)}`, limit, RECEIVE_RATE_WINDOW_MS);
  if (rl.allowed) return null;
  return NextResponse.json(
    { error: 'Too many receive requests. Wait a moment and try again.', code: 'RATE_LIMITED' },
    { status: 429, headers: { ...NO_STORE, 'Retry-After': String(rl.retryAfterSec) } },
  );
}

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/** Live receive mutations require an owner-authorized session. */
function requireLiveSession(request: NextRequest):
  | { ok: true }
  | { ok: false; response: NextResponse } {
  const secret = resolveSessionSecret();
  if (!secret) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error:
            'KIVO_SESSION_SECRET is not configured on the server. Set a 32+ character secret in the environment (see .env.example).',
          code: 'SESSION_SECRET_MISSING',
        },
        { status: 503, headers: NO_STORE },
      ),
    };
  }
  const loaded = loadSessionFromRequest(request);
  if (!loaded.ok) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'No valid wallet session. Reload Kivo so it can open your wallet session.', code: 'SESSION_REQUIRED' },
        { status: 401, headers: NO_STORE },
      ),
    };
  }
  if (!loaded.session.liveAuthorized) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error:
            'Receive on Fiber needs an owner-authorized session (KIVO_LIVE_API_TOKEN). Nothing was created.',
          code: 'LIVE_AUTH_REQUIRED',
        },
        { status: 403, headers: NO_STORE },
      ),
    };
  }
  return { ok: true };
}

/**
 * POST, "Add money -> Receive on Fiber".
 *
 * Creates a real, single-use Fiber invoice on Kivo's recipient node for the
 * signed-in wallet. Fiber has no static deposit address: a receive is an
 * amount-specific invoice that expires. When another Fiber wallet pays it,
 * GET below reports `Paid` and the client credits the Kivo balance.
 *
 * Live only and owner-authorized: an unsigned caller gets 401/403 and no RPC
 * call is made. When the local recipient `fnn` node is unreachable this
 * returns 503 instead of pretending a sandbox invoice could receive testnet funds.
 */
export async function POST(request: NextRequest) {
  const limited = rateLimited(request, 'receive-post', RECEIVE_POST_LIMIT);
  if (limited) return limited;

  let body: { amountUsd?: unknown; description?: unknown } = {};
  try {
    body = (await request.json()) as { amountUsd?: unknown; description?: unknown };
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400, headers: NO_STORE });
  }

  const raw = Number(body.amountUsd);
  if (!Number.isFinite(raw) || raw <= 0) {
    return NextResponse.json({ error: 'Enter an amount greater than $0.00.' }, { status: 400, headers: NO_STORE });
  }
  const amountUsd = round2(raw);
  if (amountUsd > 10000) {
    return NextResponse.json(
      { error: 'Keep receive invoices at $10,000.00 or less.' },
      { status: 400, headers: NO_STORE },
    );
  }
  const description =
    typeof body.description === 'string' && body.description.trim()
      ? body.description.trim().slice(0, 100)
      : 'Kivo receive · Fiber wallet';

  const auth = requireLiveSession(request);
  if (!auth.ok) return auth.response;

  const config = getFiberConfig();
  try {
    await nodeInfo(config.recipientUrl, Math.min(config.statusTimeoutMs, 1500));
    const result = await newInvoice(
      config.recipientUrl,
      {
        amountUnits: usdToLiveUnits(amountUsd, config),
        description,
        expirySeconds: INVOICE_TTL_SECONDS,
        currency: config.currency,
        udtTypeScript: config.udtTypeScript,
      },
      Math.max(config.statusTimeoutMs, 2500),
    );
    if (!result?.invoice_address || !result.paymentHash) {
      throw new Error('Recipient node returned an incomplete invoice.');
    }
    const payload: FiberReceiveInvoiceResponse = {
      mode: 'live',
      invoice: result.invoice_address,
      paymentHash: result.paymentHash,
      amountUsd,
      description,
      expirySeconds: INVOICE_TTL_SECONDS,
      expiresAt: new Date(Date.now() + INVOICE_TTL_SECONDS * 1000).toISOString(),
    };
    return NextResponse.json(payload, { headers: NO_STORE });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Recipient node unreachable.';
    return NextResponse.json(
      {
        error: `Live Fiber receive needs the connected recipient node (${message}). Use Add Test Dollars in demo mode meanwhile.`,
      },
      { status: 503, headers: NO_STORE },
    );
  }
}

/**
 * GET, poll the status of a receive invoice on the recipient node.
 * `paid` only becomes true once the node reports the invoice as `Paid`.
 * Owner-authorized session required because this reads the recipient node.
 */
export async function GET(request: NextRequest) {
  const limited = rateLimited(request, 'receive-get', RECEIVE_GET_LIMIT);
  if (limited) return limited;

  const paymentHash = request.nextUrl.searchParams.get('paymentHash') ?? '';
  if (!HASH_RE.test(paymentHash)) {
    return NextResponse.json({ error: 'Invalid payment hash.' }, { status: 400, headers: NO_STORE });
  }
  const auth = requireLiveSession(request);
  if (!auth.ok) return auth.response;

  const config = getFiberConfig();
  try {
    const result = await getInvoiceStatus(
      config.recipientUrl,
      paymentHash,
      Math.max(config.statusTimeoutMs, 2000),
    );
    const status = String(result?.status ?? 'Unknown');
    const payload: FiberReceiveStatusResponse = {
      mode: 'live',
      status,
      paid: status.toLowerCase() === 'paid',
    };
    return NextResponse.json(payload, { headers: NO_STORE });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Recipient node unreachable.';
    return NextResponse.json(
      { error: `Could not check the invoice on the recipient node (${message}).` },
      { status: 502, headers: NO_STORE },
    );
  }
}
