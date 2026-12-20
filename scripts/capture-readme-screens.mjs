#!/usr/bin/env node
/**
 * Capture the real app screens shown in README "The whole app in 60 seconds".
 *
 *   npm run build
 *   node scripts/capture-readme-screens.mjs
 *
 * What it does:
 * 1. Starts the local production build (`next start`) on a free port, unless
 *    README_BASE_URL points at an already-running server.
 * 2. Opens headless Chromium (playwright-core + scripts/lib/find-chrome.mjs) at a
 *    390x844 mobile viewport, DPR 2 (780x1688 px screenshots), reduced motion.
 * 3. Unlocks the seeded demo wallet with "Try the demo" (no passkey) and walk the
 *    real UI in demo mode: Home, Keys, Give an Allowance form, the allowed $1.50
 *    receipt, the refused $12.00 tap, Wallet Rules, Panic Switch on + frozen
 *    refusal, Pay scan/receive, corridor quote + corridor receipt, Add money,
 *    Activity, Recovery phrase, Shop (opening a test shop, till sale, stall + menu,
 *    staff phone pairing form), Savings + Family payout, Dollar Card before/after
 *    the test ID check, CKB, and the agent-key form + created agent key.
 * 4. Restore screens in clean contexts: the empty restore form, and a restore
 *    preview built from a throwaway synthetic wallet (virtual WebAuthn, funded with
 *    the Test Dollar faucet, one key, fresh backup download). The temporary phrase
 *    is only held in memory to unlock that backup in another clean context; it is
 *    never printed, logged or stored in the repo, and temp files live in the OS
 *    temp directory, deleted at the end. The preview screen does not show the
 *    phrase field.
 * 5. Packs the PNGs to WebP under docs/media/screens/ with scripts/lib/webp_pack.py
 *    (Pillow; quality 68, 140 KB per-file and 1.4 MB folder limits) and removes any
 *    stale images from that folder first only after every capture succeeds.
 *
 * Demo data only: the synthetic wallet is named "Demo Restore"; nothing here uses
 * a real wallet, real recovery phrase, passkey, token, cookie or personal data.
 */
