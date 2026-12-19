#!/usr/bin/env node
/**
 * Post-guard Live Fiber Testnet UI verification.
 *
 * Drives the real Kivo app in headless Chromium with a virtual WebAuthn
 * authenticator against a local Kivo server running beside the two local fnn
 * nodes (kivo-owner RPC 8227, kivo-recipient RPC 8237). Creates fresh testnet
 * wallets through the UI, records the resulting live Fiber payments, refusals,
 * server-side policy session updates and channel movements.
 *
 * This spends small real testnet CKB from the local owner node's channel
 * (1 Test Dollar = 1 test CKB): three $1.50 spends = 4.5 test CKB per run.
 *
 * Requirements:
 *   - local production build with .env.local containing KIVO_SESSION_SECRET,
 *     KIVO_LIVE_API_TOKEN and NEXT_PUBLIC_KIVO_LIVE_DEMO_TOKEN (same value),
 *     started with `npm start` on http://localhost:3000 (use localhost, not an
 *     IP, so WebAuthn works)
 *   - both local fnn nodes running and peered, channel ChannelReady
 *   - CHROME_PATH pointing at a Chromium/Chrome executable; playwright-core
 *
 * Usage:
 *   CHROME_PATH=... node scripts/live-testnet-check.mjs [--out evidence/live-runs-YYYY-MM-DD]
 *
 * Test personas are synthetic verification labels, not customers. No recovery
 * phrase, cookie, token, passkey ID or key is written to receipts. Encrypted
 * backup downloads go to the OS temp directory, outside the repo.
 */
