import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/fiber/rpc', async (importOriginal) => {
  const actual = (await importOriginal()) as typeof import('@/lib/fiber/rpc');
  return {
    ...actual,
    nodeInfo: vi.fn(),
    newInvoice: vi.fn(),
    getInvoiceStatus: vi.fn(),
  };
});

import { POST as invoicePOST } from '@/app/api/fiber/invoice/route';
import { GET as receiveGET, POST as receivePOST } from '@/app/api/fiber/receive/route';
import { getInvoiceStatus, newInvoice, nodeInfo } from '@/lib/fiber/rpc';
import { resetRateLimits } from '@/lib/rate-limit';
import {
  getRequest,
  jsonRequest,
  sessionCookie,
  sessionFixture,
  TEST_LIVE_TOKEN,
  TEST_SECRET,
} from '@/tests/helpers';

const INVOICE_URL = 'http://localhost:3000/api/fiber/invoice';
const RECEIVE_URL = 'http://localhost:3000/api/fiber/receive';
const RECEIVE_HASH = '0x' + 'ef'.repeat(32);
const INVOICE_ADDRESS = 'fibt1recipientinvoice0001';

beforeEach(() => {
  vi.stubEnv('KIVO_SESSION_SECRET', TEST_SECRET);
  vi.stubEnv('KIVO_LIVE_API_TOKEN', TEST_LIVE_TOKEN);
  vi.stubEnv('NODE_ENV', 'test');
  vi.stubEnv('FIBER_OWNER_RPC_URL', 'http://127.0.0.1:8227');
  vi.stubEnv('FIBER_RECIPIENT_RPC_URL', 'http://127.0.0.1:8237');
  vi.stubEnv('FIBER_LIVE_UNITS_PER_USD', '100000000');
  vi.stubEnv('FIBER_LIVE_CURRENCY', 'Fibt');
  delete process.env.FIBER_LIVE_UDT_TYPE_SCRIPT;
  resetRateLimits();
  vi.mocked(nodeInfo).mockReset();
  vi.mocked(newInvoice).mockReset();
  vi.mocked(getInvoiceStatus).mockReset();
  // Default: recipient fnn node is not running, so sandbox behaviour applies.
  vi.mocked(nodeInfo).mockRejectedValue(new Error('connect ECONNREFUSED 127.0.0.1:8237'));
});

afterEach(() => {
  vi.unstubAllEnvs();
});

function liveSession() {
  return sessionFixture({ liveAuthorized: true });
}

function sandboxSession() {
  return sessionFixture({ liveAuthorized: false });
}

