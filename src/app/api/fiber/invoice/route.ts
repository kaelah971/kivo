import { NextRequest, NextResponse } from 'next/server';
import { getFiberConfig, newInvoice, usdToLiveUnits } from '@/lib/fiber/rpc';
import { createSandboxInvoice } from '@/lib/fiber/sandbox';
import type { InvoiceApiResponse } from '@/lib/fiber/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Creates a receive invoice on the recipient Fiber node when it is reachable,
 * otherwise returns a clearly-labelled Interactive Sandbox invoice.
 */
export async function POST(request: NextRequest) {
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
    return NextResponse.json(response, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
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
          : 'Sandbox invoice — recipient Fiber node unreachable.',
    };
    return NextResponse.json(response, { headers: { 'Cache-Control': 'no-store' } });
  }
}
