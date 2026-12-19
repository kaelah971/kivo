#!/usr/bin/env node
/**
 * Reproducible HTTP evidence for the Kivo Policy Layer.
 *
 * Spawns the built production server (`next start`) on a free local port with
 * the Fiber node URLs pointed at a closed port, so the app runs in Interactive
 * Sandbox mode, then drives the real HTTP routes with fetch:
 *
 *   node scripts/http-evidence.mjs --check in-cap
 *   node scripts/http-evidence.mjs --check over-cap
 *   node scripts/http-evidence.mjs --check tamper
 *   node scripts/http-evidence.mjs --check all --write-receipts
 *
 * Options:
 *   --check <status|session|no-session|in-cap|over-cap|tamper|all>   default: all
 *   --write-receipts   write evidence/receipts/http-<check>.txt files
 *
 * The session secret and live token are generated fresh in memory for each run
 * (existing environment variables are overridden for the child server only), so
 * no secret is stored in this repository. Requires `npm run build` first.
 */
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const NEXT_BIN = path.join(ROOT, 'node_modules', 'next', 'dist', 'bin', 'next');
const RECEIPTS_DIR = path.join(ROOT, 'evidence', 'receipts');

const OWNER_SNAPSHOT = {
  walletId: 'wallet_audit_evidence_0001',
  ownerName: 'Kivo evidence wallet',
  balanceUsd: 45,
  rules: {
    globalMaxPerTapUsd: 50,
    defaultWeeklyAllowanceUsd: 30,
    requirePasskeyAboveUsd: 25,
    panicFreezeAll: false,
    restrictToAllowlist: true,
    allowedPayees: ['Campus Cafe', "Mia's Bakery", 'Transit', 'Bookshop'],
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
      keyFingerprint: 'kivo_key_evidence01',
      createdAt: '2026-12-15T00:00:00.000Z',
    },
  ],
};

function parseArgs(argv) {
  const args = { check: 'all', writeReceipts: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--check') {
      args.check = argv[i + 1] ?? 'all';
      i += 1;
    } else if (arg.startsWith('--check=')) {
      args.check = arg.slice('--check='.length);
    } else if (arg === '--write-receipts') {
      args.writeReceipts = true;
    } else if (arg === '--help' || arg === '-h') {
      args.help = true;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  return args;
}

function freePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;
      server.close(() => resolve(port));
    });
  });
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
  const flags = ['HttpOnly', 'SameSite=Lax', 'Path=/', 'Secure', 'Max-Age=43200'].filter((flag) =>
    raw.includes(flag),
  );
  return flags.join('; ');
}

async function startServer() {
  const port = await freePort();
  const baseUrl = `http://127.0.0.1:${port}`;
  const env = {
    ...process.env,
    NODE_ENV: 'production',
    NEXT_TELEMETRY_DISABLED: '1',
    // Point both Fiber RPCs at a closed local port so the app takes the Interactive Sandbox path.
    FIBER_OWNER_RPC_URL: 'http://127.0.0.1:9',
    FIBER_RECIPIENT_RPC_URL: 'http://127.0.0.1:9',
    FIBER_STATUS_TIMEOUT_MS: '250',
    // Fresh per-run secrets; never stored in the repository.
    KIVO_SESSION_SECRET: randomBytes(32).toString('hex'),
    KIVO_LIVE_API_TOKEN: randomBytes(32).toString('hex'),
  };
  delete env.NEXT_PUBLIC_KIVO_LIVE_DEMO_TOKEN;

  const child = spawn(process.execPath, [NEXT_BIN, 'start', '-p', String(port), '-H', '127.0.0.1'], {
    cwd: ROOT,
    env,
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });
  let logs = '';
  child.stdout.on('data', (chunk) => {
    logs += chunk.toString();
  });
  child.stderr.on('data', (chunk) => {
    logs += chunk.toString();
  });

  const stop = () =>
    new Promise((resolve) => {
      if (child.exitCode !== null) return resolve();
      const timer = setTimeout(() => {
        try {
          child.kill('SIGKILL');
        } catch {
          /* ignore */
        }
        resolve();
      }, 3000);
      child.once('exit', () => {
        clearTimeout(timer);
        resolve();
      });
      try {
        child.kill();
      } catch {
        clearTimeout(timer);
        resolve();
      }
    });

  const deadline = Date.now() + 60_000;
  let ready = false;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) break;
    try {
      const res = await fetch(`${baseUrl}/api/fiber/status`, { signal: AbortSignal.timeout(1500) });
      if (res.ok) {
        ready = true;
        break;
      }
    } catch {
      /* not ready yet */
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  if (!ready) {
    await stop();
    throw new Error(`next start did not become ready on ${baseUrl}.\n--- server output ---\n${logs.slice(-2000)}`);
  }
  return { baseUrl, env, stop, logs: () => logs };
}

