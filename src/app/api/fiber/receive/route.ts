import { NextRequest, NextResponse } from 'next/server';
import {
  getFiberConfig,
  getInvoiceStatus,
  newInvoice,
  nodeInfo,
  usdToLiveUnits,
} from '@/lib/fiber/rpc';
import type {
  FiberReceiveInvoiceResponse,
  FiberReceiveStatusResponse,
} from '@/lib/fiber/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const HASH_RE = /^0x[0-9a-f]{64}$/i;
const INVOICE_TTL_SECONDS = 900;

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * POST — "Add money → Receive on Fiber".
 *
 * Creates a real, single-use Fiber invoice on Kivo's recipient node for the
 * signed-in wallet. Fiber has no static deposit address: a receive is an
 * amount-specific invoice that expires. When another Fiber wallet pays it,
 * GET below reports `Paid` and the client credits the Kivo balance.
 *
 * Live only — when the local recipient `fnn` node is unreachable this returns
 * 503 instead of pretending a sandbox invoice could receive testnet funds.
 */
export async function POST(request: NextRequest) {
  let body: { amountUsd?: unknown; description?: unknown } = {};
  try {
    body = (await request.json()) as { amountUsd?: unknown; description?: unknown };
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const raw = Number(body.amountUsd);
  if (!Number.isFinite(raw) || raw <= 0) {
    return NextResponse.json({ error: 'Enter an amount greater than $0.00.' }, { status: 400 });
  }
  const amountUsd = round2(raw);
  if (amountUsd > 10000) {
    return NextResponse.json(
      { error: 'Keep receive invoices at $10,000.00 or less.' },
      { status: 400 },
    );
  }
  const description =
    typeof body.description === 'string' && body.description.trim()
      ? body.description.trim().slice(0, 100)
      : 'Kivo receive · Fiber wallet';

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
    return NextResponse.json(payload, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Recipient node unreachable.';
    return NextResponse.json(
      {
        error: `Live Fiber receive needs the connected recipient node (${message}). Use Add Test Dollars in demo mode meanwhile.`,
      },
      { status: 503 },
    );
  }
}

/**
 * GET — poll the status of a receive invoice on the recipient node.
 * `paid` only becomes true once the node reports the invoice as `Paid`.
 */
export async function GET(request: NextRequest) {
  const paymentHash = request.nextUrl.searchParams.get('paymentHash') ?? '';
  if (!HASH_RE.test(paymentHash)) {
    return NextResponse.json({ error: 'Invalid payment hash.' }, { status: 400 });
  }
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
    return NextResponse.json(payload, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Recipient node unreachable.';
    return NextResponse.json(
      { error: `Could not check the invoice on the recipient node (${message}).` },
      { status: 502 },
    );
  }
}
