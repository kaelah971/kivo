import { NextRequest, NextResponse } from 'next/server';
import { getFiberConfig, newInvoice, nodeInfo, usdToLiveUnits } from '@/lib/fiber/rpc';
import { createSandboxInvoice } from '@/lib/fiber/sandbox';
import { clientIp, loadSessionFromRequest, resolveSessionSecret } from '@/lib/session';
import { checkRateLimit } from '@/lib/rate-limit';
import type { InvoiceApiResponse } from '@/lib/fiber/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'no-store' };
const INVOICE_RATE_LIMIT = 30;
const INVOICE_RATE_WINDOW_MS = 60_000;

/**
 * POST /api/fiber/invoice
 *
 * If the configured recipient Fiber node is reachable this is a LIVE invoice
 * mutation: it requires an owner-authorized wallet session (created with
 * KIVO_LIVE_API_TOKEN) and returns 403 with no RPC dispatch otherwise.
 * When the recipient node is unreachable it returns a clearly-labelled
 * Interactive Sandbox invoice (never payable, never presented as live).
 */
export async function POST(request: NextRequest) {
  const rl = checkRateLimit(`invoice:${clientIp(request)}`, INVOICE_RATE_LIMIT, INVOICE_RATE_WINDOW_MS);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many invoice requests. Wait a moment and try again.', code: 'RATE_LIMITED' },
      { status: 429, headers: { ...NO_STORE, 'Retry-After': String(rl.retryAfterSec) } },
    );
  }

  let body: { amountUsd?: unknown; description?: unknown } = {};
  try {
    body = (await request.json()) as { amountUsd?: unknown; description?: unknown };
  } catch {
    body = {};
  }

  const amountRaw = Number(body.amountUsd);
  const amountUsd =
    Number.isFinite(amountRaw) && amountRaw > 0
      ? Math.round(Math.min(amountRaw, 100000) * 100) / 100
      : 10;
  const description =
    typeof body.description === 'string' && body.description.trim()
      ? body.description.trim().slice(0, 120)
      : 'Kivo receive request';

  const config = getFiberConfig();

  let liveReachable = false;
  try {
    await nodeInfo(config.recipientUrl, Math.min(config.statusTimeoutMs, 1500));
    liveReachable = true;
  } catch {
    liveReachable = false;
  }

  if (!liveReachable) {
    const sandbox = createSandboxInvoice(amountUsd, description);
    const response: InvoiceApiResponse = {
      mode: 'sandbox',
      invoice: sandbox.invoice,
      amountUsd,
      description,
      sandbox: true,
      note: 'Sandbox invoice (recipient Fiber node unreachable)',
    };
    return NextResponse.json(response, { headers: NO_STORE });
  }

  const secret = resolveSessionSecret();
  if (!secret) {
    return NextResponse.json(
      {
        error:
          'KIVO_SESSION_SECRET is not configured on the server. Set a 32+ character secret in the environment (see .env.example).',
        code: 'SESSION_SECRET_MISSING',
      },
      { status: 503, headers: NO_STORE },
    );
  }
  const loaded = loadSessionFromRequest(request);
  if (!loaded.ok) {
    return NextResponse.json(
      { error: 'No valid wallet session. Reload Kivo so it can open your wallet session.', code: 'SESSION_REQUIRED' },
      { status: 401, headers: NO_STORE },
    );
  }
  if (!loaded.session.liveAuthorized) {
    return NextResponse.json(
      {
        error:
          'Live Fiber invoices need an owner-authorized session (KIVO_LIVE_API_TOKEN). Nothing was created.',
        code: 'LIVE_AUTH_REQUIRED',
      },
      { status: 403, headers: NO_STORE },
    );
  }

  try {
    const amountUnits = usdToLiveUnits(amountUsd, config);
    const result = await newInvoice(
      config.recipientUrl,
      {
        amountUnits,
        description,
        expirySeconds: 900,
        currency: config.currency,
        udtTypeScript: config.udtTypeScript,
      },
      Math.max(config.statusTimeoutMs, 2000),
    );
    if (!result?.invoice_address) {
      throw new Error('Recipient node returned no invoice address.');
    }
    const response: InvoiceApiResponse = {
      mode: 'live',
      invoice: result.invoice_address,
      amountUsd,
      description,
      sandbox: false,
    };
    return NextResponse.json(response, { headers: NO_STORE });
  } catch (error) {
    // The node stopped answering after the probe: degrade to a labelled sandbox invoice.
    const sandbox = createSandboxInvoice(amountUsd, description);
    const response: InvoiceApiResponse = {
      mode: 'sandbox',
      invoice: sandbox.invoice,
      amountUsd,
      description,
      sandbox: true,
      note:
        error instanceof Error
          ? `Sandbox invoice (${error.message})`
          : 'Sandbox invoice, recipient Fiber node unreachable.',
    };
    return NextResponse.json(response, { headers: NO_STORE });
  }
}
