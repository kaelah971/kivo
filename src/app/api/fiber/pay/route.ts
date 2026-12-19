import { NextRequest, NextResponse } from 'next/server';
import { evaluateKeySpendPolicy } from '@/lib/policy';
import { applySettledSpend, RECIPIENT_MODE, sanitizePaymentIntent } from '@/lib/policy-snapshot';
import {
  FiberRpcError,
  getFiberConfig,
  getPayment,
  newInvoice,
  nodeInfo,
  sendPayment,
  toBigIntSafe,
  usdToLiveUnits,
} from '@/lib/fiber/rpc';
import { settleSandboxPayment, sleep } from '@/lib/fiber/sandbox';
import {
  buildSessionCookieHeader,
  clientIp,
  loadSessionFromRequest,
  resolveSessionSecret,
  sealSession,
} from '@/lib/session';
import { checkRateLimit } from '@/lib/rate-limit';
import type {
  FailedPaymentResponse,
  RefusedPaymentResponse,
  SettledPaymentResponse,
} from '@/lib/fiber/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

/** Payment attempts per session wallet + client IP per minute. */
const PAY_RATE_LIMIT = 40;
const PAY_RATE_WINDOW_MS = 60_000;
const NO_STORE = { 'Cache-Control': 'no-store' };

function refused(reason: string, ruleTriggered?: string) {
  const body: RefusedPaymentResponse = { status: 'refused', reason, ruleTriggered };
  return NextResponse.json(body, { status: 403, headers: NO_STORE });
}

function failed(error: string, paymentHash?: string) {
  const body: FailedPaymentResponse = { status: 'failed', error, paymentHash };
  return NextResponse.json(body, { status: 502, headers: NO_STORE });
}

function errorJson(status: number, error: string, code: string, extra: Record<string, unknown> = {}) {
  return NextResponse.json({ error, code, ...extra }, { status, headers: NO_STORE });
}

/**
 * POST /api/fiber/pay
 *
 * The Policy Layer is enforced at the server boundary:
 *  - The request body is INTENT ONLY: amountUsd, payee, optional memo, optional
 *    keyId. Any policy field (key, rules, limits, expiry, balance, kind, ...)
 *    is rejected with HTTP 400 POLICY_STATE_NOT_ACCEPTED.
 *  - Policy state (keys, rules, spent totals, balance, live authorization) is
 *    loaded from the encrypted HttpOnly session cookie issued by
 *    /api/wallet/session. The client cannot edit it.
 *  - A refused spend returns 403 and dispatches nothing. A settled spend updates
 *    the server session (spent + balance) and re-issues the cookie.
 *  - Live Fiber Testnet dispatch additionally requires a session that was
 *    opened with the owner live token (KIVO_LIVE_API_TOKEN); otherwise 403 and
 *    no RPC dispatch happens. Live node failures return 502 and are never
 *    silently settled in sandbox.
 *  - Every settled payment in this build uses the single configured recipient
 *    node; `recipientMode: "single_configured_demo_node"` says so in the
 *    response. The payee is a policy label, not a routed destination.
 */