import { chromium } from 'playwright-core';
import { appendFileSync, mkdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { findChrome } from './lib/find-chrome.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BASE = (process.env.LIVE_BASE || 'http://localhost:3000').replace(/\/+$/, '');
const OWNER_RPC = process.env.FIBER_OWNER_RPC_URL || 'http://127.0.0.1:8227';
const RECIPIENT_RPC = process.env.FIBER_RECIPIENT_RPC_URL || 'http://127.0.0.1:8237';
const nowUtc = new Date();
const DATE = nowUtc.toISOString().slice(0, 10);
const args = process.argv.slice(2);
const outArgIndex = args.indexOf('--out');
const OUT = outArgIndex >= 0 && args[outArgIndex + 1] ? path.resolve(ROOT, args[outArgIndex + 1]) : path.join(ROOT, 'evidence', `live-runs-${DATE}`);
const SHOTS = path.join(OUT, 'screenshots');
const BACKUPS = path.join(os.tmpdir(), 'kivo-live-backups');
const DOMAIN = 'http://localhost:3000';

const chromePath = findChrome();
if (!chromePath) {
  console.error('No Chromium/Chrome executable found. Set CHROME_PATH to one.');
  process.exit(2);
}

mkdirSync(OUT, { recursive: true });
mkdirSync(SHOTS, { recursive: true });
mkdirSync(BACKUPS, { recursive: true });

const logLines = [];
const checks = [];
const payResponses = [];
const wallets = [];
const errors = [];
const authProbes = [];

function log(s = '') {
  logLines.push(s);
  console.log(s);
}
function assert(cond, message) {
  if (!cond) throw new Error('ASSERT FAILED: ' + message);
  checks.push(message);
  log('ok - ' + message);
}
async function rpc(url, method, params = []) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
    signal: AbortSignal.timeout(20_000),
  });
  const payload = await res.json();
  if (payload.error) throw new Error(`${method} failed: ${payload.error.message || JSON.stringify(payload.error)}`);
  return payload.result;
}
async function channelSnapshot() {
  const res = await rpc(OWNER_RPC, 'list_channels', [{}]);
  const c = res.channels?.[0];
  if (!c) throw new Error('owner node returned no channels');
  const local = Number(BigInt(c.local_balance)) / 1e8;
  const remote = Number(BigInt(c.remote_balance)) / 1e8;
  return {
    state: typeof c.state === 'string' ? c.state : c.state?.state_name || '',
    channelId: c.channel_id,
    enabled: c.enabled,
    localCkb: Math.round(local * 1e8) / 1e8,
    remoteCkb: Math.round(remote * 1e8) / 1e8,
    localHex: c.local_balance,
    remoteHex: c.remote_balance,
  };
}
async function serverSession(page) {
  return page.evaluate(async () => {
    const r = await fetch('/api/wallet/session', { credentials: 'same-origin', cache: 'no-store' });
    return { status: r.status, body: await r.json().catch(() => ({})) };
  });
}
function sessionView(s) {
  const sess = s?.body?.session;
  return {
    httpStatus: s?.status,
    walletId: sess?.walletId,
    ownerName: sess?.ownerName,
    balanceUsd: sess?.balanceUsd,
    liveAuthorized: sess?.liveAuthorized,
    expiresAt: sess?.expiresAt,
    keys: (sess?.keys || []).map((k) => ({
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
async function waitSession(page, predicate, label, tries = 50) {
  let view = null;
  for (let i = 0; i < tries; i += 1) {
    const s = await serverSession(page);
    view = sessionView(s);
    if (s.status === 200 && predicate(view)) return view;
    await page.waitForTimeout(200);
  }
  throw new Error(`session condition not met for ${label}: ${JSON.stringify(view)}`);
}
function watch(page, tag) {
  page.on('pageerror', (e) => errors.push(`[${tag}] pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    const t = m.text();
    if (t.includes('status of 403')) return; // expected Policy Layer refusals
    if (t.includes('status of 401')) return; // expected pre-session GET /api/wallet/session; asserted via authProbes below
    errors.push(`[${tag}] console: ${t}`);
  });
  page.on('response', async (res) => {
    if (res.status() === 401) {
      authProbes.push({ context: tag, atUtc: new Date().toISOString(), method: res.request().method(), url: res.url().replace(BASE, '<local-kivo>') });
    }
    if (!res.url().includes('/api/fiber/pay')) return;
    let body = null;
    try {
      body = await res.json();
    } catch {
      body = null;
    }
    payResponses.push({
      recordedAtUtc: new Date().toISOString(),
      context: tag,
      url: res.url().replace(BASE, '<local-kivo>'),
      httpStatus: res.status(),
      method: res.request().method(),
      body,
    });
  });
}
async function waitForPayCount(n) {
  for (let i = 0; i < 80; i += 1) {
    if (payResponses.length >= n) return payResponses[n - 1];
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`timed out waiting for /api/fiber/pay response #${n}`);
}
async function shot(page, name) {
  await page.waitForTimeout(350);
  await page.screenshot({ path: path.join(SHOTS, name + '.jpg'), type: 'jpeg', quality: 80 });
  log(`shot screenshots/${name}.jpg`);
}
async function virt(ctx, page) {
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('WebAuthn.enable', { enableUI: false });
  await cdp.send('WebAuthn.addVirtualAuthenticator', {
    options: { protocol: 'ctap2', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true },
  });
  return cdp;
}
function decodeInvite(url) {
  const token = new URL(url).searchParams.get('i');
  return JSON.parse(Buffer.from(token.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
}
function walletSummary(page) {
  return page.evaluate(() => {
    const raw = localStorage.getItem('kivo.wallet.v3');
    if (!raw) return null;
    const data = JSON.parse(raw).data;
    return {
      ownerName: data.ownerName,
      currency: data.currency,
      mode: data.mode,
      standalone: Boolean(data.standalone),
      balanceUsd: data.balanceUsd,
      keyLabels: (data.keys || []).map((k) => k.label),
      hasRecoveryPhrase: Boolean(data.recovery?.phrase),
      hasPasskeyRecord: Boolean(localStorage.getItem('kivo.passkey.v2')),
      demoWalletCreated: Boolean(localStorage.getItem('kivo.wallet.demo.v3')),
    };
  });
}
async function finishRecovery(page, label, walletRecord) {
  await page.getByRole('button', { name: /I.ve saved my recovery phrase/i }).waitFor({ timeout: 30000 });
  const dl = page.getByRole('button', { name: /Download backup/i }).first();
  if (await dl.count()) {
    const [download] = await Promise.all([page.waitForEvent('download', { timeout: 20000 }), dl.click()]);
    const dest = path.join(BACKUPS, `${label}-backup.kivo.txt`);
    await download.saveAs(dest);
    walletRecord.backup = { downloaded: true, encryptedFileBytes: statSync(dest).size, savedTo: 'OS temp (not committed)' };
  }
  await page.getByRole('button', { name: /I.ve saved my recovery phrase/i }).click();
}
async function onboardOwner(ctx, page, walletRecord, name, currencyCode, label) {
  await page.goto(BASE + '/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.getByRole('button', { name: /Create my wallet/i }).waitFor({ timeout: 30000 });
  await page.getByRole('button', { name: /Create my wallet/i }).click();
  await page.getByRole('heading', { name: /What should people call you\?/ }).waitFor({ timeout: 15000 });
  await page.locator('#onboard-name').fill(name);
  await page.getByRole('radio', { name: new RegExp(currencyCode, 'i') }).click();
  await page.getByRole('button', { name: /Create with my passkey/i }).click();
  await finishRecovery(page, label, walletRecord);
  await page.getByText('Available balance').waitFor({ timeout: 30000 });
  await page.getByText('Live Fiber Testnet').first().waitFor({ timeout: 15000 });
}
async function faucet25(page) {
  await page.goto(BASE + '/faucet', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.getByRole('group', { name: 'Top-up amount' }).getByRole('button', { name: '$25', exact: true }).click();
  await page.getByRole('button', { name: /Add \$25\.00 Test Dollars/i }).click();
  await page.getByRole('heading', { name: 'Test Dollars added' }).waitFor({ timeout: 15000 });
  await page.getByRole('button', { name: 'Done' }).click();
  await page.getByRole('dialog').waitFor({ state: 'detached', timeout: 10000 }).catch(() => {});
}
async function createAllowanceKey(page, label) {
  await page.goto(BASE + '/keys', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.getByRole('button', { name: /Give an Allowance/i }).first().click();
  await page.locator('#key-label').fill(label);
  await page.getByRole('button', { name: /^Create key$/ }).click();
  await page.getByRole('heading', { name: label }).waitFor({ timeout: 15000 });
}
async function readReceiptText(page) {
  const dialog = page.getByRole('dialog');
  const text = (await dialog.innerText()).replace(/\s+/g, ' ').trim();
  return text.length > 900 ? text.slice(0, 900) + '…' : text;
}

let failure = null;
const browser = await chromium.launch({ executablePath: chromePath, headless: true });
let channelBefore = null;
let channelAfter = null;
const channelTimeline = [];
let nodeInfo = null;

try {
  log('Kivo post-guard Live Fiber Testnet UI check');
  log(`Started (UTC): ${nowUtc.toISOString()}`);
  log(`Local app: ${BASE} | owner RPC: ${OWNER_RPC} | recipient RPC: ${RECIPIENT_RPC}`);
  log('');

  const ownerNode = await rpc(OWNER_RPC, 'node_info');
  const recipientNode = await rpc(RECIPIENT_RPC, 'node_info');
  nodeInfo = {
    owner: { version: ownerNode.version, nodeName: ownerNode.node_name, pubkey: ownerNode.pubkey },
    recipient: { version: recipientNode.version, nodeName: recipientNode.node_name, pubkey: recipientNode.pubkey },
  };
  log('nodes: ' + JSON.stringify(nodeInfo));
  channelBefore = await channelSnapshot();
  channelTimeline.push({ label: 'before any wallet', atUtc: new Date().toISOString(), ...channelBefore });
  log('channel before: ' + JSON.stringify(channelBefore));
  assert(channelBefore.state === 'ChannelReady', 'owner node channel state is ChannelReady before the run');
  assert(channelBefore.localCkb > 10, 'owner side has enough test CKB for three $1.50 spends (' + channelBefore.localCkb + ' CKB)');

  const statusRes = await fetch(`${BASE}/api/fiber/status`, { signal: AbortSignal.timeout(10_000) });
  const status = await statusRes.json();
  assert(statusRes.status === 200 && status.mode === 'live', 'local app reports mode "live" before the UI run');
  assert(status.owner?.reachable === true && status.recipient?.reachable === true, 'both local fnn nodes answer node_info');
  assert(status.channel?.state === 'ChannelReady' && status.channel?.ready === true, 'Fiber channel is ChannelReady');
  log('GET /api/fiber/status mode=live, owner/recipient reachable, channel ChannelReady');

  /* ================================================================ */
  /* Wallet A: owner "Audit Owner" (NGN), key "Audit Teen"            */
  /* ================================================================ */
  log('');
  log('=== Wallet A: owner "Audit Owner" (NGN) ===');
  const ctxA = await browser.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 1, acceptDownloads: true });
  const a = await ctxA.newPage();
  watch(a, 'walletA');
  await virt(ctxA, a);
  const recA = { label: 'Wallet A', persona: 'Audit Owner', role: 'owner', displayCurrency: 'NGN', actions: [] };
  wallets.push(recA);

  await onboardOwner(ctxA, a, recA, 'Audit Owner', 'NGN', 'walletA');
  await a.getByText('$0.00 Test Dollars').waitFor({ timeout: 10000 });
  const idA = await walletSummary(a);
  recA.wallet = idA;
  assert(idA.ownerName === 'Audit Owner' && idA.currency === 'NGN' && idA.mode === 'wallet' && !idA.standalone, 'Wallet A onboarded with passkey as Audit Owner (NGN, real non-standalone wallet)');
  assert(idA.hasPasskeyRecord && idA.demoWalletCreated === false, 'Wallet A has a passkey record and did not create demo storage');
  assert(recA.backup?.downloaded && recA.backup.encryptedFileBytes > 800, 'Wallet A downloaded an encrypted recovery backup from the onboarding gate');
  recA.actions.push('passkey onboarding + encrypted backup download + confirm');

  await faucet25(a);
  recA.actions.push('faucet +$25.00 Test Dollars');
  await a.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
  await a.getByText('$25.00 Test Dollars').waitFor({ timeout: 15000 });

  await createAllowanceKey(a, 'Audit Teen');
  recA.actions.push('created allowance key "Audit Teen" (defaults: weekly $30 cap, $10 max per tap)');

  await a.getByRole('button', { name: /Invite via link/i }).click();
  const inviteDialog = a.getByRole('dialog');
  await inviteDialog.locator('p.font-mono', { hasText: '/join?i=' }).waitFor({ timeout: 15000 });
  const inviteUrl = (await inviteDialog.locator('p.font-mono', { hasText: '/join?i=' }).first().innerText()).trim();
  const invitePayload = decodeInvite(inviteUrl);
  recA.invite = {
    ownerName: invitePayload.ownerName,
    keyLabel: invitePayload.key?.label,
    periodLimitUsd: invitePayload.key?.periodLimitUsd,
    maxPerTapUsd: invitePayload.key?.maxPerTapUsd,
    hasBalanceField: 'balanceUsd' in invitePayload,
    hasTxsField: 'txs' in invitePayload,
    hasPasskeyField: 'passkey' in invitePayload,
    hasQr: (await inviteDialog.locator('svg').count()) > 0,
  };
  assert(invitePayload.ownerName === 'Audit Owner' && invitePayload.key?.label === 'Audit Teen', 'invite carries Audit Owner + Audit Teen key snapshot');
  assert(!('balanceUsd' in invitePayload) && !('txs' in invitePayload) && !('passkey' in invitePayload), 'invite payload leaks no balance, receipts or passkey data');
  await inviteDialog.getByRole('button', { name: 'Close' }).click();
  await a.getByRole('dialog').waitFor({ state: 'detached', timeout: 10000 });

  const sessA0 = await waitSession(a, (s) => s.liveAuthorized === true && s.keys?.some((k) => k.label === 'Audit Teen') && s.balanceUsd === 25 && s.keys[0].spentInPeriodUsd === 0, 'walletA ready');
  recA.sessionAfterSetup = sessA0;
  assert(sessA0.liveAuthorized === true, 'Wallet A server session is liveAuthorized=true (owner live token in local demo build)');
  assert(sessA0.balanceUsd === 25 && sessA0.keys?.[0]?.label === 'Audit Teen', 'Wallet A server session holds balance $25.00 and the Audit Teen key');

  // A1: in-cap $1.50 live spend
  const aKeysButton = a.getByRole('button', { name: /Spend \$1\.50/i });
  await aKeysButton.scrollIntoViewIfNeeded();
  const nA1 = payResponses.length;
  await aKeysButton.click();
  await a.getByRole('heading', { name: 'Payment settled' }).waitFor({ timeout: 45000 });
  const payA1 = await waitForPayCount(nA1 + 1);
  const receiptA1 = await readReceiptText(a);
  const liveTextA1 = await a.getByText(/Live Fiber Testnet, settled over Fiber channels/i).first().isVisible();
  assert(payA1.httpStatus === 200 && payA1.body.status === 'settled' && payA1.body.mode === 'live', 'Wallet A $1.50 spend returns 200 settled with mode "live"');
  assert(/^0x[0-9a-f]{64}$/i.test(String(payA1.body.paymentHash)), 'Wallet A $1.50 has a real 64-hex Fiber payment hash');
  assert(Number.isFinite(payA1.body.latencyMs) && payA1.body.routingFeeUsd === 0 && payA1.body.recipientMode === 'single_configured_demo_node', 'Wallet A $1.50 response carries measured latency, $0.00 routing fee and recipientMode');
  assert(liveTextA1, 'Wallet A receipt modal says "Live Fiber Testnet, settled over Fiber channels"');
  recA.actions.push('Spend $1.50 from Audit Teen key (Campus Cafe) -> live settled');
  recA.liveSpend150 = { request: payA1, receiptExcerpt: receiptA1 };
  await shot(a, 'walletA-01-live-receipt-150');
  await a.getByRole('button', { name: 'Done' }).click();
  await a.getByRole('dialog').waitFor({ state: 'detached', timeout: 10000 }).catch(() => {});
  const sessA1 = await waitSession(a, (s) => s.keys?.[0]?.spentInPeriodUsd === 1.5 && s.balanceUsd === 23.5, 'walletA after spend');
  recA.sessionAfterSpend150 = sessA1;
  assert(sessA1.keys[0].spentInPeriodUsd === 1.5 && sessA1.balanceUsd === 23.5, 'Wallet A server session spent 0 -> 1.50 and balance 25 -> 23.50 after the live spend');
  channelTimeline.push({ label: 'after Wallet A $1.50', atUtc: new Date().toISOString(), ...(await channelSnapshot()) });

  // A2: over-cap $12.00 refused
  const nA2 = payResponses.length;
  await a.getByRole('button', { name: /Try \$12\.00/i }).click();
  await a.getByText(/Exceeds Audit Teen's \$10\.00 max per tap/i).first().waitFor({ timeout: 20000 });
  const payA2 = await waitForPayCount(nA2 + 1);
  assert(payA2.httpStatus === 403 && payA2.body.status === 'refused' && payA2.body.ruleTriggered === 'KEY_TAP_LIMIT', 'Wallet A $12.00 over-cap attempt is refused with 403 KEY_TAP_LIMIT');
  const sessA2 = await waitSession(a, (s) => s.keys?.[0]?.spentInPeriodUsd === 1.5 && s.balanceUsd === 23.5 && s.keys?.[0]?.frozen === false, 'walletA after refusal');
  recA.overCapRefused = payA2;
  recA.sessionAfterRefusal = sessA2;
  assert(sessA2.keys[0].spentInPeriodUsd === 1.5 && sessA2.balanceUsd === 23.5, 'Wallet A refusal leaves server spent 1.50 and balance 23.50 unchanged');
  recA.actions.push('Try $12.00 over the $10.00 per-tap cap -> 403 KEY_TAP_LIMIT');
  await shot(a, 'walletA-02-refused-12');

  // A3: freeze key -> frozen spend refused
  await a.getByRole('switch', { name: /Freeze Audit Teen's key/i }).click();
  const sessAF = await waitSession(a, (s) => s.keys?.[0]?.frozen === true, 'walletA frozen');
  assert(sessAF.keys[0].frozen === true, 'Wallet A Freeze switch syncs frozen=true to the live server session');
  const nA3 = payResponses.length;
  await a.getByRole('button', { name: /Spend \$1\.50/i }).click();
  await a.getByText(/Audit Teen's key is frozen/i).first().waitFor({ timeout: 20000 });
  const payA3 = await waitForPayCount(nA3 + 1);
  assert(payA3.httpStatus === 403 && payA3.body.status === 'refused' && payA3.body.ruleTriggered === 'KEY_FROZEN', 'Wallet A frozen key spend is refused with 403 KEY_FROZEN');
  const sessA3 = await waitSession(a, (s) => s.keys?.[0]?.spentInPeriodUsd === 1.5 && s.balanceUsd === 23.5 && s.keys?.[0]?.frozen === true, 'walletA after frozen refusal');
  recA.frozenRefused = payA3;
  recA.sessionAfterFrozenRefusal = sessA3;
  assert(sessA3.keys[0].spentInPeriodUsd === 1.5 && sessA3.balanceUsd === 23.5, 'Wallet A frozen refusal leaves server spent 1.50 and balance 23.50 unchanged');
  recA.actions.push('Freeze key; Spend $1.50 -> 403 KEY_FROZEN');
  await shot(a, 'walletA-03-frozen-refused');
  await ctxA.close();

  /* ================================================================ */
  /* Wallet B: invited dependent "Audit Teen" in fresh context        */
  /* ================================================================ */
  log('');
  log('=== Wallet B: invited dependent "Audit Teen" (fresh browser context) ===');
  const ctxB = await browser.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 1, acceptDownloads: true });
  const b = await ctxB.newPage();
  watch(b, 'walletB');
  await virt(ctxB, b);
  const recB = { label: 'Wallet B', persona: 'Audit Teen', role: 'invited dependent (standalone)', displayCurrency: null, actions: [] };
  wallets.push(recB);
  await b.goto(inviteUrl, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await b.getByRole('heading', { name: /Audit Owner invited Audit Teen/i }).waitFor({ timeout: 30000 });
  await b.getByRole('heading', { name: 'Create your allowance wallet' }).waitFor({ timeout: 15000 });
  assert((await b.locator('#join-name').inputValue()) === 'Audit Teen', 'Wallet B invite form is prefilled with Audit Teen');
  await b.getByRole('button', { name: /Create my passkey & join/i }).click();
  await b.getByRole('heading', { name: /Audit Teen.s wallet/i }).waitFor({ timeout: 30000 });
  await b.getByText('This device holds only your allowance key, never the wallet balance.').waitFor({ timeout: 15000 });
  assert((await b.getByText('Available balance').count()) === 0, 'Wallet B standalone dependent never shows the owner balance card');
  const idB = await walletSummary(b);
  recB.wallet = idB;
  recB.displayCurrency = idB.currency;
  assert(idB.standalone === true && idB.ownerName === 'Audit Owner' && idB.keyLabels?.length === 1 && idB.keyLabels[0] === 'Audit Teen', 'Wallet B is a standalone scoped wallet holding only the Audit Teen key');
  assert(idB.demoWalletCreated === false, 'Wallet B did not create demo storage');
  recB.actions.push('opened invite link; created passkey & joined as standalone scoped wallet');
  const sessB0 = await waitSession(b, (s) => s.liveAuthorized === true && s.keys?.[0]?.label === 'Audit Teen' && s.keys[0].spentInPeriodUsd === 0, 'walletB ready');
  recB.sessionAfterJoin = sessB0;
  assert(sessB0.liveAuthorized === true, 'Wallet B session is liveAuthorized=true');
  log('Wallet B server session: ' + JSON.stringify({ balanceUsd: sessB0.balanceUsd, spent: sessB0.keys[0].spentInPeriodUsd, liveAuthorized: sessB0.liveAuthorized }));
  await shot(b, 'walletB-04-standalone-home');

  // B1: scan Campus Cafe $1.50 live
  await b.goto(BASE + '/pay', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await b.getByText('Paying from your allowance key only').waitFor({ timeout: 15000 });
  await b.getByRole('button', { name: /Campus Cafe/ }).click();
  const dialogB = b.getByRole('dialog');
  await dialogB.getByText('Your allowance key only').waitFor({ timeout: 15000 });
  assert((await dialogB.getByRole('radio', { name: /Wallet/i }).count()) === 0, 'Wallet B scan sheet has no owner Wallet option');
  const nB1 = payResponses.length;
  await dialogB.getByRole('button', { name: /Pay \$1\.50 from Audit Teen.s key/i }).click();
  await b.getByRole('heading', { name: 'Payment settled' }).waitFor({ timeout: 45000 });
  const payB1 = await waitForPayCount(nB1 + 1);
  const receiptB1 = await readReceiptText(b);
  const liveTextB1 = await b.getByText(/Live Fiber Testnet, settled over Fiber channels/i).first().isVisible();
  assert(payB1.httpStatus === 200 && payB1.body.status === 'settled' && payB1.body.mode === 'live', 'Wallet B $1.50 spend returns 200 settled with mode "live"');
  assert(/^0x[0-9a-f]{64}$/i.test(String(payB1.body.paymentHash)), 'Wallet B $1.50 has a real 64-hex Fiber payment hash');
  assert(Number.isFinite(payB1.body.latencyMs) && payB1.body.routingFeeUsd === 0 && payB1.body.recipientMode === 'single_configured_demo_node', 'Wallet B $1.50 response carries measured latency, $0.00 routing fee and recipientMode');
  assert(liveTextB1, 'Wallet B receipt modal says "Live Fiber Testnet, settled over Fiber channels"');
  recB.actions.push('Scan to pay Campus Cafe $1.50 from Audit Teen key -> live settled');
  recB.liveSpend150 = { request: payB1, receiptExcerpt: receiptB1 };
  await shot(b, 'walletB-05-live-receipt-150');
  await b.getByRole('button', { name: 'Done' }).click();
  await b.getByRole('dialog').waitFor({ state: 'detached', timeout: 10000 }).catch(() => {});
  const sessB1 = await waitSession(b, (s) => s.keys?.[0]?.spentInPeriodUsd === 1.5, 'walletB after spend');
  recB.sessionAfterSpend150 = sessB1;
  assert(sessB1.keys[0].spentInPeriodUsd === 1.5, 'Wallet B server session spent 0 -> 1.50 after the live spend');
  channelTimeline.push({ label: 'after Wallet B $1.50', atUtc: new Date().toISOString(), ...(await channelSnapshot()) });

  // B2: scan Sneaker Store $12 refused
  const nB2 = payResponses.length;
  await b.getByRole('button', { name: /Sneaker Store/ }).click();
  const dialogB2 = b.getByRole('dialog');
  await dialogB2.getByText('Your allowance key only').waitFor({ timeout: 15000 });
  await dialogB2.getByRole('button', { name: /Pay \$12\.00 from Audit Teen.s key/i }).click();
  await dialogB2.getByText(/Exceeds Audit Teen's \$10\.00 max per tap/i).waitFor({ timeout: 20000 });
  const payB2 = await waitForPayCount(nB2 + 1);
  assert(payB2.httpStatus === 403 && payB2.body.status === 'refused' && payB2.body.ruleTriggered === 'KEY_TAP_LIMIT', 'Wallet B $12.00 over-cap attempt is refused with 403 KEY_TAP_LIMIT');
  const sessB2 = await waitSession(b, (s) => s.keys?.[0]?.spentInPeriodUsd === 1.5, 'walletB after refusal');
  recB.overCapRefused = payB2;
  recB.sessionAfterRefusal = sessB2;
  assert(sessB2.keys[0].spentInPeriodUsd === 1.5, 'Wallet B refusal leaves server spent at 1.50');
  recB.actions.push('Scan Sneaker Store $12.00 -> 403 KEY_TAP_LIMIT');
  await shot(b, 'walletB-06-refused-12');
  await dialogB2.getByRole('button', { name: 'Close' }).click();
  await b.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
  await b.getByText('$28.50').first().waitFor({ timeout: 15000 }).catch(() => {});
  await ctxB.close();

  /* ================================================================ */
  /* Wallet C: owner "Audit Carer" (IDR), key "Audit Student"         */
  /* ================================================================ */
  log('');
  log('=== Wallet C: owner "Audit Carer" (IDR) ===');
  const ctxC = await browser.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 1, acceptDownloads: true });
  const c = await ctxC.newPage();
  watch(c, 'walletC');
  await virt(ctxC, c);
  const recC = { label: 'Wallet C', persona: 'Audit Carer', role: 'owner', displayCurrency: 'IDR', actions: [] };
  wallets.push(recC);

  await onboardOwner(ctxC, c, recC, 'Audit Carer', 'IDR', 'walletC');
  await c.getByText('$0.00 Test Dollars').waitFor({ timeout: 10000 });
  const idC = await walletSummary(c);
  recC.wallet = idC;
  assert(idC.ownerName === 'Audit Carer' && idC.currency === 'IDR' && idC.mode === 'wallet' && !idC.standalone, 'Wallet C onboarded with passkey as Audit Carer (IDR, real non-standalone wallet)');
  assert(recC.backup?.downloaded && recC.backup.encryptedFileBytes > 800, 'Wallet C downloaded an encrypted recovery backup from the onboarding gate');
  recC.actions.push('passkey onboarding + encrypted backup download + confirm');
  await faucet25(c);
  recC.actions.push('faucet +$25.00 Test Dollars');
  await c.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
  await c.getByText('$25.00 Test Dollars').waitFor({ timeout: 15000 });
  await shot(c, 'walletC-07-idr-home-funded');
  await createAllowanceKey(c, 'Audit Student');
  recC.actions.push('created allowance key "Audit Student" (defaults)');
  const sessC0 = await waitSession(c, (s) => s.liveAuthorized === true && s.keys?.some((k) => k.label === 'Audit Student') && s.balanceUsd === 25 && s.keys[0].spentInPeriodUsd === 0, 'walletC ready');
  recC.sessionAfterSetup = sessC0;
  assert(sessC0.liveAuthorized === true && sessC0.balanceUsd === 25, 'Wallet C server session is liveAuthorized=true with balance $25.00');

  const nC1 = payResponses.length;
  await c.getByRole('button', { name: /Spend \$1\.50/i }).click();
  await c.getByRole('heading', { name: 'Payment settled' }).waitFor({ timeout: 45000 });
  const payC1 = await waitForPayCount(nC1 + 1);
  const receiptC1 = await readReceiptText(c);
  const liveTextC1 = await c.getByText(/Live Fiber Testnet, settled over Fiber channels/i).first().isVisible();
  assert(payC1.httpStatus === 200 && payC1.body.status === 'settled' && payC1.body.mode === 'live', 'Wallet C $1.50 spend returns 200 settled with mode "live"');
  assert(/^0x[0-9a-f]{64}$/i.test(String(payC1.body.paymentHash)), 'Wallet C $1.50 has a real 64-hex Fiber payment hash');
  assert(Number.isFinite(payC1.body.latencyMs) && payC1.body.routingFeeUsd === 0 && payC1.body.recipientMode === 'single_configured_demo_node', 'Wallet C $1.50 response carries measured latency, $0.00 routing fee and recipientMode');
  assert(liveTextC1, 'Wallet C receipt modal says "Live Fiber Testnet, settled over Fiber channels"');
  recC.actions.push('Spend $1.50 from Audit Student key (Campus Cafe) -> live settled');
  recC.liveSpend150 = { request: payC1, receiptExcerpt: receiptC1 };
  await shot(c, 'walletC-08-live-receipt-150');
  await c.getByRole('button', { name: 'Done' }).click();
  await c.getByRole('dialog').waitFor({ state: 'detached', timeout: 10000 }).catch(() => {});
  const sessC1 = await waitSession(c, (s) => s.keys?.[0]?.spentInPeriodUsd === 1.5 && s.balanceUsd === 23.5, 'walletC after spend');
  recC.sessionAfterSpend150 = sessC1;
  assert(sessC1.keys[0].spentInPeriodUsd === 1.5 && sessC1.balanceUsd === 23.5, 'Wallet C server session spent 0 -> 1.50 and balance 25 -> 23.50');
  channelTimeline.push({ label: 'after Wallet C $1.50', atUtc: new Date().toISOString(), ...(await channelSnapshot()) });

  const nC2 = payResponses.length;
  await c.getByRole('button', { name: /Try \$12\.00/i }).click();
  await c.getByText(/Exceeds Audit Student's \$10\.00 max per tap/i).first().waitFor({ timeout: 20000 });
  const payC2 = await waitForPayCount(nC2 + 1);
  assert(payC2.httpStatus === 403 && payC2.body.status === 'refused' && payC2.body.ruleTriggered === 'KEY_TAP_LIMIT', 'Wallet C $12.00 over-cap attempt is refused with 403 KEY_TAP_LIMIT');
  const sessC2 = await waitSession(c, (s) => s.keys?.[0]?.spentInPeriodUsd === 1.5 && s.balanceUsd === 23.5, 'walletC after refusal');
  recC.overCapRefused = payC2;
  recC.sessionAfterRefusal = sessC2;
  assert(sessC2.keys[0].spentInPeriodUsd === 1.5 && sessC2.balanceUsd === 23.5, 'Wallet C refusal leaves server spent 1.50 and balance 23.50 unchanged');
  recC.actions.push('Try $12.00 over the $10.00 per-tap cap -> 403 KEY_TAP_LIMIT');
  await shot(c, 'walletC-09-refused-12');
  await ctxC.close();

  /* ---------------- Channel after + wrap up ---------------- */
  channelAfter = await channelSnapshot();
  channelTimeline.push({ label: 'after all wallets', atUtc: new Date().toISOString(), ...channelAfter });
  log('');
  log('channel after: ' + JSON.stringify(channelAfter));
  const deltaLocal = Math.round((channelBefore.localCkb - channelAfter.localCkb) * 1e8) / 1e8;
  const deltaRemote = Math.round((channelAfter.remoteCkb - channelBefore.remoteCkb) * 1e8) / 1e8;
  log(`channel movement: owner local -${deltaLocal} CKB, recipient remote +${deltaRemote} CKB`);
  assert(deltaLocal >= 4.5 && deltaLocal <= 4.55, `channel owner local balance decreased by about 4.5 CKB for the three $1.50 live payments (measured -${deltaLocal} CKB)`);
  assert(Math.abs(deltaLocal - deltaRemote) < 0.00000001, 'owner local decrease equals recipient remote increase on the channel');

  const settled = payResponses.filter((p) => p.httpStatus === 200 && p.body?.status === 'settled');
  const refused = payResponses.filter((p) => p.httpStatus === 403 && p.body?.status === 'refused');
  assert(settled.length === 3 && settled.every((p) => p.body.mode === 'live' && /^0x[0-9a-f]{64}$/i.test(String(p.body.paymentHash))), 'three live settled payments were made through the UI across three fresh wallets');
  assert(refused.length === 4 && refused.filter((p) => p.body.ruleTriggered === 'KEY_TAP_LIMIT').length === 3 && refused.filter((p) => p.body.ruleTriggered === 'KEY_FROZEN').length === 1, 'four policy refusals (three KEY_TAP_LIMIT + one KEY_FROZEN) were returned through the UI');
  assert(new Set(settled.map((p) => p.body.paymentHash)).size === 3, 'the three live payment hashes are distinct');
  log('');
  log('expected pre-session 401 probes (ignored in console filter): ' + JSON.stringify(authProbes));
  assert(authProbes.every((p) => p.method === 'GET' && p.url === '<local-kivo>/api/wallet/session'), 'the only HTTP 401 responses were expected GET /api/wallet/session probes before a session cookie existed');
  log('');
  log('console/page errors (after filtering expected 403 refusals and the pre-session 401 probe): ' + JSON.stringify(errors));
  assert(errors.length === 0, 'no console or page errors during the live UI run');
  log('');
  log(`LIVE TESTNET UI CHECK PASSED (${checks.length} assertions)`);
} catch (error) {
  failure = error;
  log('');
  log('FAILED: ' + (error instanceof Error ? error.stack || error.message : String(error)));
  log('console/page errors so far: ' + JSON.stringify(errors));
  log('pay responses so far: ' + JSON.stringify(payResponses));
  try {
    channelAfter = await channelSnapshot();
    channelTimeline.push({ label: 'after failure', atUtc: new Date().toISOString(), ...channelAfter });
  } catch {
    /* ignore */
  }
} finally {
  await browser.close().catch(() => {});
}

const settledPayments = payResponses.filter((p) => p.httpStatus === 200 && p.body?.status === 'settled');
const refusedPayments = payResponses.filter((p) => p.httpStatus === 403 && p.body?.status === 'refused');
const run = {
  kind: 'live-testnet post-guard UI run (synthetic verification personas; not customers)',
  startedAtUtc: nowUtc.toISOString(),
  finishedAtUtc: new Date().toISOString(),
  base: BASE,
  nodeInfo,
  channelBefore,
  channelAfter,
  channelTimeline,
  wallets,
  settledPayments,
  refusedPayments,
  payResponses,
  expectedAuthProbes: authProbes,
  checks,
  errors,
  result: failure ? 'FAIL' : 'PASS',
};

const header = [
  'Kivo post-guard Live Fiber Testnet UI run',
  `Started (UTC): ${run.startedAtUtc}`,
  `Finished (UTC): ${run.finishedAtUtc}`,
  'Command: CHROME_PATH=<chromium> node scripts/live-testnet-check.mjs --out ' + path.relative(ROOT, OUT),
  'Target: local Kivo production build on localhost:3000 with two local fnn testnet nodes; synthetic verification personas (not customers).',
  'Testnet only; no real funds.',
  '',
];
writeFileSync(path.join(OUT, 'run-receipt.txt'), header.concat(logLines).join('\n') + '\n', 'utf8');
writeFileSync(path.join(OUT, 'live-run.json'), JSON.stringify(run, null, 2) + '\n', 'utf8');
writeFileSync(path.join(OUT, 'payments.json'), JSON.stringify({ settled: settledPayments, refused: refusedPayments }, null, 2) + '\n', 'utf8');

// Remove encrypted backup files from temp; sizes are recorded above.
try {
  for (const file of ['walletA-backup.kivo.txt', 'walletC-backup.kivo.txt']) {
    rmSync(path.join(BACKUPS, file), { force: true });
  }
} catch {
  /* ignore */
}

if (!failure) {
  const summary = [
    `LIVE RUN PASS | wallets=${wallets.length} settled=${settledPayments.length} refused=${refusedPayments.length} assertions=${checks.length}`,
    'settled hashes: ' + settledPayments.map((p) => `${p.body.paymentHash} (${p.body.latencyMs} ms, fee $${p.body.routingFeeUsd})`).join(' | '),
  ].join('\n');
  appendFileSync(path.join(OUT, 'run-receipt.txt'), summary + '\n', 'utf8');
  console.log(`\n${summary}`);
  console.log('receipts written: ' + path.relative(ROOT, OUT));
}
process.exitCode = failure ? 1 : 0;