import { spawn, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, rmSync, statSync } from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { findChrome } from './lib/find-chrome.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = path.join(ROOT, 'docs', 'media', 'screens');
const TMP_DIR = mkdtempSync(path.join(os.tmpdir(), 'kivo-readme-screens-'));
const PNG_DIR = path.join(TMP_DIR, 'png');
const PACKED_DIR = path.join(TMP_DIR, 'packed');
const PYTHON = process.env.PYTHON || 'python';
const VIEWPORT = { width: 390, height: 844 };

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.once('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

async function waitForServer(url, timeoutMs = 45000) {
  const started = Date.now();
  let lastError = null;
  while (Date.now() - started < timeoutMs) {
    try {
      const res = await fetch(url, { redirect: 'manual' });
      if (res.status < 500) return;
      lastError = new Error(`HTTP ${res.status}`);
    } catch (error) {
      lastError = error;
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`Server at ${url} did not answer in ${timeoutMs} ms: ${lastError}`);
}

const chromePath = findChrome();
if (!chromePath) {
  console.error('No Chromium/Chrome executable found. Set CHROME_PATH to one.');
  process.exit(2);
}

let server = null;
let baseUrl = (process.env.README_BASE_URL || '').replace(/\/+$/, '');
if (!baseUrl) {
  if (!existsSync(path.join(ROOT, '.next', 'BUILD_ID'))) {
    console.error('No production build found. Run `npm run build` first, then retry.');
    process.exit(2);
  }
  const port = await freePort();
  const nextBin = path.join(ROOT, 'node_modules', 'next', 'dist', 'bin', 'next');
  server = spawn(process.execPath, [nextBin, 'start', '-p', String(port), '-H', '127.0.0.1'], {
    cwd: ROOT,
    env: { ...process.env, NODE_ENV: 'production' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let serverLog = '';
  server.stdout.on('data', (chunk) => {
    serverLog += chunk.toString();
  });
  server.stderr.on('data', (chunk) => {
    serverLog += chunk.toString();
  });
  baseUrl = `http://localhost:${port}`;
  try {
    // Node's fetch may resolve localhost to ::1 first; the server listens on 127.0.0.1.
    await waitForServer(`http://127.0.0.1:${port}/`);
  } catch (error) {
    server.kill();
    console.error(String(error));
    console.error(serverLog.slice(-1500));
    process.exit(1);
  }
}

mkdirSync(PNG_DIR, { recursive: true });
const captured = [];
const problems = [];
let done = false;
// WebAuthn needs a domain (localhost), not an IP; local captures use localhost.
// Optional README_BASE_URL=https://kivo-ashen.vercel.app + HOSTED_IP=64.29.17.67
// captures the same gallery from the hosted production deployment.
const resolverRules = ['MAP localhost 127.0.0.1'];
if (process.env.HOSTED_IP) resolverRules.push(`MAP kivo-ashen.vercel.app ${process.env.HOSTED_IP}`);
const browser = await chromium.launch({
  executablePath: chromePath,
  headless: true,
  args: [`--host-resolver-rules=${resolverRules.join(', ')}`],
});

function watch(page, tag) {
  page.on('pageerror', (error) => problems.push(`[${tag}] pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() !== 'error') return;
    const text = message.text();
    // Expected Policy Layer refusals and pre-session probes log HTTP statuses.
    if (text.includes('status of 403') || text.includes('status of 401')) return;
    problems.push(`[${tag}] console: ${text}`);
  });
}

async function settle(page, ms = 450) {
  await page.waitForTimeout(ms);
}

async function snap(page, name) {
  await settle(page, 420);
  const file = path.join(PNG_DIR, `${name}.png`);
  await page.screenshot({ path: file, animations: 'disabled' });
  captured.push(name);
  console.log(`captured ${name}`);
}

async function go(page, route) {
  await page.goto(baseUrl + route, { waitUntil: 'load', timeout: 45000 });
  await page.evaluate(() => document.fonts?.ready).catch(() => {});
  await settle(page, 550);
}

async function closeSheet(page) {
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Close', exact: true }).click();
  await dialog.waitFor({ state: 'detached', timeout: 10000 });
  await settle(page, 250);
}

/** App toasts last 2.4 s; wait them out so they do not cover the screen we capture. */
async function waitToast(page) {
  await page.waitForTimeout(2600);
}

async function newContext(tag, extra = {}) {
  const context = await browser.newContext({
    viewport: VIEWPORT,
    deviceScaleFactor: 2,
    colorScheme: 'light',
    reducedMotion: 'reduce',
    ...extra,
  });
  const page = await context.newPage();
  watch(page, tag);
  return { context, page };
}

try {
  /* ================= Demo wallet: unlocked with "Try the demo" ================= */
  const { context: demoCtx, page } = await newContext('demo');
  await page.goto(baseUrl + '/', { waitUntil: 'load', timeout: 60000 });
  await page.getByRole('button', { name: /Try the demo/i }).waitFor({ timeout: 60000 });
  await page.getByRole('button', { name: /Try the demo/i }).click();
  await page.getByText('Available balance').waitFor({ timeout: 45000 });
  await page.getByText('Sam (Uni Brother)').first().waitFor({ timeout: 15000 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await settle(page, 650);
  await snap(page, 'home');

  /* ---------------- Keys, Allowance form, $1.50 receipt, $12 refusal ---------------- */
  await go(page, '/keys');
  await page.getByRole('heading', { name: 'Sam (Uni Brother)' }).waitFor({ timeout: 20000 });
  await snap(page, 'keys');

  await page.getByRole('button', { name: /Give an Allowance/i }).first().click();
  await page.getByRole('dialog').waitFor({ timeout: 8000 });
  await page.getByText('Give out a key, not your wallet.').first().waitFor({ timeout: 8000 });
  await page.locator('#key-label').fill('Demo Niece');
  await settle(page, 450);
  await snap(page, 'allowance-form');
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel', exact: true }).click();
  await page.getByRole('dialog').waitFor({ state: 'detached', timeout: 8000 });
  await settle(page, 250);

  await page.getByRole('button', { name: /Spend \$1\.50/ }).first().click();
  await page.getByRole('dialog').waitFor({ timeout: 20000 });
  await page.getByText('Payment settled').waitFor({ timeout: 20000 });
  await settle(page, 550);
  await snap(page, 'keys-settled');
  await closeSheet(page);

  await page.getByRole('button', { name: /Try \$12\.00/ }).first().click();
  const refusal = page.getByText(/Exceeds Sam \(Uni Brother\)'s \$10\.00 max per tap/i).first();
  await refusal.waitFor({ timeout: 20000 });
  await refusal.scrollIntoViewIfNeeded();
  await settle(page, 400);
  await snap(page, 'keys-refused');

  /* ---------------- Wallet Rules, Panic Switch, frozen refusal ---------------- */
  await go(page, '/me/rules');
  await page.getByRole('heading', { name: 'Wallet Rules' }).first().waitFor({ timeout: 20000 });
  await snap(page, 'rules');

  const panic = page.getByRole('switch', { name: /Panic switch/i });
  await panic.scrollIntoViewIfNeeded();
  await settle(page, 350);
  await panic.click();
  await page.getByText(/All keys are blocked right now/i).waitFor({ timeout: 10000 });
  await settle(page, 450);
  await snap(page, 'rules-frozen');

  await go(page, '/keys');
  await page.getByText(/Panic Freeze is ON/i).first().waitFor({ timeout: 20000 });
  await page.getByRole('button', { name: /Spend \$1\.50/ }).first().click();
  const frozen = page.getByText(/Panic Freeze is active in Wallet Rules/i).first();
  await frozen.waitFor({ timeout: 20000 });
  await frozen.scrollIntoViewIfNeeded();
  await settle(page, 400);
  await snap(page, 'frozen-refusal');

  // Turn Panic Switch back off so later screens use the normal demo state.
  await go(page, '/me/rules');
  await page.getByRole('heading', { name: 'Wallet Rules' }).first().waitFor({ timeout: 20000 });
  const panicOff = page.getByRole('switch', { name: /Panic switch/i });
  await panicOff.scrollIntoViewIfNeeded();
  await settle(page, 350);
  await panicOff.click();
  await page.getByText(/All keys are blocked right now/i).waitFor({ state: 'detached', timeout: 10000 });
  await settle(page, 350);

  /* ---------------- Pay: Scan, Receive Kivo Code, Fibre invoice ---------------- */
  await go(page, '/pay?tab=scan');
  await page.getByRole('heading', { name: 'Pay', exact: true }).first().waitFor({ timeout: 20000 });
  await settle(page, 900);
  await snap(page, 'pay-scan');

  await go(page, '/pay?tab=receive');
  await page.getByText('Your Kivo Code').first().waitFor({ timeout: 20000 });
  await page
    .waitForFunction(
      () => {
        const button = Array.from(document.querySelectorAll('button')).find((b) =>
          (b.textContent || '').includes('Copy link'),
        );
        return Boolean(button && !button.disabled);
      },
      undefined,
      { timeout: 20000 },
    )
    .catch(() => {});
  await settle(page, 600);
  await page.evaluate(() => {
    const label = Array.from(document.querySelectorAll('span')).find(
      (el) => (el.textContent || '').trim() === 'Your Kivo Code',
    );
    label?.scrollIntoView({ block: 'start' });
    window.scrollBy(0, -16);
  });
  await settle(page, 500);
  await snap(page, 'pay-receive');

  const invoiceBadge = page.getByText('Interactive Sandbox invoice').first();
  await invoiceBadge.waitFor({ timeout: 20000 });
  await page.evaluate(() => {
    const el = Array.from(document.querySelectorAll('span')).find((s) =>
      (s.textContent || '').includes('Interactive Sandbox invoice'),
    );
    el?.scrollIntoView({ block: 'center' });
  });
  await settle(page, 500);
  await snap(page, 'receive-invoice');

  /* ---------------- Add money sheet (demo mode faucet) ---------------- */
  await go(page, '/');
  await page.getByText('Available balance').waitFor({ timeout: 20000 });
  await page.getByRole('button', { name: 'Add money', exact: true }).click();
  await page.getByRole('dialog').waitFor({ timeout: 8000 });
  await page.getByText('Demo mode').first().waitFor({ timeout: 8000 });
  await settle(page, 550);
  await snap(page, 'add-money');
  await closeSheet(page);

  /* ---------------- Savings: Personal pot, Family payout plan ---------------- */
  await go(page, '/savings');
  await page.getByRole('heading', { name: 'Savings', exact: true }).first().waitFor({ timeout: 20000 });
  await settle(page, 350);
  await snap(page, 'savings');
  await page.getByRole('tab', { name: 'Family' }).click();
  await page.getByText('In family savings').first().waitFor({ timeout: 10000 });
  await settle(page, 500);
  await snap(page, 'savings-family');
  // Family payout plan lives in the Withdraw action of the Family pot.
  await page.getByRole('tab', { name: 'Withdraw', exact: true }).click();
  await page.getByRole('heading', { name: 'Withdraw to the Kivo wallet' }).first().waitFor({ timeout: 10000 });
  await page.evaluate(() => {
    const label = Array.from(document.querySelectorAll('p')).find(
      (el) => (el.textContent || '').trim() === 'Family payout plan',
    );
    label?.scrollIntoView({ block: 'start' });
    window.scrollBy(0, -16);
  });
  await settle(page, 450);
  await snap(page, 'savings-payout');

  /* ---------------- Dollar Card: before and after the test ID check ---------------- */
  await go(page, '/card');
  await page.getByRole('heading', { name: 'Dollar Card', exact: true }).first().waitFor({ timeout: 20000 });
  await snap(page, 'card');
  await page.getByRole('button', { name: /Get my card/i }).click();
  await page.getByRole('dialog').waitFor({ timeout: 8000 });
  await page.getByRole('button', { name: /Run test ID check & get card/i }).click();
  await page.getByRole('dialog').waitFor({ state: 'detached', timeout: 15000 });
  await page.getByText(/Top up from Kivo/i).first().waitFor({ timeout: 15000 });
  await waitToast(page);
  await settle(page, 300);
  await snap(page, 'card-issued');

  /* ---------------- Corridor quote, then a $5 corridor send and its receipt ---------------- */
  await go(page, '/pay?tab=send&to=Ada');
  await page.getByRole('heading', { name: 'Pay', exact: true }).first().waitFor({ timeout: 20000 });
  await page.locator('#pay-amount').fill('25');
  await page.locator('#pay-amount').blur();
  await settle(page, 650);
  await page.evaluate(() => {
    document
      .querySelector('[aria-label="Conversion to recipient currency"]')
      ?.scrollIntoView({ block: 'center' });
  });
  await settle(page, 550);
  await snap(page, 'corridor');

  await page.locator('#pay-amount').fill('5');
  await page.locator('#pay-amount').blur();
  await settle(page, 550);
  const sendButton = page.getByRole('button', { name: /Send \$5\.00/ }).first();
  await sendButton.scrollIntoViewIfNeeded();
  await sendButton.click();
  await page.getByRole('dialog').waitFor({ timeout: 20000 });
  await page.getByText('Cross-border corridor').waitFor({ timeout: 20000 });
  await settle(page, 600);
  await snap(page, 'receipt-corridor');
  await closeSheet(page);

  /* ---------------- Activity with the real demo attempts ---------------- */
  await go(page, '/activity');
  await page.getByRole('heading', { name: 'Activity', exact: true }).first().waitFor({ timeout: 20000 });
  await snap(page, 'activity');

  /* ---------------- Recovery phrase (demo wallet note) ---------------- */
  await go(page, '/recovery');
  await page.getByRole('heading', { name: 'Recovery phrase', exact: true }).first().waitFor({ timeout: 20000 });
  await page.getByText(/Demo wallets don.t need a backup/i).first().waitFor({ timeout: 10000 });
  await snap(page, 'recovery');

  /* ---------------- Shop: landing, open test shop, till sale, stall + menu, terminal form ---------------- */
  await go(page, '/shop');
  await page.getByRole('heading', { name: 'Open a shop', exact: true }).first().waitFor({ timeout: 20000 });
  await snap(page, 'shop');

  await page.getByRole('button', { name: /Open my shop/i }).first().click();
  await page.getByRole('dialog').waitFor({ timeout: 8000 });
  await page.locator('#shop-name').fill('Demo Corner Shop');
  await page.locator('#shop-tagline').fill('Fresh every morning, round the corner');
  await page.getByRole('dialog').getByRole('button', { name: /Open my shop/i }).click();
  await page.getByRole('dialog').waitFor({ state: 'detached', timeout: 15000 });
  await page.getByText('Taken today').waitFor({ timeout: 15000 });
  await waitToast(page);

  await page.getByRole('tab', { name: 'Charge' }).click();
  await page.getByText('Till · test sale').waitFor({ timeout: 10000 });
  const keypad = page.getByRole('group', { name: 'Amount keypad' });
  for (const key of ['5', '.', '5']) {
    await keypad.getByRole('button', { name: key, exact: true }).click();
  }
  await page.locator('#shop-note').fill('Lunch');
  await settle(page, 450);
  await snap(page, 'shop-till');
  await page.getByRole('button', { name: /Charge \$5\.50/ }).click();
  // A settled till sale opens its receipt sheet; capture it, close it, then show Today.
  await page.getByRole('dialog').waitFor({ timeout: 15000 });
  await page.getByRole('dialog').getByText('Shop sale recorded').waitFor({ timeout: 15000 });
  await settle(page, 550);
  await snap(page, 'shop-sale-receipt');
  await closeSheet(page);
  await page.getByRole('tab', { name: 'Today' }).click();
  await page.getByText('Taken today').waitFor({ timeout: 10000 });
  await settle(page, 600);
  await snap(page, 'shop-today');

  // Stall: open it, add three menu items, capture the QR card and the menu.
  await page.getByRole('tab', { name: 'Stall' }).click();
  await page.getByRole('button', { name: /Open a stall/i }).click();
  await page.getByRole('dialog').waitFor({ timeout: 8000 });
  await page.getByRole('dialog').getByRole('button', { name: /Open my stall/i }).click();
  await page.getByRole('dialog').waitFor({ state: 'detached', timeout: 15000 });
  await page.getByText('Your stall').first().waitFor({ timeout: 10000 });
  for (const [name, price] of [
    ['Jollof rice', '8.50'],
    ['Grilled chicken', '6.00'],
    ['Fried plantain', '3.00'],
  ]) {
    await page.locator('#product-name').fill(name);
    await page.locator('#product-price').fill(price);
    await page.getByRole('button', { name: /Add to menu/i }).click();
    await settle(page, 350);
  }
  await waitToast(page);
  await page.evaluate(() => window.scrollTo(0, 0));
  await settle(page, 350);
  await snap(page, 'shop-stall');
  await page.evaluate(() => {
    const heading = Array.from(document.querySelectorAll('h3')).find((el) =>
      (el.textContent || '').startsWith('Menu ·'),
    );
    heading?.scrollIntoView({ block: 'start' });
    window.scrollBy(0, -20);
  });
  await settle(page, 450);
  await snap(page, 'shop-menu');

  // Staff phone terminal: More -> Terminals -> Pair a phone form (no code is shown).
  await page.getByRole('tab', { name: 'More' }).click();
  await page.getByText('Settings', { exact: true }).first().waitFor({ timeout: 10000 });
  await page.getByRole('button', { name: /Terminals/ }).click();
  await page.getByRole('dialog').waitFor({ timeout: 8000 });
  await page.getByRole('dialog').getByRole('button', { name: /Pair a phone/i }).click();
  await page.getByRole('dialog').getByRole('heading', { name: 'Pair a phone' }).waitFor({ timeout: 8000 });
  await settle(page, 500);
  await snap(page, 'shop-terminal');
  await closeSheet(page);

  /* ---------------- Agent key form + created agent key ---------------- */
  await go(page, '/keys');
  await page.getByRole('heading', { name: 'Sam (Uni Brother)' }).waitFor({ timeout: 20000 });
  await page.getByRole('button', { name: /New Agent Key/i }).first().click();
  await page.getByRole('dialog').waitFor({ timeout: 8000 });
  await page.getByText('A capped key for your AI agent').first().waitFor({ timeout: 8000 });
  await page.locator('#key-label').fill('Claude Research Agent');
  await settle(page, 450);
  await snap(page, 'keys-agent-form');
  await page.getByRole('dialog').getByRole('button', { name: /Create key/i }).click();
  await page.getByRole('dialog').waitFor({ state: 'detached', timeout: 10000 });
  const agentHeading = page.getByRole('heading', { name: 'Agent keys' }).first();
  await agentHeading.waitFor({ timeout: 10000 });
  await agentHeading.scrollIntoViewIfNeeded();
  await waitToast(page);
  await agentHeading.scrollIntoViewIfNeeded();
  await settle(page, 350);
  await snap(page, 'keys-agent');

  /* ---------------- CKB / Fiber page in Interactive Sandbox ---------------- */
  await go(page, '/ckb');
  await page.getByRole('heading', { name: 'CKB', exact: true }).first().waitFor({ timeout: 20000 });
  await page.getByText(/no live CKB data/i).first().waitFor({ timeout: 25000 });
  await snap(page, 'ckb');

  await demoCtx.close();

  /* ================= Restore form (clean context, no wallet) ================= */
  const { context: formCtx, page: formPage } = await newContext('restore-form');
  await formPage.goto(baseUrl + '/restore', { waitUntil: 'load', timeout: 45000 });
  await formPage.locator('#restore-phrase').waitFor({ timeout: 30000 });
  await formPage.evaluate(() => document.fonts?.ready).catch(() => {});
  await settle(formPage, 550);
  await snap(formPage, 'restore');
  await formCtx.close();

  /* ================= Restore preview: throwaway synthetic wallet + backup ================= */
  const backupPath = path.join(TMP_DIR, 'synthetic-demo-restore.kivo.txt');
  const { context: synthCtx, page: synthPage } = await newContext('synthetic-wallet', {
    acceptDownloads: true,
  });
  const cdp = await synthCtx.newCDPSession(synthPage);
  await cdp.send('WebAuthn.enable', { enableUI: false });
  await cdp.send('WebAuthn.addVirtualAuthenticator', {
    options: {
      protocol: 'ctap2',
      transport: 'internal',
      hasResidentKey: true,
      hasUserVerification: true,
      isUserVerified: true,
      automaticPresenceSimulation: true,
    },
  });
  await synthPage.goto(baseUrl + '/', { waitUntil: 'load', timeout: 60000 });
  await synthPage.getByRole('button', { name: /Create my wallet/i }).waitFor({ timeout: 30000 });
  await synthPage.getByRole('button', { name: /Create my wallet/i }).click();
  await synthPage.getByRole('heading', { name: /What should people call you/i }).waitFor({ timeout: 15000 });
  await synthPage.locator('#onboard-name').fill('Demo Restore');
  await synthPage.getByRole('radio', { name: /USD/i }).click();
  await synthPage.getByRole('button', { name: /Create with my passkey/i }).click();
  await synthPage.getByRole('button', { name: /I.ve saved my recovery phrase/i }).waitFor({ timeout: 30000 });
  await synthPage.getByRole('button', { name: /I.ve saved my recovery phrase/i }).click();
  await synthPage.getByText('Available balance').waitFor({ timeout: 30000 });

  // Fund the synthetic wallet from the Test Dollars faucet and add one key so the preview has content.
  await synthPage.goto(baseUrl + '/faucet', { waitUntil: 'load', timeout: 45000 });
  await synthPage
    .getByRole('group', { name: 'Top-up amount' })
    .getByRole('button', { name: '$25', exact: true })
    .click();
  await synthPage.getByRole('button', { name: /Add \$25\.00 Test Dollars/i }).click();
  await synthPage.getByRole('heading', { name: 'Test Dollars added' }).waitFor({ timeout: 15000 });
  await synthPage.getByRole('button', { name: 'Done' }).click();
  await settle(synthPage, 400);

  await synthPage.goto(baseUrl + '/keys', { waitUntil: 'load', timeout: 45000 });
  await synthPage.getByRole('button', { name: /Give an Allowance/i }).first().waitFor({ timeout: 20000 });
  await synthPage.getByRole('button', { name: /Give an Allowance/i }).first().click();
  await synthPage.getByRole('dialog').waitFor({ timeout: 8000 });
  await synthPage.locator('#key-label').fill('Demo Nephew');
  await synthPage.getByRole('dialog').getByRole('button', { name: /Create key/i }).click();
  await synthPage.getByRole('dialog').waitFor({ state: 'detached', timeout: 10000 });
  await synthPage.getByRole('heading', { name: 'Demo Nephew' }).waitFor({ timeout: 10000 });

  // Fresh encrypted backup of that synthetic wallet (kept only in OS temp, deleted below).
  await synthPage.goto(baseUrl + '/recovery', { waitUntil: 'load', timeout: 45000 });
  await synthPage.getByRole('heading', { name: 'Recovery phrase', exact: true }).first().waitFor({ timeout: 20000 });
  await synthPage.getByRole('button', { name: /Reveal recovery phrase/i }).click();
  const downloadPromise = synthPage.waitForEvent('download', { timeout: 25000 });
  await synthPage.getByRole('button', { name: /Download backup/i }).click();
  const download = await downloadPromise;
  await download.saveAs(backupPath);
  // Read the throwaway phrase into memory only; never print or persist it.
  const syntheticPhrase = await synthPage.evaluate(() => {
    const raw = localStorage.getItem('kivo.wallet.v3');
    if (!raw) return '';
    return JSON.parse(raw)?.data?.recovery?.phrase ?? '';
  });
  if (!syntheticPhrase || syntheticPhrase.split(' ').length !== 12) {
    throw new Error('Could not read the throwaway synthetic phrase for the restore preview.');
  }
  await synthCtx.close();

  const { context: previewCtx, page: previewPage } = await newContext('restore-preview');
  await previewPage.goto(baseUrl + '/restore', { waitUntil: 'load', timeout: 45000 });
  await previewPage.locator('#restore-phrase').waitFor({ timeout: 30000 });
  await previewPage.locator('#restore-phrase').fill(syntheticPhrase);
  await previewPage.locator('#restore-file').setInputFiles(backupPath);
  await previewPage.getByText('Encrypted file').first().waitFor({ timeout: 10000 });
  await previewPage.getByRole('button', { name: /Unlock my backup/i }).click();
  await previewPage.getByText('Backup unlocked').first().waitFor({ timeout: 30000 });
  await settle(previewPage, 550);
  // The preview replaces the phrase form; assert no phrase field is on screen.
  if ((await previewPage.locator('#restore-phrase').count()) !== 0) {
    throw new Error('Restore preview still shows the phrase field; refusing to capture.');
  }
  await snap(previewPage, 'restore-preview');
  await previewCtx.close();

  await browser.close();

  if (problems.length > 0) {
    console.error('Browser problems during capture:');
    for (const line of problems) console.error('  ' + line);
    throw new Error(`${problems.length} browser console/page error(s) during capture`);
  }

  /* ================= Pack to WebP and replace docs/media/screens ================= */
  const pack = spawnSync(
    PYTHON,
    [
      path.join(ROOT, 'scripts', 'lib', 'webp_pack.py'),
      PNG_DIR,
      PACKED_DIR,
      '--quality',
      '68',
      '--max-width',
      '660',
      '--max-kb',
      '140',
      '--max-total-kb',
      '1400',
    ],
    { cwd: ROOT, stdio: 'inherit' },
  );
  if (pack.status !== 0) {
    throw new Error(`webp_pack.py failed with exit code ${pack.status}`);
  }
  rmSync(OUT_DIR, { recursive: true, force: true });
  mkdirSync(path.dirname(OUT_DIR), { recursive: true });
  cpSync(PACKED_DIR, OUT_DIR, { recursive: true });
  const totalBytes = captured.reduce((sum, name) => sum + statSync(path.join(OUT_DIR, `${name}.webp`)).size, 0);
  console.log(`\nCaptured ${captured.length} screens from ${baseUrl} -> docs/media/screens (${(totalBytes / 1024).toFixed(1)} KB)`);
  done = true;
} catch (error) {
  console.error('capture-readme-screens failed:', error);
  process.exitCode = 1;
} finally {
  await browser.close().catch(() => {});
  if (server) server.kill();
  if (done) {
    rmSync(TMP_DIR, { recursive: true, force: true });
  } else {
    console.error(`Capture temp files kept for inspection at ${TMP_DIR}`);
  }
}
