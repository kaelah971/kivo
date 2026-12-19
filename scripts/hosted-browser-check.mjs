#!/usr/bin/env node
/**
 * Headless Chromium check of the deployed Kivo site.
 *
 * Requires `playwright-core` (devDependency) and a Chromium/Chrome binary:
 *   CHROME_PATH=/path/to/chrome node scripts/hosted-browser-check.mjs --write-receipts
 *
 * Optional: HOSTED_IP=64.29.17.67 pins the hosted hostname for Chromium when
 * local DNS/anycast is slow. Targets https://kivo-ashen.vercel.app by default
 * (override with HOSTED_BASE).
 *
 * Checks desktop (1440x900) and mobile (390x844, 430x932) layouts, the film
 * section and Release assets, and the "Try the demo" flow (no passkey):
 * $1.50 settles in Interactive Sandbox, $12.00 is refused, Freeze blocks the
 * next spend, and the server-side session spent/balance/frozen values update.
 */
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { findChrome } from './lib/find-chrome.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'evidence', 'receipts', 'hosted');
const SHOTS = path.join(OUT, 'screenshots');
const BASE = (process.env.HOSTED_BASE || 'https://kivo-ashen.vercel.app').replace(/\/+$/, '');
const FILM_URL = 'https://github.com/kaelah971/kivo/releases/download/demo-v2/kivo-demo.mp4';
const SRT_URL = 'https://github.com/kaelah971/kivo/releases/download/demo-v2/kivo-demo.srt';
const MP3_URL = 'https://github.com/kaelah971/kivo/releases/download/demo-v2/kivo-demo-voiceover.mp3';
const REAL_HASH = '0xb3ff2c7b6aa81761e999c2f9011d0bea895fff2fbb408d469e25397a3b8eea3e';
const args = new Set(process.argv.slice(2));
const writeReceipts = args.has('--write-receipts');

const chromePath = findChrome();
if (!chromePath) {
  console.error('No Chromium/Chrome executable found. Set CHROME_PATH to one.');
  process.exit(2);
}

const launchArgs = process.env.HOSTED_IP ? [`--host-resolver-rules=MAP kivo-ashen.vercel.app ${process.env.HOSTED_IP}`] : [];
const browser = await chromium.launch({ executablePath: chromePath, headless: true, args: launchArgs });
const lines = [];
const passed = [];
const errors = [];
const payResponses = [];
const authProbes = [];