export async function POST(request: NextRequest) {
  const secret = resolveSessionSecret();
  if (!secret) {
    return errorJson(
      503,
      'KIVO_SESSION_SECRET is not configured on the server. Set a 32+ character secret in the environment (see .env.example).',
      'SESSION_SECRET_MISSING',
    );
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return errorJson(400, 'Invalid JSON body.', 'INVALID_BODY');
  }

  /* 1) Intent-only boundary validation (rejects any policy field). */
  const intent = sanitizePaymentIntent(raw);
  if (!intent.ok) {
    return errorJson(400, intent.error, intent.code ?? 'INVALID_PAYMENT_INTENT', intent.field ? { field: intent.field } : {});
  }
  const { amountUsd, payee, memo, keyId } = intent.value;

  /* 2) Load the opaque server session. Policy state comes from here only. */
  const loaded = loadSessionFromRequest(request);
  if (!loaded.ok) {
    if (loaded.code === 'SESSION_SECRET_MISSING') {
      return errorJson(
        503,
        'KIVO_SESSION_SECRET is not configured on the server. Set a 32+ character secret in the environment (see .env.example).',
        'SESSION_SECRET_MISSING',
      );
    }
    return errorJson(
      401,
      'No valid wallet session. Reload Kivo so it can open your wallet session, then try again.',
      'SESSION_REQUIRED',
    );
  }
  const session = loaded.session;

  /* 3) Rate limit per wallet session and client. */
  const rl = checkRateLimit(`pay:${session.walletId}:${clientIp(request)}`, PAY_RATE_LIMIT, PAY_RATE_WINDOW_MS);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many payment attempts. Wait a moment and try again.', code: 'RATE_LIMITED' },
      { status: 429, headers: { ...NO_STORE, 'Retry-After': String(rl.retryAfterSec) } },
    );
  }

  /*
   * 4) POLICY LAYER, runs BEFORE any Fiber RPC call.
   *    If the policy denies the spend, return 403 and move nothing.
   */
  if (keyId) {
    const key = session.keys.find((k) => k.id === keyId);
    if (!key) {
      return errorJson(404, 'That spending key is not in this wallet session.', 'KEY_NOT_FOUND', { field: 'keyId' });
    }
    const result = evaluateKeySpendPolicy({
      amountUsd,
      payee,
      key,
      rules: session.rules,
      ownerBalanceUsd: session.balanceUsd,
    });
    if (!result.allowed) {
      return refused(result.reason || 'Blocked by Kivo Policy Layer.', result.ruleTriggered);
    }
  } else if (amountUsd > session.balanceUsd) {
    return refused('Blocked: Insufficient Fiber channel balance.', 'INSUFFICIENT_CHANNEL_BALANCE');
  }

  /*
   * 5) PAYMENT DISPATCH
   *    Probe the owner node. If it answers node_info we are in LIVE mode and
   *    any failure below is surfaced honestly (never silently "settled").
   *    Only when the node is unreachable do we use the Interactive Sandbox.
   */
  const config = getFiberConfig();
  const start = Date.now();

  let live = false;
  try {
    await nodeInfo(config.ownerUrl, Math.min(1500, config.statusTimeoutMs));
    live = true;
  } catch {
    live = false;
  }

  if (live) {
    if (!session.liveAuthorized) {
      return errorJson(
        403,
        'Live Fiber dispatch requires an owner-authorized session. Open the wallet session with KIVO_LIVE_API_TOKEN configured (see README, Run it locally); nothing was dispatched.',
        'LIVE_AUTH_REQUIRED',
      );
    }
    try {
      const amountUnits = usdToLiveUnits(amountUsd, config);
      const invoice = await newInvoice(
        config.recipientUrl,
        {
          amountUnits,
          description: `Kivo · ${payee}${memo ? ` · ${memo}` : ''}`.slice(0, 120),
          expirySeconds: 600,
          currency: config.currency,
          udtTypeScript: config.udtTypeScript,
        },
        3000,
      );
      const invoiceAddress = invoice?.invoice_address;
      if (!invoiceAddress) {
        throw new FiberRpcError('Recipient node returned no invoice address.', 'new_invoice', 'rpc');
      }

      let payment = await sendPayment(config.ownerUrl, invoiceAddress, 4000);
      const paymentHash = payment.payment_hash;
      if (!paymentHash) {
        throw new FiberRpcError('Owner node returned no payment hash.', 'send_payment', 'rpc');
      }

      let status = String(payment.status ?? '');
      const deadline = Date.now() + 8000;
      while (
        status.toLowerCase() !== 'success' &&
        status.toLowerCase() !== 'failed' &&
        Date.now() < deadline
      ) {
        await sleep(180);
        payment = await getPayment(config.ownerUrl, paymentHash, 1500);
        status = String(payment.status ?? '');
      }

      if (status.toLowerCase() !== 'success') {
        const reason =
          payment.failed_error ||
          (status.toLowerCase() === 'failed'
            ? 'Fiber payment failed.'
            : `Fiber payment did not finish in time (last status: ${status || 'unknown'}).`);
        return failed(reason, paymentHash);
      }

      const feeUnits = toBigIntSafe(payment.fee ?? '0x0');
      let routingFeeUsd = 0;
      try {
        routingFeeUsd = Number(feeUnits) / Number(config.unitsPerUsd);
      } catch {
        routingFeeUsd = 0;
      }
      if (!Number.isFinite(routingFeeUsd) || routingFeeUsd < 0) routingFeeUsd = 0;

      const updated = applySettledSpend(session, { keyId, amountUsd });
      const settled: SettledPaymentResponse = {
        status: 'settled',
        mode: 'live',
        paymentHash,
        latencyMs: Date.now() - start,
        routingFeeUsd,
        recipientMode: RECIPIENT_MODE,
      };
      return NextResponse.json(settled, {
        headers: {
          ...NO_STORE,
          'Set-Cookie': buildSessionCookieHeader(sealSession(updated, secret)),
        },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Live Fiber payment failed.';
      return failed(message);
    }
  }

  /* 6) Interactive Sandbox fallback, explicitly labelled in every response. */
  const sandbox = await settleSandboxPayment({ amountUsd, payee, keyId });
  const updated = applySettledSpend(session, { keyId, amountUsd });
  const settled: SettledPaymentResponse = {
    status: 'settled',
    mode: 'sandbox',
    paymentHash: sandbox.paymentHash,
    latencyMs: Date.now() - start,
    routingFeeUsd: 0,
    recipientMode: RECIPIENT_MODE,
  };
  return NextResponse.json(settled, {
    headers: {
      ...NO_STORE,
      'Set-Cookie': buildSessionCookieHeader(sealSession(updated, secret)),
    },
  });
}
