#!/usr/bin/env node
/**
 * Hosted production evidence for Kivo (https://kivo-ashen.vercel.app).
 *
 * Sends real HTTP requests to the deployed site (never a local server) and
 * asserts the hosted demo stays in Interactive Sandbox with the server-side
 * policy session enforced. No secrets are stored or printed: each run opens
 * fresh anonymous sandbox sessions and only prints cookie flags.
 *
 *   node scripts/hosted-evidence.mjs --check all --write-receipts
 *   node scripts/hosted-evidence.mjs --check in-cap
 *
 * Options:
 *   --check <landing|status|session|no-session|in-cap|over-cap|tamper|invalid-expiry|preservation|all>
 *   --write-receipts   write evidence/receipts/hosted/hosted-<check>.txt
 *   --base <url>       override the hosted base URL (or HOSTED_BASE env)
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const RECEIPTS_DIR = path.join(ROOT, 'evidence', 'receipts', 'hosted');
const DEFAULT_BASE = process.env.HOSTED_BASE || 'https://kivo-ashen.vercel.app';

const OWNER_SNAPSHOT = {
  walletId: 'wallet_hosted_evidence_0001',
  ownerName: 'Hosted evidence wallet',
  balanceUsd: 45,
  rules: {
    globalMaxPerTapUsd: 50,
    defaultWeeklyAllowanceUsd: 30,
    requirePasskeyAboveUsd: 25,
    panicFreezeAll: false,
    restrictToAllowlist: true,
    allowedPayees: ['Campus Cafe', 'Bookshop', 'Transit'],
  },
  keys: [
    {
      id: 'key_sam',
      kind: 'allowance',
      label: 'Sam (Uni Brother)',
      period: 'weekly',
      periodLimitUsd: 30,
      spentInPeriodUsd: 1.5,
      maxPerTapUsd: 10,
      expiresAt: '2027-12-31T23:59:59.000Z',
      frozen: false,
      keyFingerprint: 'kivo_key_hosted01',
      createdAt: '2026-12-15T00:00:00.000Z',
    },
  ],
};

function parseArgs(argv) {
  const args = { check: 'all', writeReceipts: false, base: DEFAULT_BASE };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--check') {
      args.check = argv[i + 1] ?? 'all';
      i += 1;
    } else if (arg.startsWith('--check=')) {
      args.check = arg.slice('--check='.length);
    } else if (arg === '--write-receipts') {
      args.writeReceipts = true;
    } else if (arg === '--base') {
      args.base = argv[i + 1] ?? DEFAULT_BASE;
      i += 1;
    } else if (arg.startsWith('--base=')) {
      args.base = arg.slice('--base='.length);
    } else if (arg === '--help' || arg === '-h') {
      args.help = true;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  return { ...args, base: args.base.replace(/\/+$/, '') };
}

function assert(condition, message) {
  if (!condition) throw new Error(`Assertion failed: ${message}`);
}

function extractCookie(res) {
  const raw = res.headers.get('set-cookie') ?? '';
  const match = /kivo_session=([^;]+)/.exec(raw);
  return match ? `kivo_session=${match[1]}` : '';
}

function cookieFlags(raw) {
  return ['HttpOnly', 'SameSite=Lax', 'Path=/', 'Secure', 'Max-Age=43200']
    .filter((flag) => raw.includes(flag))
    .join('; ');
}

function makeClient(base) {
  async function request(method, route, { body, cookie } = {}) {
    const headers = {};
    if (body !== undefined) headers['content-type'] = 'application/json';
    if (cookie) headers.cookie = cookie;
    const res = await fetch(`${base}${route}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      redirect: 'follow',
      signal: AbortSignal.timeout(25_000),
    });
    const text = await res.text();
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = text;
    }
    return {
      res,
      body: parsed,
      text,
      cookie: extractCookie(res),
      setCookie: res.headers.get('set-cookie') ?? '',
    };
  }
  return {
    get: (route, opts) => request('GET', route, opts),
    post: (route, body, opts = {}) => request('POST', route, { ...opts, body }),
  };
}

function freshSnapshot(overrides = {}) {
  return JSON.parse(JSON.stringify({ ...OWNER_SNAPSHOT, ...overrides }));
}

async function bootstrap(client, overrides = {}) {
  const r = await client.post('/api/wallet/session', freshSnapshot(overrides));
  assert(r.res.status === 200, `session bootstrap expected 200, got ${r.res.status}: ${JSON.stringify(r.body)}`);
  assert(r.cookie, 'session bootstrap did not set kivo_session cookie');
  return r;
}

async function readSession(client, cookie) {
  const r = await client.get('/api/wallet/session', { cookie });
  assert(r.res.status === 200, `GET session expected 200, got ${r.res.status}: ${JSON.stringify(r.body)}`);
  return r.body.session;
}

function safeHeaders(res) {
  const out = {};
  for (const name of ['content-type', 'cache-control', 'server', 'x-vercel-id', 'x-matched-path']) {
    const value = res.headers.get(name);
    if (value) out[name] = value;
  }
  const raw = res.headers.get('set-cookie') ?? '';
  if (raw) out['set-cookie'] = raw.replace(/kivo_session=[^;]+/, 'kivo_session=<sealed>');
  return out;
}

function sessionSummary(session) {
  return {
    walletId: session.walletId,
    ownerName: session.ownerName,
    balanceUsd: session.balanceUsd,
    liveAuthorized: session.liveAuthorized,
    expiresAt: session.expiresAt,
    rules: session.rules,
    keys: session.keys.map((k) => ({
      id: k.id,
      kind: k.kind,
      label: k.label,
      period: k.period,
      periodLimitUsd: k.periodLimitUsd,
      spentInPeriodUsd: k.spentInPeriodUsd,
      maxPerTapUsd: k.maxPerTapUsd,
      expiresAt: k.expiresAt,
      frozen: k.frozen,
    })),
  };
}

const CHECKS = {
  async landing(client, lines, ctx) {
    const r = await client.get('/');
    lines.push(`GET ${ctx.base}/ -> HTTP ${r.res.status}`);
    lines.push(`Response headers: ${JSON.stringify(safeHeaders(r.res))}`);
    assert(r.res.status === 200, 'landing should return 200');
    const html = r.text;
    const description = /<meta name="description" content="([^"]*)"/.exec(html)?.[1] ?? '';
    const ogDescription = /<meta property="og:description" content="([^"]*)"/.exec(html)?.[1] ?? '';
    lines.push(`<title>: ${/<title>([^<]*)<\/title>/.exec(html)?.[1] ?? ''}`);
    lines.push(`meta description: ${description}`);
    lines.push(`meta og:description: ${ogDescription}`);
    lines.push(`body bytes: ${Buffer.byteLength(html, 'utf8')} (landing UI is client-rendered; visible copy is asserted by scripts/hosted-browser-check.mjs, see hosted-playwright.txt)`);
    assert(description.includes('The hosted demo runs in Interactive Sandbox'), 'meta description should name Interactive Sandbox');
    assert(ogDescription.includes('The hosted demo runs in Interactive Sandbox'), 'og:description should name Interactive Sandbox');
    assert(description.includes('Test Dollars only, no real money'), 'meta description should say Test Dollars only');
    const forbidden = ['Kivo settles on Fiber Testnet', 'Only you can move your money', 'Limits that hold', '0x3f7a9c2e'];
    for (const s of forbidden) assert(!html.includes(s), `landing shell still contains old string: ${s}`);
    lines.push('Absent from shell/meta: "Kivo settles on Fiber Testnet", "Only you can move your money", "Limits that hold", "0x3f7a9c2e"');
    lines.push('PASS: hosted landing returns 200 with updated metadata naming Interactive Sandbox and Test Dollars only (visible copy checked in the browser run).');
  },

  async status(client, lines, ctx) {
    const r = await client.get('/api/fiber/status');
    lines.push(`GET ${ctx.base}/api/fiber/status -> HTTP ${r.res.status}`);
    lines.push(`Response headers: ${JSON.stringify(safeHeaders(r.res))}`);
    lines.push(JSON.stringify(r.body, null, 2));
    assert(r.res.status === 200, 'status should return 200');
    assert(r.body.mode === 'sandbox', `hosted status mode should be sandbox, got ${r.body.mode}`);
    assert(r.body.owner?.reachable === false && r.body.recipient?.reachable === false, 'both local Fiber RPCs should be unreachable from Vercel');
    lines.push('PASS: hosted /api/fiber/status reports mode "sandbox" with both Fiber nodes unreachable.');
  },

  async session(client, lines, ctx) {
    const r = await bootstrap(client);
    lines.push(`POST ${ctx.base}/api/wallet/session -> HTTP ${r.res.status}`);
    lines.push(`Set-Cookie: kivo_session=<sealed>; flags: ${cookieFlags(r.setCookie)}`);
    lines.push(JSON.stringify({ ok: r.body.ok, session: sessionSummary(r.body.session) }, null, 2));
    assert(cookieFlags(r.setCookie) === 'HttpOnly; SameSite=Lax; Path=/; Secure; Max-Age=43200', `unexpected cookie flags: ${cookieFlags(r.setCookie)}`);
    assert(r.body.session.liveAuthorized === false, 'hosted session must not be live-authorized');
    assert(r.body.session.balanceUsd === 45 && r.body.session.keys[0].spentInPeriodUsd === 1.5, 'hosted session should keep the sanitised snapshot');
    lines.push('PASS: hosted POST /api/wallet/session issues an opaque HttpOnly; SameSite=Lax; Secure cookie; liveAuthorized=false.');
  },

  async 'no-session'(client, lines, ctx) {
    const intent = await client.post('/api/fiber/pay', { amountUsd: 1.5, payee: 'Campus Cafe', keyId: 'key_sam' });
    lines.push(`POST ${ctx.base}/api/fiber/pay (intent only, no cookie) -> HTTP ${intent.res.status}`);
    lines.push(JSON.stringify(intent.body, null, 2));
    assert(intent.res.status === 401, `no-session pay expected 401, got ${intent.res.status}`);
    assert(intent.body.code === 'SESSION_REQUIRED', 'expected SESSION_REQUIRED');
    assert(!intent.cookie, '401 must not set a session cookie');

    const bypass = await client.post('/api/fiber/pay', { amountUsd: 49999, payee: 'anyone', ownerBalanceUsd: 50000 });
    lines.push(`POST ${ctx.base}/api/fiber/pay (old unauthenticated bypass body, no cookie) -> HTTP ${bypass.res.status}`);
    lines.push(JSON.stringify(bypass.body, null, 2));
    assert(bypass.res.status === 400 && bypass.body.code === 'POLICY_STATE_NOT_ACCEPTED', 'policy fields without session should be 400 POLICY_STATE_NOT_ACCEPTED');
    assert(!bypass.cookie, '400 must not set a session cookie');
    lines.push('PASS: hosted pay rejects unauthenticated requests (401 SESSION_REQUIRED; old bypass body 400 POLICY_STATE_NOT_ACCEPTED).');
  },

  async 'in-cap'(client, lines, ctx) {
    const boot = await bootstrap(client);
    lines.push(`POST ${ctx.base}/api/wallet/session -> HTTP ${boot.res.status}; cookie flags: ${cookieFlags(boot.setCookie)}`);
    const before = await readSession(client, boot.cookie);
    lines.push(`Session before: ${JSON.stringify({ balanceUsd: before.balanceUsd, spentInPeriodUsd: before.keys[0].spentInPeriodUsd })}`);

    const pay = await client.post(
      '/api/fiber/pay',
      { amountUsd: 1.5, payee: 'Campus Cafe', memo: 'Hosted evidence lunch', keyId: 'key_sam' },
      { cookie: boot.cookie },
    );
    lines.push(`POST ${ctx.base}/api/fiber/pay body: {"amountUsd":1.5,"payee":"Campus Cafe","memo":"Hosted evidence lunch","keyId":"key_sam"}`);
    lines.push(`-> HTTP ${pay.res.status}`);
    lines.push(JSON.stringify(pay.body, null, 2));
    lines.push(`Response Set-Cookie re-seals session: ${cookieFlags(pay.setCookie)}`);
    assert(pay.res.status === 200, `in-cap hosted spend expected 200, got ${pay.res.status}`);
    assert(pay.body.status === 'settled' && pay.body.mode === 'sandbox', 'hosted spend should settle in sandbox');
    assert(pay.body.recipientMode === 'single_configured_demo_node', 'expected recipientMode single_configured_demo_node');
    assert(/^0x[0-9a-f]{64}$/i.test(String(pay.body.paymentHash)), 'expected a 64-hex sandbox payment hash');
    assert(pay.body.routingFeeUsd === 0 && Number.isFinite(pay.body.latencyMs), 'expected measured latency and 0 fee');
    assert(cookieFlags(pay.setCookie).includes('Secure'), 're-sealed cookie should be Secure');
    assert(pay.cookie, 'settled response should re-issue the session cookie');

    const after = await readSession(client, pay.cookie);
    lines.push(`Session after: ${JSON.stringify({ balanceUsd: after.balanceUsd, spentInPeriodUsd: after.keys[0].spentInPeriodUsd })}`);
    assert(after.keys[0].spentInPeriodUsd === 3, 'server spent total should move 1.50 -> 3.00');
    assert(after.balanceUsd === 43.5, 'server balance should move 45.00 -> 43.50');
    lines.push('PASS: hosted $1.50 in-cap spend settles in Interactive Sandbox and server-side spent (1.50 -> 3.00) and balance (45.00 -> 43.50) update.');
  },

  async 'over-cap'(client, lines, ctx) {
    const boot = await bootstrap(client);
    const pay = await client.post(
      '/api/fiber/pay',
      { amountUsd: 12, payee: 'Sneaker Store', keyId: 'key_sam' },
      { cookie: boot.cookie },
    );
    lines.push(`POST ${ctx.base}/api/fiber/pay body: {"amountUsd":12,"payee":"Sneaker Store","keyId":"key_sam"} (key max per tap $10.00)`);
    lines.push(`-> HTTP ${pay.res.status}`);
    lines.push(JSON.stringify(pay.body, null, 2));
    assert(pay.res.status === 403, `over-cap hosted spend expected 403, got ${pay.res.status}`);
    assert(pay.body.status === 'refused' && pay.body.ruleTriggered === 'KEY_TAP_LIMIT', 'expected refused KEY_TAP_LIMIT');
    assert(!pay.cookie, 'refused spend must not re-issue the session cookie');
    const after = await readSession(client, boot.cookie);
    lines.push(`Session after refusal: ${JSON.stringify({ balanceUsd: after.balanceUsd, spentInPeriodUsd: after.keys[0].spentInPeriodUsd })}`);
    assert(after.keys[0].spentInPeriodUsd === 1.5 && after.balanceUsd === 45, 'refused spend must not change server spent or balance');
    lines.push('PASS: hosted $12.00 over-cap spend returns 403 KEY_TAP_LIMIT; session spent (1.50) and balance (45) unchanged; no cookie re-issued.');
  },

  async tamper(client, lines, ctx) {
    const boot = await bootstrap(client);
    const first = await client.post('/api/fiber/pay', { amountUsd: 12, payee: 'Sneaker Store', keyId: 'key_sam' }, { cookie: boot.cookie });
    lines.push(`Step 1: honest over-cap request -> HTTP ${first.res.status} ${JSON.stringify(first.body)}`);
    assert(first.res.status === 403 && first.body.ruleTriggered === 'KEY_TAP_LIMIT', 'honest $12 request should be refused');

    const tampered = await client.post(
      '/api/fiber/pay',
      {
        amountUsd: 12,
        payee: 'Sneaker Store',
        keyId: 'key_sam',
        key: {
          id: 'key_sam',
          kind: 'allowance',
          label: 'Sam (Uni Brother)',
          period: 'weekly',
          periodLimitUsd: 1000,
          spentInPeriodUsd: 0,
          maxPerTapUsd: 1000,
          expiresAt: '2027-12-31T23:59:59.000Z',
          frozen: false,
        },
        rules: { globalMaxPerTapUsd: 1000, restrictToAllowlist: false, panicFreezeAll: false },
        ownerBalanceUsd: 100000,
      },
      { cookie: boot.cookie },
    );
    lines.push(`Step 2: tampered body (adds key.maxPerTapUsd=1000, rules.globalMaxPerTapUsd=1000, ownerBalanceUsd=100000) -> HTTP ${tampered.res.status}`);
    lines.push(JSON.stringify(tampered.body, null, 2));
    assert(tampered.res.status === 400, `tampered body expected 400, got ${tampered.res.status}`);
    assert(tampered.body.code === 'POLICY_STATE_NOT_ACCEPTED' && tampered.body.field === 'key', 'expected 400 POLICY_STATE_NOT_ACCEPTED field=key');
    assert(!tampered.cookie, 'tampered request must not set a cookie');

    const again = await client.post('/api/fiber/pay', { amountUsd: 12, payee: 'Sneaker Store', keyId: 'key_sam' }, { cookie: boot.cookie });
    lines.push(`Step 3: honest over-cap request again -> HTTP ${again.res.status} ${JSON.stringify(again.body)}`);
    assert(again.res.status === 403 && again.body.ruleTriggered === 'KEY_TAP_LIMIT', 'over-cap request must still be refused after tamper attempt');
    const after = await readSession(client, boot.cookie);
    lines.push(`Session after attempts: ${JSON.stringify({ balanceUsd: after.balanceUsd, spentInPeriodUsd: after.keys[0].spentInPeriodUsd })}`);
    assert(after.keys[0].spentInPeriodUsd === 1.5 && after.balanceUsd === 45, 'session must be unchanged');
    lines.push('PASS: hosted pay rejects tampered policy fields with 400 POLICY_STATE_NOT_ACCEPTED; refusal still holds; $0.00 moved.');
  },

  async 'invalid-expiry'(client, lines, ctx) {
    const boot = await bootstrap(client);
    const pay = await client.post(
      '/api/fiber/pay',
      { amountUsd: 1.5, payee: 'Campus Cafe', keyId: 'key_sam', expiresAt: 'not-a-date' },
      { cookie: boot.cookie },
    );
    lines.push(`POST ${ctx.base}/api/fiber/pay with expiresAt "not-a-date" in body -> HTTP ${pay.res.status}`);
    lines.push(JSON.stringify(pay.body, null, 2));
    assert(pay.res.status === 400 && pay.body.code === 'POLICY_STATE_NOT_ACCEPTED' && pay.body.field === 'expiresAt', 'expiresAt in pay body must be rejected');
    assert(!pay.cookie, 'rejected pay request must not re-issue cookie');
    const after = await readSession(client, boot.cookie);
    assert(after.keys[0].spentInPeriodUsd === 1.5 && after.balanceUsd === 45, 'rejected expiry request must not move the session');

    const badSnapshot = freshSnapshot();
    badSnapshot.keys[0].expiresAt = 'not-a-date';
    const bootBad = await client.post('/api/wallet/session', badSnapshot);
    lines.push(`POST ${ctx.base}/api/wallet/session with keys[0].expiresAt "not-a-date" -> HTTP ${bootBad.res.status}`);
    lines.push(JSON.stringify(bootBad.body, null, 2));
    assert(bootBad.res.status === 400 && bootBad.body.field === 'keys[0].expiresAt', 'session snapshot bad expiry must be rejected with 400 field keys[0].expiresAt');
    assert(!bootBad.cookie, 'rejected snapshot must not set a cookie');
    lines.push('PASS: hosted pay rejects expiresAt in a payment body (400 POLICY_STATE_NOT_ACCEPTED) and session sync rejects an invalid key expiry (400 INVALID_POLICY_SNAPSHOT); no settlement.');
  },

  async preservation(client, lines, ctx) {
    const boot = await bootstrap(client);
    const pay = await client.post('/api/fiber/pay', { amountUsd: 1.5, payee: 'Campus Cafe', keyId: 'key_sam' }, { cookie: boot.cookie });
    assert(pay.res.status === 200, 'in-cap spend should settle');
    lines.push(`Settled $1.50: HTTP ${pay.res.status} ${JSON.stringify(pay.body)}`);
    const mid = await readSession(client, pay.cookie);
    lines.push(`Session after spend: ${JSON.stringify({ walletId: mid.walletId, spentInPeriodUsd: mid.keys[0].spentInPeriodUsd, balanceUsd: mid.balanceUsd })}`);
    assert(mid.keys[0].spentInPeriodUsd === 3 && mid.balanceUsd === 43.5, 'expected spent 3 and balance 43.5 after spend');

    const reset = freshSnapshot({ walletId: mid.walletId, balanceUsd: 45 });
    reset.keys[0].spentInPeriodUsd = 0;
    const sync = await client.post('/api/wallet/session', reset, { cookie: pay.cookie });
    lines.push(`POST ${ctx.base}/api/wallet/session for same wallet with client spentInPeriodUsd 0 and balanceUsd 45 -> HTTP ${sync.res.status}`);
    lines.push(JSON.stringify({ ok: sync.body.ok, session: sessionSummary(sync.body.session) }, null, 2));
    assert(sync.res.status === 200, 'owner sync should succeed');
    assert(sync.body.session.keys[0].spentInPeriodUsd === 3, 'server-recorded spent total 3.00 must be preserved for the existing key even when client sends 0');
    assert(sync.body.session.balanceUsd === 45, 'balance follows the owner snapshot (45.00)');
    assert(sync.body.session.liveAuthorized === false, 'hosted session stays sandbox-only');
    lines.push('PASS: owner sync for the same wallet preserves the server-recorded spent total (3.00) even when the client sends 0; liveAuthorized stays false.');
  },
};

const ORDER = ['landing', 'status', 'session', 'no-session', 'in-cap', 'over-cap', 'tamper', 'invalid-expiry', 'preservation'];

function renderReceipt(name, lines, base) {
  return [
    `Kivo hosted production evidence: ${name}`,
    `Recorded (UTC): ${new Date().toISOString()}`,
    `Command: node scripts/hosted-evidence.mjs --check ${name}`,
    `Target: ${base} (deployed Vercel production alias; real HTTP from this machine)`,
    `Runtime: Node ${process.version} on ${process.platform}`,
    '',
    ...lines,
    '',
  ].join('\n');
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log('Usage: node scripts/hosted-evidence.mjs [--check landing|status|session|no-session|in-cap|over-cap|tamper|invalid-expiry|preservation|all] [--write-receipts] [--base URL]');
    return 0;
  }
  if (args.check !== 'all' && !ORDER.includes(args.check)) {
    console.error(`Unknown check "${args.check}". Available: ${ORDER.join(', ')}, all`);
    return 2;
  }
  const names = args.check === 'all' ? ORDER : [args.check];
  const client = makeClient(args.base);
  const ctx = { base: args.base };
  let failed = 0;
  const summary = [];
  for (const name of names) {
    const lines = [];
    let ok = true;
    try {
      await CHECKS[name](client, lines, ctx);
    } catch (error) {
      ok = false;
      failed += 1;
      lines.push(`FAIL: ${error instanceof Error ? error.message : String(error)}`);
    }
    summary.push({ name, ok });
    const receipt = renderReceipt(name, lines, args.base);
    console.log(receipt);
    if (args.writeReceipts) {
      mkdirSync(RECEIPTS_DIR, { recursive: true });
      writeFileSync(path.join(RECEIPTS_DIR, `hosted-${name}.txt`), receipt, 'utf8');
    }
  }
  if (args.writeReceipts) {
    const summaryText = [
      'Kivo hosted production evidence summary',
      `Recorded (UTC): ${new Date().toISOString()}`,
      `Target: ${args.base}`,
      ...summary.map((s) => `${s.ok ? 'PASS' : 'FAIL'} hosted-${s.name}`),
      `Result: ${failed === 0 ? 'PASS' : 'FAIL'} (${names.length - failed}/${names.length} checks)`,
      '',
    ].join('\n');
    writeFileSync(path.join(RECEIPTS_DIR, 'hosted-summary.txt'), summaryText, 'utf8');
  }
  if (failed > 0) {
    console.error(`${failed} of ${names.length} hosted evidence check(s) failed.`);
    return 1;
  }
  console.log(`All ${names.length} hosted evidence check(s) passed against ${args.base}.`);
  return 0;
}

main()
  .then((code) => {
    process.exitCode = code;
  })
  .catch((error) => {
    console.error(error instanceof Error ? error.stack || error.message : error);
    process.exitCode = 1;
  });