function log(s = '') {
  lines.push(s);
  console.log(s);
}
function assert(cond, message) {
  if (!cond) throw new Error('ASSERT FAILED: ' + message);
  passed.push(message);
  log('ok - ' + message);
}
function watch(page, tag) {
  page.on('pageerror', (e) => errors.push(`[${tag}] pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    const t = m.text();
    if (t.includes('status of 403')) return; // expected Policy Layer refusal network log
    if (t.includes('status of 401')) return; // expected pre-session GET /api/wallet/session probe; asserted via authProbes
    errors.push(`[${tag}] console: ${t}`);
  });
  page.on('response', async (res) => {
    if (res.status() === 401) {
      authProbes.push({ context: tag, atUtc: new Date().toISOString(), method: res.request().method(), url: res.url().replace(BASE, '<hosted>') });
    }
    if (!res.url().includes('/api/fiber/pay')) return;
    let body = null;
    try {
      body = await res.json();
    } catch {
      body = null;
    }
    payResponses.push({
      url: res.url(),
      status: res.status(),
      requestMethod: res.request().method(),
      body,
    });
  });
}
async function shot(page, name) {
  await page.waitForTimeout(350);
  if (!writeReceipts) {
    log(`(screenshot ${name} skipped; pass --write-receipts to save it)`);
    return;
  }
  mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, name + '.jpg'), type: 'jpeg', quality: 82 });
  log(`shot screenshots/${name}.jpg`);
}
async function waitForPayCount(n) {
  for (let i = 0; i < 60; i += 1) {
    if (payResponses.length >= n) return;
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`timed out waiting for /api/fiber/pay response #${n}`);
}
async function serverSession(page) {
  return page.evaluate(async () => {
    const r = await fetch('/api/wallet/session', { credentials: 'same-origin', cache: 'no-store' });
    return { status: r.status, body: await r.json().catch(() => ({})) };
  });
}
function sessionView(s) {
  return {
    status: s.status,
    walletId: s.body?.session?.walletId,
    balanceUsd: s.body?.session?.balanceUsd,
    liveAuthorized: s.body?.session?.liveAuthorized,
    spentInPeriodUsd: s.body?.session?.keys?.[0]?.spentInPeriodUsd,
    frozen: s.body?.session?.keys?.[0]?.frozen,
  };
}
async function releaseProbe(ctx, url) {
  const res = await ctx.request.get(url, { headers: { Range: 'bytes=0-255' }, timeout: 60000, failOnStatusCode: false });
  return { url, status: res.status(), contentType: res.headers()['content-type'] || '', contentRange: res.headers()['content-range'] || '' };
}

let failure = null;
try {
  log(`Kivo hosted browser check`);
  log(`Recorded (UTC): ${new Date().toISOString()}`);
  log(`Target: ${BASE}`);
  log(`Playwright Chromium: ${browser.version()}${process.env.HOSTED_IP ? ` (host-resolver MAP ${process.env.HOSTED_IP})` : ''}`);
  log('');

  /* ---------------- Desktop landing + demo flow ---------------- */
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  watch(page, 'desktop');
  await page.goto(BASE + '/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.getByRole('button', { name: /Try the demo/i }).waitFor({ timeout: 60000 });
  await page.waitForTimeout(600);

  const landing = await page.evaluate(() => {
    const text = document.body.innerText;
    const pre = document.querySelector('#developers pre')?.innerText || '';
    const h1 = document.querySelector('h1');
    const img = document.querySelector('#film img');
    return {
      text,
      pre,
      h1: h1?.innerText.replace(/\n/g, ' / '),
      h1Size: h1 ? getComputedStyle(h1).fontSize : '',
      overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      emDashes: (text.match(/\u2014/g) || []).length,
      meta: document.querySelector('meta[name="description"]')?.content || '',
      filmHref: document.querySelector('#film a')?.getAttribute('href') || '',
      imgLoaded: img ? img.complete && img.naturalWidth : 0,
      filmLinks: Array.from(document.querySelectorAll('#film a')).map((a) => a.getAttribute('href')),
      topPill: document.querySelector('a[href="#film"]')?.innerText || '',
      filmLinkText: Array.from(document.querySelectorAll('a[href="#film"]')).map((a) => a.innerText.trim()),
    };
  });
  assert(landing.h1 === 'Give out a key, / not your wallet.', 'hosted H1 is Give out a key, not your wallet.');
  assert(landing.h1Size === '104px', 'desktop H1 is 104px');
  assert(landing.overflowX === 0, 'desktop: no horizontal overflow');
  assert(landing.emDashes === 0, 'desktop: no em dashes in landing copy');
  assert(landing.text.includes('Hosted demo runs in Interactive Sandbox') && landing.text.includes('Testnet build'), 'hero pill says Testnet build + Hosted demo runs in Interactive Sandbox');
  assert(!/Kivo settles on Fiber Testnet/i.test(landing.text), 'old hero claim "Kivo settles on Fiber Testnet" is absent');
  assert(landing.text.includes('See the live two-node Fiber Testnet run'), 'hero links to "See the live two-node Fiber Testnet run"');
  assert(landing.text.includes('Test Dollars only, no real money'), 'hero says "Test Dollars only, no real money"');
  assert(landing.filmHref === FILM_URL, 'film section links to the demo-v2 MP4 release asset');
  assert(landing.filmLinks.filter((h) => h === FILM_URL).length >= 2, 'film section has poster link + Watch the film button to the release MP4');
  assert(landing.filmLinks.some((h) => h === 'https://github.com/kaelah971/kivo/releases/tag/demo-v2'), 'film section links to the demo-v2 Release');
  assert(landing.meta.includes('Interactive Sandbox') && landing.meta.includes('Test Dollars only, no real money'), 'meta description names Interactive Sandbox and Test Dollars only');
  assert(!/Only you can move your money/i.test(landing.text), 'old security overclaim "Only you can move your money" is absent');
  assert(landing.text.includes('Your device, your passkey, your rules.'), 'security heading is Your device, your passkey, your rules.');
  assert(!/Limits that hold/i.test(landing.text), 'old "Limits that hold" is absent');
  assert(landing.text.includes('Rules checked before dispatch'), 'security point says Rules checked before dispatch');
  assert(landing.text.includes('One configured recipient in this build'), 'security point states single configured recipient node in this build');
  assert(landing.pre.includes(REAL_HASH) && landing.pre.includes('"recipientMode": "single_configured_demo_node"') && landing.pre.includes('"latencyMs": 205'), 'Charge tab shows real full live-run hash, latencyMs 205 and recipientMode');
  assert(!/"rules"\s*:/.test(landing.pre), 'Charge tab request sample has no rules field');
  assert(!/0x3f7a/i.test(landing.text), 'fake-looking 0x3f7a hash is absent');
  await shot(page, 'hosted-desktop-landing-top');
  await page.locator('#film').scrollIntoViewIfNeeded();
  await page.waitForTimeout(700);
  const posterW = await page.evaluate(() => document.querySelector('#film img')?.naturalWidth || 0);
  assert(posterW === 1920, 'film poster image loads on desktop (1920px wide)');
  await shot(page, 'hosted-desktop-film');

  // Release assets reachable from the browser request context
  const rel = [];
  for (const url of [FILM_URL, SRT_URL, MP3_URL]) {
    const r = await releaseProbe(ctx, url);
    rel.push(r);
    assert([200, 206].includes(r.status), `release asset reachable: ${url.split('/').pop()} -> HTTP ${r.status}`);
  }
  log('release probe: ' + JSON.stringify(rel));

  // Try the demo flow (no passkey)
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.getByRole('button', { name: /Try the demo/i }).click();
  await page.getByText('Available balance').waitFor({ timeout: 30000 });
  await page.getByText('$45.00 Test Dollars').waitFor({ timeout: 10000 });
  await page.getByText('Sam (Uni Brother)').first().waitFor({ timeout: 10000 });
  const demoState = await page.evaluate(() => ({
    real: localStorage.getItem('kivo.wallet.v3'),
    demo: localStorage.getItem('kivo.wallet.demo.v3'),
    passkey: localStorage.getItem('kivo.passkey.v2'),
    landing: !!document.querySelector('#top'),
  }));
  assert(demoState.real === null && demoState.demo !== null && demoState.passkey === null, 'Try the demo needs no passkey and stays in demo storage only');
  assert(!demoState.landing, 'Try the demo leaves the landing and opens the demo wallet Home');
  await shot(page, 'hosted-desktop-demo-home');

  let sess = null;
  for (let i = 0; i < 30; i += 1) {
    sess = await serverSession(page);
    if (sess.status === 200 && sess.body?.session) break;
    await page.waitForTimeout(200);
  }
  const sessionBefore = sessionView(sess);
  log('session before: ' + JSON.stringify(sessionBefore));
  assert(sess.status === 200 && sess.body.session.liveAuthorized === false, 'hosted demo opens a sandbox-only server session (liveAuthorized=false)');
  assert(sess.body.session.balanceUsd === 45 && sess.body.session.keys[0].spentInPeriodUsd === 1.5, 'hosted server session holds the snapshot (balance $45.00, Sam key spent $1.50)');

  // Keys -> Spend $1.50
  await page.getByRole('link', { name: /Keys/i }).first().click();
  await page.getByText('Family allowances').waitFor({ timeout: 10000 });
  await page.waitForTimeout(600);
  const beforePay = payResponses.length;
  await page.getByRole('button', { name: /Spend \$1\.50/i }).click();
  await page.getByText('Payment settled').waitFor({ timeout: 30000 });
  await waitForPayCount(beforePay + 1);
  const pay150 = payResponses[beforePay];
  log('pay $1.50 response: ' + JSON.stringify(pay150));
  assert(pay150.status === 200 && pay150.body.status === 'settled' && pay150.body.mode === 'sandbox', 'hosted $1.50 pay returns 200 settled in sandbox mode');
  assert(pay150.body.recipientMode === 'single_configured_demo_node', 'hosted $1.50 response includes recipientMode single_configured_demo_node');
  assert(/^0x[0-9a-f]{64}$/i.test(String(pay150.body.paymentHash)), 'hosted $1.50 response has a 64-hex sandbox payment hash');
  assert(Number.isFinite(pay150.body.latencyMs) && pay150.body.routingFeeUsd === 0, 'hosted $1.50 response has measured latency and zero fee');
  const receiptText = await page.getByRole('dialog').innerText();
  assert(/Interactive Sandbox/i.test(receiptText), 'receipt modal labels the hosted settlement Interactive Sandbox');
  assert(!/Live Fiber Testnet/i.test(receiptText), 'receipt modal does not claim Live Fiber Testnet');
  await shot(page, 'hosted-desktop-demo-receipt');
  await page.getByRole('button', { name: 'Done' }).click();
  await page.waitForTimeout(800);
  const sessionAfter150 = sessionView(await serverSession(page));
  log('session after $1.50: ' + JSON.stringify(sessionAfter150));
  assert(sessionAfter150.spentInPeriodUsd === 3 && sessionAfter150.balanceUsd === 43.5, 'server session spent moves 1.50 -> 3.00 and balance 45.00 -> 43.50');

  // Try $12.00 -> refused
  const beforeRefuse = payResponses.length;
  await page.getByRole('button', { name: /Try \$12\.00/i }).click();
  await page.getByText(/Exceeds Sam \(Uni Brother\)'s \$10\.00 max per tap/i).first().waitFor({ timeout: 20000 });
  await waitForPayCount(beforeRefuse + 1);
  const pay12 = payResponses[beforeRefuse];
  log('pay $12.00 response: ' + JSON.stringify(pay12));
  assert(pay12.status === 403 && pay12.body.status === 'refused' && pay12.body.ruleTriggered === 'KEY_TAP_LIMIT', 'hosted $12.00 spend on a $10.00 per-tap key is refused with 403 KEY_TAP_LIMIT');
  const sessionAfter12 = sessionView(await serverSession(page));
  log('session after $12 refusal: ' + JSON.stringify(sessionAfter12));
  assert(sessionAfter12.spentInPeriodUsd === 3 && sessionAfter12.balanceUsd === 43.5, '$12.00 refusal leaves spent 3.00 and balance 43.50 unchanged');
  await shot(page, 'hosted-desktop-demo-refused');

  // Freeze -> Spend $1.50 refused
  await page.getByRole('switch', { name: /Freeze Sam \(Uni Brother\)'s key/i }).click();
  for (let i = 0; i < 30; i += 1) {
    const s = await serverSession(page);
    if (s.body?.session?.keys?.[0]?.frozen === true) break;
    await page.waitForTimeout(200);
  }
  const sessionFrozen = sessionView(await serverSession(page));
  log('session after freeze toggle: ' + JSON.stringify(sessionFrozen));
  assert(sessionFrozen.frozen === true, 'Freeze switch syncs frozen=true to the sealed hosted server session');
  const beforeFrozenPay = payResponses.length;
  await page.getByRole('button', { name: /Spend \$1\.50/i }).click();
  await page.getByText(/key is frozen/i).first().waitFor({ timeout: 20000 });
  await waitForPayCount(beforeFrozenPay + 1);
  const payFrozen = payResponses[beforeFrozenPay];
  log('frozen pay response: ' + JSON.stringify(payFrozen));
  assert(payFrozen.status === 403 && payFrozen.body.status === 'refused' && payFrozen.body.ruleTriggered === 'KEY_FROZEN', 'frozen key spend is refused with 403 KEY_FROZEN');
  const sessionAfterFrozen = sessionView(await serverSession(page));
  log('session after frozen refusal: ' + JSON.stringify(sessionAfterFrozen));
  assert(sessionAfterFrozen.spentInPeriodUsd === 3 && sessionAfterFrozen.balanceUsd === 43.5, 'frozen refusal leaves spent 3.00 and balance 43.50 unchanged');
  await shot(page, 'hosted-desktop-demo-frozen');
  await ctx.close();

  /* ---------------- Mobile landing checks ---------------- */
  for (const [w, h, tag] of [
    [390, 844, '390'],
    [430, 932, '430'],
  ]) {
    const mctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    const m = await mctx.newPage();
    watch(m, `mobile${tag}`);
    await m.goto(BASE + '/', { waitUntil: 'domcontentloaded', timeout: 60000 });
    await m.getByRole('button', { name: /Try the demo/i }).waitFor({ timeout: 60000 });
    await m.waitForTimeout(500);
    const mm = await m.evaluate(() => {
      const text = document.body.innerText;
      const h1 = document.querySelector('h1');
      return {
        overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        h1Size: h1 ? getComputedStyle(h1).fontSize : '',
        emDashes: (text.match(/\u2014/g) || []).length,
        text,
      };
    });
    assert(mm.overflowX === 0, `mobile ${tag}px: no horizontal overflow`);
    assert(mm.h1Size === '44px', `mobile ${tag}px: H1 is 44px`);
    assert(mm.emDashes === 0, `mobile ${tag}px: no em dashes`);
    assert(mm.text.includes('Hosted demo runs in Interactive Sandbox') && mm.text.includes('Testnet build'), `mobile ${tag}px: hero shows Testnet build + Interactive Sandbox pill`);
    assert(mm.text.includes('Test Dollars only, no real money'), `mobile ${tag}px: hero says Test Dollars only, no real money`);
    assert(mm.text.includes('See the live two-node Fiber Testnet run'), `mobile ${tag}px: hero shows film link`);
    await m.locator('#film').scrollIntoViewIfNeeded();
    await m.waitForTimeout(700);
    const mp = await m.evaluate(() => ({
      w: document.querySelector('#film img')?.naturalWidth || 0,
      overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      filmHref: document.querySelector('#film a')?.getAttribute('href') || '',
    }));
    assert(mp.w === 1920, `mobile ${tag}px: film poster loads`);
    assert(mp.overflowX === 0, `mobile ${tag}px: film section has no horizontal overflow`);
    assert(mp.filmHref === FILM_URL, `mobile ${tag}px: film section links to the demo-v2 MP4`);
    await m.evaluate(() => window.scrollTo(0, 0));
    if (tag === '390') {
      await shot(m, 'hosted-mobile-390-landing-top');
      await m.locator('#film').scrollIntoViewIfNeeded();
      await m.waitForTimeout(500);
      await shot(m, 'hosted-mobile-390-film');
      await m.evaluate(() => window.scrollTo(0, 0));
      await m.getByRole('button', { name: /Try the demo/i }).click();
      await m.getByText('Available balance').waitFor({ timeout: 30000 });
      await m.getByText('$45.00 Test Dollars').waitFor({ timeout: 10000 });
      assert((await m.locator('#top').count()) === 0, 'mobile 390px: Try the demo opens the demo Home without a passkey');
      await shot(m, 'hosted-mobile-390-demo-home');
    }
    await mctx.close();
  }

  log('');
  log('HTTP /api/fiber/pay responses captured in this browser session:');
  log(JSON.stringify(payResponses, null, 2));
  log('');
  log('expected pre-session 401 probes (ignored in console filter): ' + JSON.stringify(authProbes));
  assert(authProbes.every((p) => p.method === 'GET' && p.url === '<hosted>/api/wallet/session'), 'the only HTTP 401 responses were expected GET /api/wallet/session probes before the sandbox session cookie existed');
  log('');
  log('console/page errors (after filtering expected 403 refusals and the pre-session 401 probe): ' + JSON.stringify(errors));
  assert(errors.length === 0, 'no console or page errors across desktop/mobile hosted flows');
  log('');
  log(`HOSTED BROWSER CHECK PASSED (${passed.length} assertions)`);
} catch (error) {
  failure = error;
  log('');
  log('FAILED: ' + (error instanceof Error ? error.message : String(error)));
  log('console/page errors so far: ' + JSON.stringify(errors));
  log('pay responses so far: ' + JSON.stringify(payResponses));
} finally {
  await browser.close().catch(() => {});
}

if (writeReceipts) {
  mkdirSync(OUT, { recursive: true });
  writeFileSync(path.join(OUT, 'hosted-playwright.txt'), lines.join('\n') + '\n', 'utf8');
}
process.exitCode = failure ? 1 : 0;