describe('POST /api/fiber/invoice: live invoices are owner-authorized, sandbox invoices are labelled', () => {
  it('returns a clearly-labelled sandbox invoice when the recipient node is unreachable (no session needed)', async () => {
    const res = await invoicePOST(jsonRequest(INVOICE_URL, { amountUsd: 12.5, description: 'Kivo request - Ada' }));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toMatchObject({ mode: 'sandbox', sandbox: true, amountUsd: 12.5, description: 'Kivo request - Ada' });
    expect(body.invoice).toMatch(/^fibt1sandbox/i);
    expect(body.note).toMatch(/sandbox/i);
    expect(newInvoice).not.toHaveBeenCalled();
  });

  it('defaults a bad amount to $10 and clamps oversized descriptions', async () => {
    const res = await invoicePOST(jsonRequest(INVOICE_URL, { amountUsd: -4, description: 'x'.repeat(300) }));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.amountUsd).toBe(10);
    expect(body.description).toHaveLength(120);
  });

  it('refuses live invoice creation without a session (401) or without owner live authorization (403), calling no newInvoice', async () => {
    vi.mocked(nodeInfo).mockResolvedValue({ version: '0.10.1', pubkey: '02recipient' });
    vi.mocked(newInvoice).mockResolvedValue({ invoice_address: INVOICE_ADDRESS });

    const anon = await invoicePOST(jsonRequest(INVOICE_URL, { amountUsd: 5, description: 'Kivo request' }));
    expect(anon.status).toBe(401);
    expect(await anon.json()).toMatchObject({ code: 'SESSION_REQUIRED' });

    const sandboxOnly = await invoicePOST(
      jsonRequest(INVOICE_URL, { amountUsd: 5, description: 'Kivo request' }, { cookie: sessionCookie(sandboxSession()) }),
    );
    expect(sandboxOnly.status).toBe(403);
    expect(await sandboxOnly.json()).toMatchObject({ code: 'LIVE_AUTH_REQUIRED' });
    expect(newInvoice).not.toHaveBeenCalled();
  });

  it('creates a live invoice on the recipient node for a live-authorized session', async () => {
    vi.mocked(nodeInfo).mockResolvedValue({ version: '0.10.1', pubkey: '02recipient' });
    vi.mocked(newInvoice).mockResolvedValue({ invoice_address: INVOICE_ADDRESS });
    const res = await invoicePOST(
      jsonRequest(INVOICE_URL, { amountUsd: 5, description: 'Kivo request' }, { cookie: sessionCookie(liveSession()) }),
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      mode: 'live',
      invoice: INVOICE_ADDRESS,
      amountUsd: 5,
      description: 'Kivo request',
      sandbox: false,
    });
    expect(nodeInfo).toHaveBeenCalledWith('http://127.0.0.1:8237', 1500);
    expect(newInvoice).toHaveBeenCalledTimes(1);
    expect(newInvoice).toHaveBeenCalledWith(
      'http://127.0.0.1:8237',
      { amountUnits: BigInt(500000000), description: 'Kivo request', expirySeconds: 900, currency: 'Fibt', udtTypeScript: null },
      2000,
    );
  });

  it('labels a sandbox fallback honestly when newInvoice fails after the probe', async () => {
    vi.mocked(nodeInfo).mockResolvedValue({ version: '0.10.1', pubkey: '02recipient' });
    vi.mocked(newInvoice).mockRejectedValue(new Error('invoice amount below minimum'));
    const res = await invoicePOST(
      jsonRequest(INVOICE_URL, { amountUsd: 5, description: 'Kivo request' }, { cookie: sessionCookie(liveSession()) }),
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toMatchObject({ mode: 'sandbox', sandbox: true });
    expect(body.note).toContain('invoice amount below minimum');
  });

  it('fails closed with 503 when the recipient node is reachable in production without a session secret', async () => {
    vi.mocked(nodeInfo).mockResolvedValue({ version: '0.10.1', pubkey: '02recipient' });
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('KIVO_SESSION_SECRET', '');
    const res = await invoicePOST(jsonRequest(INVOICE_URL, { amountUsd: 5, description: 'Kivo request' }));
    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ code: 'SESSION_SECRET_MISSING' });
    expect(newInvoice).not.toHaveBeenCalled();
  });
});

