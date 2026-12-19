import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST as payPOST } from '@/app/api/fiber/pay/route';
import { resetRateLimits } from '@/lib/rate-limit';
import {
  jsonRequest,
  sessionCookie,
  sessionFixture,
  sessionFromSetCookie,
  TEST_LIVE_TOKEN,
  TEST_SECRET,
} from '@/tests/helpers';

/**
 * End-to-end route test with the real Fiber JSON-RPC client (`rpc.ts`) and a
 * mocked global `fetch`. No RPC helper is mocked here: the assertions are on
 * the HTTP calls that would hit the local fnn nodes.
 */

const URL = 'http://localhost:3000/api/fiber/pay';
const OWNER = 'http://127.0.0.1:8227';
const RECIPIENT = 'http://127.0.0.1:8237';
const LIVE_HASH = '0x' + '9c'.repeat(32);
const INVOICE = 'fibt1liveinvoicefromrecipient0001';

interface RpcCall {
  url: string;
  method: string;
  params: unknown[];
}

type Handler = (call: RpcCall) => unknown;

function rpcOk(result: unknown): Response {
  return new Response(JSON.stringify({ jsonrpc: '2.0', id: 1, result }), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
}

/** Install a fake fetch that routes JSON-RPC calls to `owner` / `recipient` handlers. */
function installFakeRpc(handlers: { owner?: Handler; recipient?: Handler }) {
  const calls: RpcCall[] = [];
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const body = JSON.parse(String(init?.body ?? '{}')) as { method?: string; params?: unknown[] };
    const call: RpcCall = { url, method: String(body.method ?? ''), params: Array.isArray(body.params) ? body.params : [] };
    calls.push(call);
    const handler = url.startsWith(OWNER) ? handlers.owner : url.startsWith(RECIPIENT) ? handlers.recipient : undefined;
    if (!handler) throw new TypeError(`fetch failed: no fake node at ${url}`);
    return rpcOk(handler(call));
  });
  vi.stubGlobal('fetch', fetchMock);
  return { calls, fetchMock };
}

