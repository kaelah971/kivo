#!/usr/bin/env node
/**
 * Capture the real app screens used by the Judge Tour, the "See the whole app"
 * screen map and docs/LANDING_PAGE.md.
 *
 *   npm run build
 *   node scripts/capture-tour.mjs
 *
 * What it does:
 * 1. Starts the local production build (`next start`) on a free port, unless
 *    TOUR_BASE_URL points at an already running instance.
 * 2. Opens headless Chromium (playwright-core + scripts/lib/find-chrome.mjs)
 *    at the mobile app viewport 390x844, DPR 2 (780x1688 pixels).
 * 3. Unlocks the seeded demo wallet with "Try the demo" (no passkey) and
 *    captures real states from the live UI:
 *      home, keys, keys-settled (after a real $1.50 sandbox spend and its
 *      receipt), keys-refused (after a real $12.00 refusal), activity, rules,
 *      rules-frozen (Panic Switch on), pay, corridor, restore (fresh context,
 *      no wallet), recovery, shop, savings, card, ckb.
 *    The floating in-app judge chip is hidden by CSS for these clean captures.
 * 4. Converts the PNGs to compressed WebP under public/tour/ via Pillow
 *    (scripts/lib/webp_pack.py) and checks per-file and total size.
 *
 * Demo data only: synthetic seeded names and amounts; no recovery phrases,
 * passkeys, tokens or real personal data appear in these screens.
 */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, statSync } from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { findChrome } from './lib/find-chrome.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = path.join(ROOT, 'public', 'tour');
const TMP_DIR = mkdtempSync(path.join(os.tmpdir(), 'kivo-tour-shots-'));
const PYTHON = process.env.PYTHON || 'python';
const CHIP_HIDE = '[data-testid="app-tour-bar"]{display:none!important}';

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
let baseUrl = (process.env.TOUR_BASE_URL || '').replace(/\/+$/, '');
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
  baseUrl = `http://127.0.0.1:${port}`;
  try {
    await waitForServer(baseUrl + '/');
  } catch (error) {
    server.kill();
    console.error(String(error));
    console.error(serverLog.slice(-1500));
    process.exit(1);
  }
}

const captured = [];
const problems = [];
const browser = await chromium.launch({ executablePath: chromePath, headless: true });