describe('POST /api/fiber/receive: live receive invoices require owner live authorization', () => {
  function receiveBody(overrides: Record<string, unknown> = {}) {
    return { amountUsd: 20, description: 'Top up', ...overrides };
  }

  it('rejects an anonymous caller with 401 before any RPC call', async () => {
    const res = await receivePOST(jsonRequest(RECEIVE_URL, receiveBody()));
    expect(res.status).toBe(401);
    expect(await res.json()).toMatchObject({ code: 'SESSION_REQUIRED' });
    expect(nodeInfo).not.toHaveBeenCalled();
    expect(newInvoice).not.toHaveBeenCalled();
  });

  it('rejects a session that is not live-authorized with 403 and makes no RPC call', async () => {
    const res = await receivePOST(
      jsonRequest(RECEIVE_URL, receiveBody(), { cookie: sessionCookie(sandboxSession()) }),
    );
    expect(res.status).toBe(403);
    expect(await res.json()).toMatchObject({ code: 'LIVE_AUTH_REQUIRED' });
    expect(nodeInfo).not.toHaveBeenCalled();
    expect(newInvoice).not.toHaveBeenCalled();
  });

  it.each([
    [{ amountUsd: 0 }, 400],
    [{ amountUsd: -3 }, 400],
    [{ amountUsd: 'abc' }, 400],
    [{ amountUsd: 10000.01 }, 400],
  ])('validates the amount before auth/RPC: %j -> %i', async (override, status) => {
    const res = await receivePOST(
      jsonRequest(RECEIVE_URL, receiveBody(override), { cookie: sessionCookie(liveSession()) }),
    );
    expect(res.status).toBe(status);
    expect(newInvoice).not.toHaveBeenCalled();
  });

  it('creates a live invoice on the recipient node for a live-authorized session', async () => {
    vi.mocked(nodeInfo).mockResolvedValue({ version: '0.10.1', pubkey: '02recipient' });
    vi.mocked(newInvoice).mockResolvedValue({ invoice_address: INVOICE_ADDRESS, paymentHash: RECEIVE_HASH });
    const res = await receivePOST(
      jsonRequest(RECEIVE_URL, receiveBody(), { cookie: sessionCookie(liveSession()) }),
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toMatchObject({
      mode: 'live',
      invoice: INVOICE_ADDRESS,
      paymentHash: RECEIVE_HASH,
      amountUsd: 20,
      description: 'Top up',
      expirySeconds: 900,
    });
    expect(Number.isFinite(Date.parse(body.expiresAt))).toBe(true);
    expect(nodeInfo).toHaveBeenCalledWith('http://127.0.0.1:8237', 1500);
    expect(newInvoice).toHaveBeenCalledWith(
      'http://127.0.0.1:8237',
      { amountUnits: BigInt(2000000000), description: 'Top up', expirySeconds: 900, currency: 'Fibt', udtTypeScript: null },
      2500,
    );
  });

  it('defaults the description and rounds the amount to cents', async () => {
    vi.mocked(nodeInfo).mockResolvedValue({ version: '0.10.1', pubkey: '02recipient' });
    vi.mocked(newInvoice).mockResolvedValue({ invoice_address: INVOICE_ADDRESS, paymentHash: RECEIVE_HASH });
    const res = await receivePOST(
      jsonRequest(RECEIVE_URL, { amountUsd: 1.239 }, { cookie: sessionCookie(liveSession()) }),
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.amountUsd).toBe(1.24);
    expect(body.description).toBe('Kivo receive · Fiber wallet');
  });

  it('returns 503 when the recipient node is unreachable for a live-authorized session (never a fake invoice)', async () => {
    const res = await receivePOST(
      jsonRequest(RECEIVE_URL, receiveBody(), { cookie: sessionCookie(liveSession()) }),
    );
    expect(res.status).toBe(503);
    const body = await res.json();
    expect(body.error).toMatch(/recipient node/i);
    expect(newInvoice).not.toHaveBeenCalled();
  });

  it('fails closed with 503 in production without a session secret', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('KIVO_SESSION_SECRET', '');
    const res = await receivePOST(jsonRequest(RECEIVE_URL, receiveBody()));
    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ code: 'SESSION_SECRET_MISSING' });
  });
});

describe('GET /api/fiber/receive: invoice status polling', () => {
  function pollUrl(hash = RECEIVE_HASH) {
    return `${RECEIVE_URL}?paymentHash=${hash}`;
  }

  it.each(['', 'not-a-hash', '0x1234', '0x' + 'zz'.repeat(32)])('rejects an invalid payment hash %j with 400', async (hash) => {
    const res = await receiveGET(getRequest(pollUrl(hash)));
    expect(res.status).toBe(400);
    expect(getInvoiceStatus).not.toHaveBeenCalled();
  });

  it('requires a live-authorized session before touching the recipient node', async () => {
    const anon = await receiveGET(getRequest(pollUrl()));
    expect(anon.status).toBe(401);
    const sandboxOnly = await receiveGET(getRequest(pollUrl(), { cookie: sessionCookie(sandboxSession()) }));
    expect(sandboxOnly.status).toBe(403);
    expect(getInvoiceStatus).not.toHaveBeenCalled();
  });

  it('reports paid status from the recipient node', async () => {
    vi.mocked(getInvoiceStatus).mockResolvedValue({ status: 'Paid' });
    const res = await receiveGET(getRequest(pollUrl(), { cookie: sessionCookie(liveSession()) }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ mode: 'live', status: 'Paid', paid: true });
    expect(getInvoiceStatus).toHaveBeenCalledWith('http://127.0.0.1:8237', RECEIVE_HASH, 2000);
  });

  it('reports unpaid status as not paid', async () => {
    vi.mocked(getInvoiceStatus).mockResolvedValue({ status: 'InvoiceCreated' });
    const res = await receiveGET(getRequest(pollUrl(), { cookie: sessionCookie(liveSession()) }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ mode: 'live', status: 'InvoiceCreated', paid: false });
  });

  it('returns 502 when the recipient node cannot be reached', async () => {
    vi.mocked(getInvoiceStatus).mockRejectedValue(new Error('connect ECONNREFUSED'));
    const res = await receiveGET(getRequest(pollUrl(), { cookie: sessionCookie(liveSession()) }));
    expect(res.status).toBe(502);
    expect((await res.json()).error).toMatch(/recipient node/i);
  });
});