function makeClient(baseUrl) {
  async function json(method, route, body, cookie) {
    const headers = {};
    if (body !== undefined) headers['content-type'] = 'application/json';
    if (cookie) headers.cookie = cookie;
    const res = await fetch(`${baseUrl}${route}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(20_000),
    });
    const text = await res.text();
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = text;
    }
    return { res, body: parsed, cookie: extractCookie(res) };
  }
  return {
    get: (route, cookie) => json('GET', route, undefined, cookie),
    post: (route, body, cookie) => json('POST', route, body, cookie),
  };
}

/** Start a fresh sandbox session; returns the cookie and a description line. */
async function bootstrap(client) {
  const res = await client.post('/api/wallet/session', OWNER_SNAPSHOT);
  assert(res.res.status === 200, `session bootstrap expected 200, got ${res.res.status}: ${JSON.stringify(res.body)}`);
  assert(res.cookie, 'session bootstrap did not set a kivo_session cookie');
  return res.cookie;
}

const CHECKS = {
  async status(client, lines) {
    const r = await client.get('/api/fiber/status');
    lines.push(`GET /api/fiber/status -> HTTP ${r.res.status}`);
    lines.push(JSON.stringify(r.body, null, 2));
    assert(r.res.status === 200, 'status should return 200');
    assert(r.body.mode === 'sandbox', 'status mode should be sandbox when local fnn nodes are unreachable');
    assert(r.body.owner?.reachable === false, 'owner node should be reported unreachable');
    assert(r.body.recipient?.reachable === false, 'recipient node should be reported unreachable');
    lines.push('PASS: status is clearly labelled Interactive Sandbox (mode=sandbox, nodes unreachable).');
  },

  async session(client, lines) {
    const r = await client.post('/api/wallet/session', OWNER_SNAPSHOT);
    lines.push(`POST /api/wallet/session -> HTTP ${r.res.status}`);
    lines.push(JSON.stringify(r.body, null, 2));
    const raw = r.res.headers.get('set-cookie') ?? '';
    lines.push(`Set-Cookie: kivo_session=<sealed>; flags: ${cookieFlags(raw)}`);
    assert(r.res.status === 200, 'session bootstrap should return 200');
    assert(cookieFlags(raw).includes('HttpOnly'), 'session cookie must be HttpOnly');
    assert(cookieFlags(raw).includes('SameSite=Lax'), 'session cookie must be SameSite=Lax');
    assert(cookieFlags(raw).includes('Secure'), 'session cookie must be Secure in production');
    assert(r.body.session?.liveAuthorized === false, 'session must not be live-authorized without KIVO_LIVE_API_TOKEN header');
    assert(Number.isFinite(Date.parse(r.body.session?.expiresAt)), 'session expiresAt should be a valid date');
    lines.push('PASS: opaque HttpOnly session issued; sandbox-only (liveAuthorized=false).');
  },

  async 'no-session'(client, lines) {
    const r = await client.post('/api/fiber/pay', {
      amountUsd: 49999,
      payee: 'anyone',
      ownerBalanceUsd: 50000,
    });
    lines.push('POST /api/fiber/pay (old unauthenticated bypass body: amountUsd 49999 + ownerBalanceUsd 50000, no cookie)');
    lines.push(`-> HTTP ${r.res.status}`);
    lines.push(JSON.stringify(r.body, null, 2));
    assert(r.res.status === 400, `policy field should be rejected with 400, got ${r.res.status}`);
    assert(r.body.code === 'POLICY_STATE_NOT_ACCEPTED', 'expected POLICY_STATE_NOT_ACCEPTED');

    const plain = await client.post('/api/fiber/pay', { amountUsd: 1, payee: 'anyone' });
    lines.push('POST /api/fiber/pay (intent-only body, no session cookie)');
    lines.push(`-> HTTP ${plain.res.status}`);
    lines.push(JSON.stringify(plain.body, null, 2));
    assert(plain.res.status === 401, `no-session request should be 401, got ${plain.res.status}`);
    assert(plain.body.code === 'SESSION_REQUIRED', 'expected SESSION_REQUIRED');
    lines.push('PASS: unauthenticated payments are rejected (400 for policy fields, 401 without a session); nothing settles.');
  },

  async 'in-cap'(client, lines) {
    const cookie = await bootstrap(client);
    const before = await client.get('/api/wallet/session', cookie);
    lines.push('Session before: ' + JSON.stringify({ balanceUsd: before.body.session.balanceUsd, spent: before.body.session.keys[0].spentInPeriodUsd }));
    const r = await client.post(
      '/api/fiber/pay',
      { amountUsd: 1.5, payee: 'Campus Cafe', memo: 'Lunch', keyId: 'key_sam' },
      cookie,
    );
    lines.push('POST /api/fiber/pay body: {"amountUsd":1.5,"payee":"Campus Cafe","memo":"Lunch","keyId":"key_sam"}');
    lines.push(`-> HTTP ${r.res.status}`);
    lines.push(JSON.stringify(r.body, null, 2));
    assert(r.res.status === 200, `in-cap spend expected 200, got ${r.res.status}`);
    assert(r.body.status === 'settled', 'expected settled');
    assert(r.body.mode === 'sandbox', 'expected sandbox mode');
    assert(r.body.recipientMode === 'single_configured_demo_node', 'expected recipientMode single_configured_demo_node');
    assert(/^0x[0-9a-f]{64}$/i.test(String(r.body.paymentHash)), 'expected a 64-hex sandbox payment hash');

    const raw = r.res.headers.get('set-cookie') ?? '';
    lines.push(`Response Set-Cookie re-seals the session: ${cookieFlags(raw)}`);
    assert(r.cookie, 'settled response should re-issue the session cookie');
    const after = await client.get('/api/wallet/session', r.cookie);
    lines.push('Session after: ' + JSON.stringify({ balanceUsd: after.body.session.balanceUsd, spent: after.body.session.keys[0].spentInPeriodUsd }));
    assert(after.body.session.keys[0].spentInPeriodUsd === 3, 'server spent total should move 1.50 -> 3.00');
    assert(after.body.session.balanceUsd === 43.5, 'server balance should move 45.00 -> 43.50');
    lines.push('PASS: $1.50 in-cap spend settles in labelled Interactive Sandbox and server-side spent total (1.50 -> 3.00) and balance (45.00 -> 43.50) update.');
  },

  async 'over-cap'(client, lines) {
    const cookie = await bootstrap(client);
    const r = await client.post('/api/fiber/pay', { amountUsd: 12, payee: 'Sneaker Store', keyId: 'key_sam' }, cookie);
    lines.push('POST /api/fiber/pay body: {"amountUsd":12,"payee":"Sneaker Store","keyId":"key_sam"} (key cap $10.00 per tap)');
    lines.push(`-> HTTP ${r.res.status}`);
    lines.push(JSON.stringify(r.body, null, 2));
    assert(r.res.status === 403, `over-cap spend expected 403, got ${r.res.status}`);
    assert(r.body.status === 'refused', 'expected refused');
    assert(r.body.ruleTriggered === 'KEY_TAP_LIMIT', 'expected KEY_TAP_LIMIT');
    assert(!r.cookie, 'a refused spend must not re-issue the session cookie');
    const after = await client.get('/api/wallet/session', cookie);
    lines.push('Session after refusal: ' + JSON.stringify({ balanceUsd: after.body.session.balanceUsd, spent: after.body.session.keys[0].spentInPeriodUsd }));
    assert(after.body.session.keys[0].spentInPeriodUsd === 1.5, 'refused spend must not change spent total');
    assert(after.body.session.balanceUsd === 45, 'refused spend must not change balance');
    lines.push('PASS: $12.00 spend on a $10.00 per-tap key is refused with 403 KEY_TAP_LIMIT; $0.00 moved and the session is unchanged.');
  },

  async tamper(client, lines) {
    const cookie = await bootstrap(client);

    const first = await client.post('/api/fiber/pay', { amountUsd: 12, payee: 'Sneaker Store', keyId: 'key_sam' }, cookie);
    lines.push('Step 1: honest over-cap request -> HTTP ' + first.res.status + ' ' + JSON.stringify(first.body));
    assert(first.res.status === 403 && first.body.ruleTriggered === 'KEY_TAP_LIMIT', 'honest $12 request should be refused');

    const tamperedBody = {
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
    };
    const tampered = await client.post('/api/fiber/pay', tamperedBody, cookie);
    lines.push('Step 2: tampered body (adds key.maxPerTapUsd=1000, rules.globalMaxPerTapUsd=1000, ownerBalanceUsd=100000) -> HTTP ' + tampered.res.status);
    lines.push(JSON.stringify(tampered.body, null, 2));
    assert(tampered.res.status === 400, `tampered body expected 400, got ${tampered.res.status}`);
    assert(tampered.body.code === 'POLICY_STATE_NOT_ACCEPTED', 'expected POLICY_STATE_NOT_ACCEPTED');
    assert(tampered.body.field === 'key', 'expected field=key');
    assert(!tampered.cookie, 'rejected tampered request must not re-issue the session cookie');

    const again = await client.post('/api/fiber/pay', { amountUsd: 12, payee: 'Sneaker Store', keyId: 'key_sam' }, cookie);
    lines.push('Step 3: same honest over-cap request again -> HTTP ' + again.res.status + ' ' + JSON.stringify(again.body));
    assert(again.res.status === 403 && again.body.ruleTriggered === 'KEY_TAP_LIMIT', 'over-cap request must still be refused');

    const after = await client.get('/api/wallet/session', cookie);
    lines.push('Session after attempts: ' + JSON.stringify({ balanceUsd: after.body.session.balanceUsd, spent: after.body.session.keys[0].spentInPeriodUsd }));
    assert(after.body.session.keys[0].spentInPeriodUsd === 1.5 && after.body.session.balanceUsd === 45, 'session must be unchanged');

    const badExpiry = await client.post(
      '/api/fiber/pay',
      { amountUsd: 1.5, payee: 'Campus Cafe', keyId: 'key_sam', expiresAt: 'not-a-date' },
      cookie,
    );
    lines.push('Step 4: body with expiresAt "not-a-date" -> HTTP ' + badExpiry.res.status + ' ' + JSON.stringify(badExpiry.body));
    assert(badExpiry.res.status === 400 && badExpiry.body.field === 'expiresAt', 'expiresAt in a payment body must be rejected');
    assert(!badExpiry.cookie, 'rejected expiresAt request must not settle');
    lines.push('PASS: tampered policy snapshot is rejected with 400 POLICY_STATE_NOT_ACCEPTED; the refusal still holds; $0.00 moved.');
  },
};

const CHECK_ORDER = ['status', 'session', 'no-session', 'in-cap', 'over-cap', 'tamper'];

function renderReceipt(name, lines, target) {
  const stamp = new Date().toISOString();
  return [
    `Kivo HTTP evidence: ${name}`,
    `Recorded (UTC): ${stamp}`,
    'Command: node scripts/http-evidence.mjs --check ' + name,
    `Target: ${target}; Fiber node URLs pointed at a closed local port`,
    'Mode: Interactive Sandbox (local fnn nodes not reachable from this process)',
    `Runtime: Node ${process.version} on ${process.platform}`,
    '',
    ...lines,
    '',
  ].join('\n');
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log('Usage: node scripts/http-evidence.mjs [--check status|session|no-session|in-cap|over-cap|tamper|all] [--write-receipts]');
    return 0;
  }
  const available = Object.keys(CHECKS);
  if (args.check !== 'all' && !available.includes(args.check)) {
    console.error(`Unknown check "${args.check}". Available: ${available.join(', ')}, all`);
    return 2;
  }
  if (!existsSync(path.join(ROOT, '.next', 'BUILD_ID'))) {
    console.error('No production build found (.next/BUILD_ID). Run `npm run build` first, then rerun this script.');
    return 2;
  }

  const names = args.check === 'all' ? CHECK_ORDER : [args.check];
  const server = await startServer();
  const client = makeClient(server.baseUrl);
  const target = 'local production build (next start on a free local port; per-run secrets in memory)';
  let failed = 0;

  try {
    for (const name of names) {
      const lines = [];
      try {
        await CHECKS[name](client, lines);
      } catch (error) {
        failed += 1;
        lines.push(`FAIL: ${error instanceof Error ? error.message : String(error)}`);
      }
      const receipt = renderReceipt(name, lines, target);
      console.log(receipt);
      if (args.writeReceipts) {
        mkdirSync(RECEIPTS_DIR, { recursive: true });
        writeFileSync(path.join(RECEIPTS_DIR, `http-${name}.txt`), receipt, 'utf8');
      }
    }
  } finally {
    await server.stop();
  }

  if (failed > 0) {
    console.error(`${failed} of ${names.length} HTTP evidence check(s) failed.`);
    return 1;
  }
  console.log(`All ${names.length} HTTP evidence check(s) passed.`);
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