beforeEach(() => {
  vi.stubEnv('KIVO_SESSION_SECRET', TEST_SECRET);
  vi.stubEnv('KIVO_LIVE_API_TOKEN', TEST_LIVE_TOKEN);
  vi.stubEnv('NODE_ENV', 'test');
  vi.stubEnv('FIBER_OWNER_RPC_URL', OWNER);
  vi.stubEnv('FIBER_RECIPIENT_RPC_URL', RECIPIENT);
  vi.stubEnv('FIBER_LIVE_UNITS_PER_USD', '100000000');
  vi.stubEnv('FIBER_LIVE_CURRENCY', 'Fibt');
  delete process.env.FIBER_LIVE_UDT_TYPE_SCRIPT;
  resetRateLimits();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('POST /api/fiber/pay with mocked fetch Fiber RPC', () => {
  it('refuses live dispatch without owner live authorization and never sends new_invoice or send_payment', async () => {
    const { calls } = installFakeRpc({
      owner: (call) => {
        if (call.method === 'node_info') return { version: '0.10.1', pubkey: '02owner' };
        throw new Error(`unexpected owner method ${call.method}`);
      },
      recipient: () => {
        throw new Error('recipient must not be contacted without live authorization');
      },
    });
    const session = sessionFixture({ liveAuthorized: false });
    const res = await payPOST(
      jsonRequest(URL, { amountUsd: 1.5, payee: 'Campus Cafe', keyId: 'key_sam' }, { cookie: sessionCookie(session) }),
    );
    expect(res.status).toBe(403);
    expect(await res.json()).toMatchObject({ code: 'LIVE_AUTH_REQUIRED' });
    expect(calls.map((c) => `${c.url} ${c.method}`)).toEqual([`${OWNER} node_info`]);
    expect(calls.some((c) => c.method === 'new_invoice' || c.method === 'send_payment')).toBe(false);
    expect(res.headers.get('set-cookie')).toBeNull();
  });

  it('refuses an over-cap live spend before probing the node or sending any RPC', async () => {
    const { fetchMock } = installFakeRpc({
      owner: () => ({ version: '0.10.1', pubkey: '02owner' }),
    });
    const session = sessionFixture({ liveAuthorized: true });
    const res = await payPOST(
      jsonRequest(URL, { amountUsd: 12, payee: 'Sneaker Store', keyId: 'key_sam' }, { cookie: sessionCookie(session) }),
    );
    expect(res.status).toBe(403);
    expect(await res.json()).toMatchObject({ ruleTriggered: 'KEY_TAP_LIMIT' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('dispatches an authorized live payment through real JSON-RPC calls: node_info -> new_invoice -> send_payment', async () => {
    const { calls } = installFakeRpc({
      owner: (call) => {
        if (call.method === 'node_info') return { version: '0.10.1', pubkey: '02owner' };
        if (call.method === 'send_payment') return { payment_hash: LIVE_HASH, status: 'Success', fee: '0x0' };
        throw new Error(`unexpected owner method ${call.method}`);
      },
      recipient: (call) => {
        if (call.method === 'new_invoice') return { invoice_address: INVOICE };
        throw new Error(`unexpected recipient method ${call.method}`);
      },
    });
    const session = sessionFixture({ liveAuthorized: true });
    const res = await payPOST(
      jsonRequest(
        URL,
        { amountUsd: 1.5, payee: 'Campus Cafe', keyId: 'key_sam', memo: 'Lunch' },
        { cookie: sessionCookie(session) },
      ),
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
    expect(calls.map((c) => `${c.url} ${c.method}`)).toEqual([
      `${OWNER} node_info`,
      `${RECIPIENT} new_invoice`,
      `${OWNER} send_payment`,
    ]);
    const invoiceParams = calls[1].params[0] as Record<string, unknown>;
    expect(invoiceParams).toMatchObject({
      amount: '0x8f0d180', // 1.50 * 100000000 units
      currency: 'Fibt',
      description: 'Kivo · Campus Cafe · Lunch',
    });
    expect(invoiceParams).not.toHaveProperty('udt_type_script');
    expect(calls[2].params).toEqual([{ invoice: INVOICE }]);
    // The payee is a policy label + invoice description; the only recipient is the configured node.
    expect(calls[1].url).toBe(RECIPIENT);
    const updated = sessionFromSetCookie(res);
    expect(updated?.keys[0].spentInPeriodUsd).toBe(3);
    expect(updated?.balanceUsd).toBe(43.5);
    expect(updated?.liveAuthorized).toBe(true);
  });

  it('returns 502 when send_payment fails at the network layer and never falls back to sandbox settled', async () => {
    const { calls } = installFakeRpc({
      owner: (call) => {
        if (call.method === 'node_info') return { version: '0.10.1', pubkey: '02owner' };
        if (call.method === 'send_payment') throw new TypeError('fetch failed');
        throw new Error(`unexpected owner method ${call.method}`);
      },
      recipient: (call) => {
        if (call.method === 'new_invoice') return { invoice_address: INVOICE };
        throw new Error(`unexpected recipient method ${call.method}`);
      },
    });
    const session = sessionFixture({ liveAuthorized: true });
    const res = await payPOST(
      jsonRequest(URL, { amountUsd: 1.5, payee: 'Campus Cafe', keyId: 'key_sam' }, { cookie: sessionCookie(session) }),
    );
    expect(res.status).toBe(502);
    const body = await res.json();
    expect(body).toMatchObject({ status: 'failed' });
    expect(body.mode).toBeUndefined();
    expect(res.headers.get('set-cookie')).toBeNull();
    expect(calls.map((c) => c.method)).toEqual(['node_info', 'new_invoice', 'send_payment']);
  });

  it('returns 502 when the RPC node answers with a JSON-RPC error, never a sandbox receipt', async () => {
    installFakeRpc({
      owner: (call) => {
        if (call.method === 'node_info') return { version: '0.10.1', pubkey: '02owner' };
        throw new Error(`unexpected owner method ${call.method}`);
      },
      recipient: (call) => {
        if (call.method === 'new_invoice') throw new Error(`unexpected recipient method ${call.method}`);
        return {};
      },
    });
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const body = JSON.parse(String(init?.body ?? '{}')) as { method?: string };
        if (url.startsWith(OWNER) && body.method === 'node_info') {
          return rpcOk({ version: '0.10.1', pubkey: '02owner' });
        }
        if (url.startsWith(RECIPIENT) && body.method === 'new_invoice') {
          return new Response(JSON.stringify({ jsonrpc: '2.0', id: 1, error: { code: -1, message: 'no channel with enough balance' } }), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          });
        }
        throw new TypeError(`unexpected call ${url} ${body.method}`);
      }),
    );
    const res = await payPOST(
      jsonRequest(URL, { amountUsd: 1.5, payee: 'Campus Cafe', keyId: 'key_sam' }, { cookie: sessionCookie(sessionFixture({ liveAuthorized: true })) }),
    );
    expect(res.status).toBe(502);
    const body = await res.json();
    expect(body).toMatchObject({ status: 'failed', error: 'no channel with enough balance' });
    expect(res.headers.get('set-cookie')).toBeNull();
  });

  it('settles in the labelled sandbox when no node answers, even for a non-live session (judge path stays frictionless)', async () => {
    const { calls } = installFakeRpc({
      owner: () => {
        throw new TypeError('fetch failed');
      },
    });
    const session = sessionFixture({ liveAuthorized: false });
    const res = await payPOST(
      jsonRequest(URL, { amountUsd: 1.5, payee: 'Campus Cafe', keyId: 'key_sam' }, { cookie: sessionCookie(session) }),
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toMatchObject({ status: 'settled', mode: 'sandbox', routingFeeUsd: 0, recipientMode: 'single_configured_demo_node' });
    expect(calls.map((c) => `${c.url} ${c.method}`)).toEqual([`${OWNER} node_info`]);
    const updated = sessionFromSetCookie(res);
    expect(updated?.keys[0].spentInPeriodUsd).toBe(3);
    expect(updated?.liveAuthorized).toBe(false);
  });
});
