import { NextRequest, NextResponse } from 'next/server';
import { evaluateKeySpendPolicy } from '@/lib/policy';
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
import type {
  FailedPaymentResponse,
  RefusedPaymentResponse,
  SettledPaymentResponse,
  SpendingKey,
  WalletRules,
} from '@/lib/fiber/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function refused(reason: string, ruleTriggered?: string) {
  const body: RefusedPaymentResponse = { status: 'refused', reason, ruleTriggered };
  return NextResponse.json(body, { status: 403 });
}

function failed(error: string, paymentHash?: string) {
  const body: FailedPaymentResponse = { status: 'failed', error, paymentHash };
  return NextResponse.json(body, { status: 502 });
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const amountUsd = round2(Number(body.amountUsd));
  const payee = typeof body.payee === 'string' ? body.payee.trim().slice(0, 120) : '';
  const memo =
    typeof body.memo === 'string' && body.memo.trim() ? body.memo.trim().slice(0, 160) : undefined;
  const keyId = typeof body.keyId === 'string' && body.keyId ? body.keyId : undefined;
  const ownerBalanceRaw = Number(body.ownerBalanceUsd);
  const ownerBalanceUsd = Number.isFinite(ownerBalanceRaw) ? round2(Math.max(0, ownerBalanceRaw)) : 0;

  if (!Number.isFinite(amountUsd) || amountUsd <= 0) {
    return NextResponse.json({ error: 'Enter an amount greater than $0.00.' }, { status: 400 });
  }
  if (amountUsd > 100000) {
    return NextResponse.json({ error: 'Amount is too large for this demo.' }, { status: 400 });
  }
  if (!payee) {
    return NextResponse.json({ error: 'Add a payee before sending.' }, { status: 400 });
  }

  /*
   * 1) POLICY LAYER — runs BEFORE any Fiber RPC call.
   *    If the policy denies the spend, return 403 and move nothing.
   */
  if (keyId) {
    const key = body.key as SpendingKey | undefined;
    const rules = body.rules as WalletRules | undefined;
    if (!key || typeof key !== 'object' || !rules || typeof rules !== 'object') {
      return NextResponse.json(
        { error: 'A key snapshot and wallet rules are required for allowance spends.' },
        { status: 400 },
      );
    }
    if (key.id !== keyId) {
      return NextResponse.json({ error: 'Key mismatch.' }, { status: 400 });
    }
    // The payee allowlist is an allowance guardrail ("Restrict Allowance Payees").
    // Agent keys use the same caps, expiry, freeze and balance checks, but an AI
    // agent pays API/tool providers rather than the family's local merchants.
    const effectiveRules: WalletRules =
      key.kind === 'agent' ? { ...rules, restrictToAllowlist: false } : rules;
    const result = evaluateKeySpendPolicy({
      amountUsd,
      payee,
      key,
      rules: effectiveRules,
      ownerBalanceUsd,
    });
    if (!result.allowed) {
      return refused(result.reason || 'Blocked by Kivo Policy Layer.', result.ruleTriggered);
    }
  } else if (amountUsd > ownerBalanceUsd) {
    return refused('Blocked: Insufficient Fiber channel balance.', 'INSUFFICIENT_CHANNEL_BALANCE');
  }

  /*
   * 2) PAYMENT DISPATCH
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

      const settled: SettledPaymentResponse = {
        status: 'settled',
        mode: 'live',
        paymentHash,
        latencyMs: Date.now() - start,
        routingFeeUsd,
      };
      return NextResponse.json(settled, { headers: { 'Cache-Control': 'no-store' } });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Live Fiber payment failed.';
      return failed(message);
    }
  }

  /* Interactive Sandbox fallback — explicitly labelled in every response. */
  const sandbox = await settleSandboxPayment({ amountUsd, payee, keyId });
  const settled: SettledPaymentResponse = {
    status: 'settled',
    mode: 'sandbox',
    paymentHash: sandbox.paymentHash,
    latencyMs: Date.now() - start,
    routingFeeUsd: 0,
  };
  return NextResponse.json(settled, { headers: { 'Cache-Control': 'no-store' } });
}