function watch(page, tag) {
  page.on('pageerror', (error) => problems.push(`[${tag}] pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() !== 'error') return;
    const text = message.text();
    // Expected Policy Layer 403 refusal network log from the real $12.00 tap.
    if (text.includes('status of 403') || text.includes('status of 401')) return;
    problems.push(`[${tag}] console: ${text}`);
  });
}

async function settle(page, ms = 450) {
  await page.waitForTimeout(ms);
}

async function hideChip(page) {
  await page.addStyleTag({ content: CHIP_HIDE }).catch(() => {});
}

async function snap(page, name) {
  await settle(page, 400);
  const file = path.join(TMP_DIR, `${name}.png`);
  await page.screenshot({ path: file, animations: 'disabled' });
  captured.push(name);
  console.log(`captured ${name}`);
}

async function go(page, route) {
  await page.goto(baseUrl + route, { waitUntil: 'load', timeout: 45000 });
  await page.evaluate(() => document.fonts?.ready).catch(() => {});
  await hideChip(page);
  await settle(page, 550);
}

try {
  /* ---------------- Unlocked demo wallet session ---------------- */
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    colorScheme: 'light',
    reducedMotion: 'reduce',
  });
  const page = await ctx.newPage();
  watch(page, 'demo');

  await page.goto(baseUrl + '/', { waitUntil: 'load', timeout: 60000 });
  await page.getByRole('button', { name: /Try the demo/i }).waitFor({ timeout: 60000 });
  await page.getByRole('button', { name: /Try the demo/i }).click();
  await page.getByText('Available balance').waitFor({ timeout: 45000 });
  await page.getByText('Sam (Uni Brother)').first().waitFor({ timeout: 15000 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await hideChip(page);
  await snap(page, 'home');

  // Keys: seeded allowance key
  await go(page, '/keys');
  await page.getByRole('heading', { name: 'Sam (Uni Brother)' }).waitFor({ timeout: 20000 });
  await snap(page, 'keys');

  // Real $1.50 in-cap spend -> Interactive Sandbox receipt
  await page.getByRole('button', { name: /Spend \$1\.50/ }).first().click();
  await page.getByRole('dialog').waitFor({ timeout: 20000 });
  await page.getByText('Payment settled').waitFor({ timeout: 20000 });
  await settle(page, 550);
  await snap(page, 'keys-settled');

  // Close receipt, then the real over-cap $12.00 tap -> refusal
  await page.getByRole('dialog').getByRole('button', { name: 'Close', exact: true }).click();
  await page.getByRole('dialog').waitFor({ state: 'detached', timeout: 10000 });
  await page.getByRole('button', { name: /Try \$12\.00/ }).first().click();
  const refusal = page.getByText(/Exceeds Sam \(Uni Brother\)'s \$10\.00 max per tap/i).first();
  await refusal.waitFor({ timeout: 20000 });
  await refusal.scrollIntoViewIfNeeded();
  await settle(page, 400);
  await snap(page, 'keys-refused');

  // Activity now lists the real settled + refused attempts
  await go(page, '/activity');
  await page.getByRole('heading', { name: 'Activity' }).first().waitFor({ timeout: 20000 });
  await snap(page, 'activity');

  // Wallet Rules (top) and Panic Switch ON state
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
  // Switch Panic back off so the remaining screens are in the default state.
  await panic.click();
  await page.getByText(/All keys are blocked right now/i).waitFor({ state: 'detached', timeout: 10000 });
  await settle(page, 350);

  // Pay (Send tab, saved contact Ada) and the corridor quote
  await go(page, '/pay?tab=send&to=Ada');
  await page.getByRole('heading', { name: 'Pay', exact: true }).first().waitFor({ timeout: 20000 });
  await snap(page, 'pay');
  await page.locator('#pay-amount').fill('25');
  await page.locator('#pay-amount').blur();
  await settle(page, 650);
  // Centre the cross-border quote box in the viewport for the corridor capture.
  await page.evaluate(() => {
    document
      .querySelector('[aria-label="Conversion to recipient currency"]')
      ?.scrollIntoView({ block: 'center' });
  });
  await settle(page, 550);
  await snap(page, 'corridor');

  // Recovery phrase (demo wallet explains no backup needed)
  await go(page, '/recovery');
  await page.getByRole('heading', { name: 'Recovery phrase' }).first().waitFor({ timeout: 20000 });
  await snap(page, 'recovery');

  // Shop, Savings, Card, CKB
  await go(page, '/shop');
  await page.getByRole('heading', { name: 'Open a shop' }).first().waitFor({ timeout: 20000 });
  await snap(page, 'shop');

  await go(page, '/savings');
  await page.getByRole('heading', { name: 'Savings' }).first().waitFor({ timeout: 20000 });
  await snap(page, 'savings');

  await go(page, '/card');
  await page.getByRole('heading', { name: 'Dollar Card' }).first().waitFor({ timeout: 20000 });
  await snap(page, 'card');

  await go(page, '/ckb');
  await page.getByRole('heading', { name: 'CKB' }).first().waitFor({ timeout: 20000 });
  await page.getByText(/no live CKB data/i).first().waitFor({ timeout: 25000 });
  await snap(page, 'ckb');

  await ctx.close();

  /* ---------------- Restore screen, fresh context with no wallet ---------------- */
  const freshCtx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    colorScheme: 'light',
    reducedMotion: 'reduce',
  });
  const fresh = await freshCtx.newPage();
  watch(fresh, 'restore');
  await fresh.goto(baseUrl + '/restore', { waitUntil: 'load', timeout: 45000 });
  await fresh.locator('#restore-phrase').waitFor({ timeout: 30000 });
  await fresh.evaluate(() => document.fonts?.ready).catch(() => {});
  await snap(fresh, 'restore');
  await freshCtx.close();

  await browser.close();

  if (problems.length > 0) {
    console.error('Browser problems during capture:');
    for (const line of problems) console.error('  ' + line);
    process.exitCode = 1;
  }

  /* ---------------- Pack to WebP ---------------- */
  mkdirSync(OUT_DIR, { recursive: true });
  const pack = spawnSync(
    PYTHON,
    [path.join(ROOT, 'scripts', 'lib', 'webp_pack.py'), TMP_DIR, OUT_DIR, '--quality', '72'],
    { cwd: ROOT, stdio: 'inherit' },
  );
  if (pack.status !== 0) {
    throw new Error(`webp_pack.py failed with exit code ${pack.status}`);
  }
  const totalBytes = captured.reduce((sum, name) => {
    const file = path.join(OUT_DIR, `${name}.webp`);
    return sum + (existsSync(file) ? statSync(file).size : 0);
  }, 0);
  console.log(`\nCaptured ${captured.length} screens from ${baseUrl} -> public/tour (${(totalBytes / 1024).toFixed(1)} KB)`);
} catch (error) {
  console.error('capture-tour failed:', error);
  process.exitCode = 1;
} finally {
  await browser.close().catch(() => {});
  if (server) server.kill();
  rmSync(TMP_DIR, { recursive: true, force: true });
}
