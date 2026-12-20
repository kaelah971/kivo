#!/usr/bin/env node
/**
 * Headless Chromium check for Kivo's Judge Tour + "See the whole app" screen map.
 *
 * Modes:
 *   node scripts/tour-browser-check.mjs --serve --write-receipts
 *       Starts the local production build (`next start`, needs `npm run build`)
 *       on a free port and verifies the landing fast path, screen map, tour and
 *       every deep link. Writes evidence/receipts/tour/tour-check.txt + shots.
 *
 *   HOSTED_IP=64.29.17.67 node scripts/tour-browser-check.mjs \
 *       --base-url https://kivo-ashen.vercel.app --write-receipts --out evidence/receipts/hosted
 *       Runs the same checks against the deployed site (HOSTED_IP pins DNS).
 *
 * Requires playwright-core + a Chromium binary (scripts/lib/find-chrome.mjs).
 */
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { findChrome } from './lib/find-chrome.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
function arg(flag, fallback = null) {
  const i = argv.indexOf(flag);
  return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : fallback;
}
const WRITE = argv.includes('--write-receipts');
const SERVE = argv.includes('--serve');
const OUT_DIR = path.resolve(ROOT, arg('--out', 'evidence/receipts/tour'));
const SHOTS_DIR = path.join(OUT_DIR, 'shots');
let BASE = (arg('--base-url', process.env.TOUR_BASE || 'http://127.0.0.1:3000')).replace(/\/+$/, '');
const HOSTED = /^https:\/\/kivo-ashen\.vercel\.app$/.test(BASE);

const FILM_URL = 'https://github.com/kaelah971/kivo/releases/download/demo-v2/kivo-demo.mp4';
const DESKTOP = { width: 1440, height: 900 };
const MOBILE = { width: 390, height: 844 };
const ALLOWED_MODES = [
  'Interactive Sandbox',
  'Local Fiber Testnet (film/recorded)',
  'Test preview',
  'Simulated preview',
  'Roadmap',
];

const TOUR = [
  { id: 'home', n: 1, title: 'One wallet for the whole family', mode: 'Interactive Sandbox' },
  { id: 'keys', n: 2, title: 'Give out a key, not your wallet', mode: 'Interactive Sandbox' },
  { id: 'within-cap', n: 3, title: '$1.50 settles, and a receipt opens', mode: 'Interactive Sandbox' },
  { id: 'refusal', n: 4, title: '$12.00 is refused before anything moves', mode: 'Interactive Sandbox' },
  { id: 'rules', n: 5, title: 'Freeze every key in one tap', mode: 'Interactive Sandbox' },
  { id: 'pay', n: 6, title: 'Tap, scan, send or show your Kivo Code', mode: 'Interactive Sandbox' },
  { id: 'recovery', n: 7, title: 'Lose your phone, keep your wallet', mode: 'Interactive Sandbox' },
  { id: 'shop', n: 8, title: 'A till with limits you control', mode: 'Test preview' },
  { id: 'previews', n: 9, title: 'Savings and card stay honest previews', mode: 'Simulated preview' },
  { id: 'film', n: 10, title: 'Two local Fiber Testnet nodes, on film', mode: 'Local Fiber Testnet (film/recorded)' },
];

/** Screen-map cards that open an app screen: card id -> expected deep link. */
const SCREENS = {
  home: { surface: 'home', route: '/', tip: null, wait: 'Available balance' },
  keys: { surface: 'keys', route: '/keys', tip: null, wait: 'Sam (Uni Brother)' },
  rules: { surface: 'rules-freeze', route: '/me/rules', tip: 'freeze', wait: 'Panic Switch' },
  pay: { surface: 'pay', route: '/pay', tip: null, wait: 'Saved contacts', check: ['#pay-to', ''] },
  corridor: { surface: 'pay-corridor', route: '/pay', tip: 'corridor', wait: 'Saved contacts', check: ['#pay-to', 'Ada'] },
  activity: { surface: 'activity', route: '/activity', tip: 'activity', wait: 'Settled receipts and Policy Layer refusals' },
  restore: { surface: 'restore', route: '/restore', tip: 'restore', wait: 'Recovery phrase' },
  recovery: { surface: 'recovery', route: '/recovery', tip: 'recovery', wait: 'need a backup' },
  shop: { surface: 'shop', route: '/shop', tip: 'shop', wait: 'Open a shop' },
  savings: { surface: 'savings', route: '/savings', tip: 'savings', wait: 'In personal savings' },
  card: { surface: 'card', route: '/card', tip: 'card', wait: 'Dollar Card' },
  ckb: { surface: 'ckb', route: '/ckb', tip: 'ckb', wait: 'no live CKB data' },
};
const CARD_IDS = ['home', 'keys', 'rules', 'pay', 'corridor', 'activity', 'restore', 'recovery', 'shop', 'savings', 'card', 'ckb'];
/** Expected destination of each tour step's "Open this screen" action. */
const STEP_EXPECT = {
  home: SCREENS.home,
  keys: SCREENS.keys,
  'within-cap': { ...SCREENS.keys, surface: 'keys-within-cap', tip: 'within-cap' },
  refusal: { ...SCREENS.keys, surface: 'keys-refusal', tip: 'refusal' },
  rules: SCREENS.rules,
  pay: SCREENS.corridor,
  recovery: SCREENS.restore,
  shop: SCREENS.shop,
  previews: SCREENS.savings,
  film: { surface: 'film' },
};

const lines = [];
const passed = [];
const errors = [];
const unexpected = [];
let shotCount = 0;

function log(text = '') {
  lines.push(text);
  console.log(text);
}
function assert(condition, message) {
  if (!condition) throw new Error('ASSERT FAILED: ' + message);
  passed.push(message);
  log('ok - ' + message);
}
function watch(page, tag) {
  page.on('pageerror', (error) => unexpected.push(`[${tag}] pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() !== 'error') return;
    const text = message.text();
    if (text.includes('status of 403') || text.includes('status of 401')) return;
    if (text.includes('Failed to load resource') && /(403|401)/.test(text)) return;
    unexpected.push(`[${tag}] console: ${text}`);
  });
}
async function shot(page, name) {
  if (!WRITE) return;
  // Never capture a tour screenshot before its image has loaded and decoded.
  await page
    .evaluate(async () => {
      const imgs = Array.from(document.querySelectorAll('[data-testid="judge-tour"] img'));
      if (imgs.length === 0) return;
      await Promise.all(
        imgs.map(
          (img) =>
            new Promise((resolve) => {
              if (img.complete && img.naturalWidth > 0) return resolve();
              img.addEventListener('load', resolve, { once: true });
              img.addEventListener('error', resolve, { once: true });
              setTimeout(resolve, 8000);
            }),
        ),
      );
      await Promise.all(imgs.map((img) => (img.decode ? img.decode().catch(() => {}) : Promise.resolve())));
    })
    .catch(() => {});
  await page.waitForTimeout(80);
  mkdirSync(SHOTS_DIR, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS_DIR, name + '.jpg'), type: 'jpeg', quality: 70 });
  shotCount += 1;
}
function urlParts(page) {
  const u = new URL(page.url());
  return { path: u.pathname, search: u.search, params: u.searchParams, href: u.href };
}
async function waitText(page, text, timeout = 20000) {
  await page.getByText(text, { exact: false }).first().waitFor({ state: 'visible', timeout });
}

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
  while (Date.now() - started < timeoutMs) {
    try {
      const res = await fetch(url, { redirect: 'manual' });
      if (res.status < 500) return;
    } catch {
      /* retry */
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error('local server did not answer: ' + url);
}

const chromePath = findChrome();
if (!chromePath) {
  console.error('No Chromium/Chrome executable found. Set CHROME_PATH to one.');
  process.exit(2);
}

let server = null;
if (SERVE) {
  const port = await freePort();
  server = spawn(
    process.execPath,
    [path.join(ROOT, 'node_modules', 'next', 'dist', 'bin', 'next'), 'start', '-p', String(port), '-H', '127.0.0.1'],
    { cwd: ROOT, env: { ...process.env, NODE_ENV: 'production' }, stdio: ['ignore', 'pipe', 'pipe'] },
  );
  server.stdout.on('data', () => {});
  server.stderr.on('data', (chunk) => errors.push('next start: ' + chunk.toString().trim()));
  BASE = `http://127.0.0.1:${port}`;
  await waitForServer(BASE + '/');
}

const launchArgs = HOSTED && process.env.HOSTED_IP
  ? [`--host-resolver-rules=MAP kivo-ashen.vercel.app ${process.env.HOSTED_IP}`]
  : [];
const browser = await chromium.launch({ executablePath: chromePath, headless: true, args: launchArgs });

async function newPage(tag, viewport = DESKTOP, extra = {}) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1, ...extra });
  const page = await context.newPage();
  watch(page, tag);
  return { context, page };
}
async function gotoLanding(page, pathname = '/') {
  await page.goto(BASE + pathname, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.getByTestId('tour-cta-hero').waitFor({ state: 'visible', timeout: 60000 });
  await page.waitForTimeout(350);
}
async function tourStepId(page) {
  return page.getByTestId('judge-tour').getAttribute('data-step-id');
}
async function waitTourStep(page, id, timeout = 9000) {
  await page.waitForFunction(
    (expected) => document.querySelector('[data-testid="judge-tour"]')?.getAttribute('data-step-id') === expected,
    id,
    { timeout },
  );
}
async function openTourAndWait(page, trigger) {
  await trigger.click();
  await page.getByTestId('judge-tour').waitFor({ state: 'visible', timeout: 8000 });
}
function isUnlockedDemo(page) {
  return page.evaluate(() => {
    const demo = localStorage.getItem('kivo.wallet.demo.v3');
    const session = sessionStorage.getItem('kivo.session.v2');
    return Boolean(demo && session === 'demo');
  });
}
async function expectArrived(page, tag, expected, label) {
  await page.waitForURL(
    (url) => url.pathname === expected.route && (expected.tip ? url.searchParams.get('tip') === expected.tip : !url.searchParams.has('tip')),
    { timeout: 25000 },
  );
  const u = urlParts(page);
  assert(u.path === expected.route, `${label}: lands on ${expected.route}`);
  if (expected.tip) assert(u.params.get('tip') === expected.tip, `${label}: carries ?tip=${expected.tip}`);
  await waitText(page, expected.wait, 25000);
  assert(true, `${label}: target screen shows "${expected.wait}"`);
  if (expected.check) {
    const value = await page.locator(expected.check[0]).first().inputValue();
    assert(value === expected.check[1], `${label}: ${expected.check[0]} holds "${expected.check[1]}"`);
  }
  assert(await page.getByTestId('judge-tour').count() === 0, `${label}: tour dialog closed`);
  if (expected.route !== '/restore') {
    assert(await page.getByTestId('app-tour-chip').isVisible(), `${label}: unlocked demo app (judge chip visible)`);
  }
  assert(await isUnlockedDemo(page), `${label}: seeded demo wallet + demo session, no passkey`);
  if (expected.tip) {
    const tip = page.getByTestId('judge-tip');
    assert(await tip.isVisible(), `${label}: judge tip visible`);
    assert((await tip.getAttribute('data-tip-id')) === expected.tip, `${label}: tip id ${expected.tip}`);
  } else {
    assert((await page.getByTestId('judge-tip').count()) === 0, `${label}: no tip on a plain screen link`);
  }
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert(overflow === 0, `${label}: no horizontal overflow on arrival`);
}
async function expectFilmPopup(context, page, clickTarget, label) {
  // GitHub serves the MP4 as a download, so fulfil that one URL with a tiny
  // HTML page: the popup then lands on the exact release URL and we can assert
  // it without downloading the film. Asset reachability is probed by
  // scripts/hosted-browser-check.mjs.
  const handler = (route) =>
    route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>film</title>film' });
  await context.route(FILM_URL, handler);
  try {
    const popupPromise = context.waitForEvent('page', { timeout: 10000 });
    await clickTarget.click();
    const popup = await popupPromise;
    let ok = false;
    try {
      await popup.waitForURL((url) => url.href === FILM_URL, { timeout: 10000 });
      ok = true;
    } catch {
      ok = popup.url() === FILM_URL;
    }
    assert(ok, `${label}: opens the demo-v2 release MP4 URL in a new tab`);
    await popup.close().catch(() => {});
  } finally {
    await context.unroute(FILM_URL, handler).catch(() => {});
  }
}

let failure = null;
try {
  log('Kivo Judge Tour + screen map browser check');
  log(`Recorded (UTC): ${new Date().toISOString()}`);
  log(`Target: ${BASE}${HOSTED && process.env.HOSTED_IP ? ` (resolver MAP ${process.env.HOSTED_IP})` : ''}`);
  log(`Playwright Chromium: ${browser.version()}`);
  log('');

  /* ============ A. Landing page: fast path + screen map (desktop) ============ */
  log('--- A. Landing page: above-the-fold fast path and screen map (1440x900) ---');
  const desk = await newPage('landing-desktop', DESKTOP);
  await gotoLanding(desk.page);
  const land = await desk.page.evaluate(() => {
    const rect = (sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { top: Math.round(r.top + window.scrollY), bottom: Math.round(r.bottom + window.scrollY), left: Math.round(r.left), right: Math.round(r.right) };
    };
    const cards = Array.from(document.querySelectorAll('[data-testid^="screen-card-"]'));
    return {
      h1: document.querySelector('h1')?.innerText.replace(/\n/g, ' / '),
      text: document.body.innerText,
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      emDashes: (document.body.innerText.match(/\u2014/g) || []).length,
      vh: window.innerHeight,
      vw: window.innerWidth,
      tourHero: rect('[data-testid="tour-cta-hero"]'),
      tourHeader: rect('[data-testid="tour-cta-header"]'),
      fastPath: rect('[data-testid="fast-path"]'),
      fastPathButtons: Array.from(document.querySelectorAll('[data-testid="fast-path"] button')).map((b) => b.innerText.trim()),
      fastPathAll: document.querySelector('[data-testid="fastpath-all-screens"]')?.getAttribute('href'),
      mapTop: Math.round(document.querySelector('#app-map')?.getBoundingClientRect().top + window.scrollY),
      cards: cards.map((c) => ({
        id: c.getAttribute('data-testid').replace('screen-card-', ''),
        mode: c.getAttribute('data-mode'),
        modeLabel: c.querySelector('[data-mode]')?.innerText.trim(),
        title: c.querySelector('h3')?.innerText.trim(),
        img: c.querySelector('img')?.getAttribute('src') || null,
        imgW: c.querySelector('img')?.naturalWidth || 0,
        link: c.querySelector('[data-testid^="screen-open-"]')?.getAttribute('href') || null,
        linkTarget: c.querySelector('[data-testid^="screen-open-"]')?.getAttribute('data-target') || null,
        linkExternal: c.querySelector('a[target="_blank"]')?.getAttribute('href') || null,
        text: c.innerText,
      })),
    };
  });
  assert(land.h1 === 'Give out a key, / not your wallet.', 'landing: H1 unchanged');
  assert(land.overflow === 0, 'desktop landing: no horizontal overflow');
  assert(land.emDashes === 0, 'desktop landing: no em dashes in rendered copy');
  assert(land.text.includes('Hosted demo runs in Interactive Sandbox') && land.text.includes('Test Dollars only, no real money'), 'landing: mode pill and Test Dollars disclaimer preserved');
  assert(land.tourHero && land.tourHero.bottom <= land.vh && land.tourHero.left >= 0 && land.tourHero.right <= land.vw, 'desktop above the fold: "Take the 60-second tour" CTA fully in the first 900px');
  assert(land.tourHeader && land.tourHeader.right <= land.vw && land.tourHeader.top >= 0, 'desktop header: 60-sec tour trigger visible');
  assert(land.fastPath && land.fastPath.bottom <= land.vh, 'desktop above the fold: 60-second path row fully in the first 900px');
  assert(JSON.stringify(land.fastPathButtons) === JSON.stringify(['Keys & limits', '$1.50 settles', '$12.00 refused', 'Freeze everything', 'Fiber Testnet film']), 'fast path lists the five stops in order');
  assert(land.fastPathAll === '#app-map', 'fast path links to the screen map (#app-map)');
  assert(land.mapTop > 0 && land.cards.length === 14, 'screen map renders 14 cards (12 app screens + film + roadmap)');
  const cardById = Object.fromEntries(land.cards.map((c) => [c.id, c]));
  assert(CARD_IDS.every((id) => cardById[id]), 'screen map includes all 12 app-screen cards');
  assert(cardById.home.modeLabel === 'Interactive Sandbox' && cardById.keys.modeLabel === 'Interactive Sandbox' && cardById.rules.modeLabel === 'Interactive Sandbox', 'app-screen cards are tagged Interactive Sandbox');
  assert(cardById.shop.modeLabel === 'Test preview', 'shop card is tagged Test preview');
  assert(cardById.savings.modeLabel === 'Simulated preview' && cardById.card.modeLabel === 'Simulated preview' && cardById.corridor.modeLabel === 'Simulated preview', 'savings, card and corridor cards are tagged Simulated preview');
  assert(cardById.film.modeLabel === 'Local Fiber Testnet (film/recorded)', 'film card is tagged Local Fiber Testnet (film/recorded)');
  assert(cardById.roadmap.modeLabel === 'Roadmap' && !cardById.roadmap.link && !cardById.roadmap.img, 'roadmap card is tagged Roadmap with no link or screenshot');
  assert(cardById.film.linkExternal === FILM_URL, 'film card links to the release MP4');
  assert(ALLOWED_MODES.includes(cardById.home.modeLabel) && land.cards.every((c) => ALLOWED_MODES.includes(c.modeLabel)), 'every screen-map card uses one of the allowed mode labels');
  assert(land.cards.filter((c) => c.id !== 'film' && c.id !== 'roadmap').every((c) => /^\/\?demo=[a-z-]+$/.test(c.link || '')), 'every app card link is a shareable /?demo=<id> bootstrap href');
  assert(CARD_IDS.every((id) => cardById[id].link === `/?demo=${SCREENS[id].surface}`), 'every app card bootstrap href matches its surface id');
  assert(!land.cards.some((c) => /\bLive\b/.test(c.text.replace('Local Fiber Testnet (film/recorded)', '').replace('Live Fiber Testnet film', ''))), 'no screen-map card claims Live outside the film label');
  await shot(desk.page, 'desktop-landing-hero');

  // Scroll through the screen map and confirm every screenshot loads.
  for (const id of [...CARD_IDS, 'roadmap', 'film']) {
    const card = desk.page.getByTestId(`screen-card-${id}`);
    await card.scrollIntoViewIfNeeded();
    await desk.page.waitForTimeout(120);
  }
  // Lazy-loaded screenshots may still be arriving on a slow network.
  await desk.page.waitForFunction(
    () => {
      const imgs = Array.from(document.querySelectorAll('[data-testid^="screen-card-"] img'));
      return imgs.length === 13 && imgs.every((img) => img.complete && img.naturalWidth > 0);
    },
    undefined,
    { timeout: 25000 },
  ).catch(() => {});
  const loaded = await desk.page.evaluate(() =>
    Array.from(document.querySelectorAll('[data-testid^="screen-card-"] img')).map((img) => ({
      src: img.getAttribute('src'),
      complete: img.complete,
      w: img.naturalWidth,
      h: img.naturalHeight,
    })),
  );
  assert(loaded.length === 13, 'screen map has 13 screenshots + poster images (12 app cards, film poster; roadmap is text-only)');
  assert(loaded.every((i) => i.complete && i.w > 0), 'every screen-map image loads (naturalWidth > 0)');
  assert(loaded.filter((i) => i.src.startsWith('/tour/')).every((i) => i.w === 780 && i.h === 1688), 'all 12 app screenshots are the 780x1688 mobile captures');
  assert(loaded.some((i) => i.src === '/demo-poster.webp' && i.w === 1920), 'film card shows the 1920px demo poster');
  await desk.page.evaluate(() => document.querySelector('#app-map')?.scrollIntoView({ block: 'start' }));
  await desk.page.waitForTimeout(500);
  await shot(desk.page, 'desktop-landing-screen-map');
  assert(await desk.page.getByTestId('tour-cta-map').isVisible(), 'screen map has its own "Start the 60-second tour" button');

  /* ============ B. Tour interactions (desktop) ============ */
  log('');
  log('--- B. Tour interactions: open, steps, keyboard, pause/resume, backdrop, focus ---');
  await desk.page.evaluate(() => window.scrollTo(0, 0));
  await desk.page.waitForTimeout(250);
  // Autoplay starts when opened via the hero CTA.
  await desk.page.getByTestId('tour-cta-hero').click();
  await desk.page.getByTestId('judge-tour').waitFor({ state: 'visible', timeout: 8000 });
  assert((await tourStepId(desk.page)) === 'home', 'hero CTA opens the tour on step 1 (home)');
  assert((await desk.page.getByTestId('judge-tour-counter').innerText()).replace(/\s+/g, ' ').trim() === '1 / 10', 'tour shows the 1 / 10 counter');
  assert((await desk.page.getByTestId('judge-tour-title').innerText()) === 'One wallet for the whole family', 'step 1 title is correct');
  const roleInfo = await desk.page.evaluate(() => {
    const dialog = document.querySelector('[role="dialog"][aria-modal="true"]');
    const active = document.activeElement;
    return {
      hasDialog: Boolean(dialog),
      labelled: dialog?.getAttribute('aria-labelledby') === 'judge-tour-title',
      described: dialog?.getAttribute('aria-describedby') === 'judge-tour-body',
      focusInside: Boolean(dialog && active && dialog.contains(active)),
      bodyLocked: document.body.style.overflow === 'hidden',
      modes: Array.from(document.querySelectorAll('[data-testid="judge-tour"] [data-mode]')).map((el) => el.innerText.trim()),
    };
  });
  assert(roleInfo.hasDialog && roleInfo.labelled && roleInfo.described, 'tour is a labelled, described role=dialog aria-modal=true');
  assert(roleInfo.focusInside, 'focus moves into the tour dialog on open');
  assert(roleInfo.bodyLocked, 'page scroll is locked while the tour is open');
  assert(roleInfo.modes.includes('Interactive Sandbox'), 'step 1 carries the Interactive Sandbox mode tag');
  const u1 = urlParts(desk.page);
  assert(u1.params.get('tour') === '1' && u1.params.get('step') === 'home', 'opening the tour reflects /?tour=1&step=home');
  await desk.page.waitForTimeout(400);

  // It is autoplaying: wait for step 2 without touching anything.
  await waitTourStep(desk.page, 'keys', 8000);
  assert(true, 'autoplay advances from step 1 to step 2 (keys) on its own');
  assert((await desk.page.getByTestId('judge-tour-title').innerText()) === 'Give out a key, not your wallet', 'step 2 title updates with autoplay');
  assert(urlParts(desk.page).params.get('step') === 'keys', 'URL ?step= follows the autoplay step');

  // Pause/resume button.
  assert((await desk.page.getByTestId('judge-tour-play').getAttribute('aria-label')) === 'Pause tour', 'play button offers Pause while playing');
  await desk.page.getByTestId('judge-tour-play').click();
  assert((await desk.page.getByTestId('judge-tour-play').getAttribute('aria-label')) === 'Play tour', 'Pause switches the button to Play tour');
  await desk.page.waitForTimeout(6800);
  assert((await tourStepId(desk.page)) === 'keys', 'paused tour does not advance past step 2 after 6.8s');
  await desk.page.getByTestId('judge-tour-play').click();
  await waitTourStep(desk.page, 'within-cap', 8000);
  assert(true, 'Play resumes autoplay into step 3 (within-cap)');

  // Manual controls while playing: prev / dot / arrow keys.
  await desk.page.getByTestId('judge-tour-play').click(); // pause for deterministic manual checks
  await desk.page.getByTestId('judge-tour-next').click();
  assert((await tourStepId(desk.page)) === 'refusal', 'Next moves to step 4 (refusal)');
  assert((await desk.page.getByTestId('judge-tour-title').innerText()) === '$12.00 is refused before anything moves', 'refusal step title is correct');
  const refusalTag = await desk.page.evaluate(() => Array.from(document.querySelectorAll('[data-testid="judge-tour"] [data-mode]')).map((el) => el.innerText.trim()));
  assert(refusalTag.includes('Interactive Sandbox'), 'refusal step is labelled Interactive Sandbox');
  assert(urlParts(desk.page).params.get('step') === 'refusal', 'manual step change updates ?step=refusal');
  await desk.page.waitForFunction(
    () => {
      const img = document.querySelector('[data-testid="judge-tour"] img');
      return Boolean(img && img.complete && img.naturalWidth > 0);
    },
    undefined,
    { timeout: 8000 },
  );
  assert(true, 'tour step screenshot image is loaded when the step is shown');
  await shot(desk.page, 'desktop-tour-step-4');
  await desk.page.getByTestId('judge-tour-dot-shop').click();
  assert((await tourStepId(desk.page)) === 'shop', 'dot jumps to step 8 (shop)');
  const shopTag = await desk.page.evaluate(() => Array.from(document.querySelectorAll('[data-testid="judge-tour"] [data-mode]')).map((el) => el.innerText.trim()));
  assert(shopTag.includes('Test preview'), 'shop step is labelled Test preview');
  await desk.page.getByTestId('judge-tour-dot-previews').click();
  const prevTag = await desk.page.evaluate(() => Array.from(document.querySelectorAll('[data-testid="judge-tour"] [data-mode]')).map((el) => el.innerText.trim()));
  assert(prevTag.includes('Simulated preview'), 'previews step is labelled Simulated preview');
  await desk.page.getByTestId('judge-tour-dot-film').click();
  const filmTag = await desk.page.evaluate(() => Array.from(document.querySelectorAll('[data-testid="judge-tour"] [data-mode]')).map((el) => el.innerText.trim()));
  assert(filmTag.includes('Local Fiber Testnet (film/recorded)'), 'film step is labelled Local Fiber Testnet (film/recorded)');
  assert((await desk.page.getByTestId('judge-tour-title').innerText()) === 'Two local Fiber Testnet nodes, on film', 'film step title is correct');
  await desk.page.keyboard.press('ArrowLeft');
  assert((await tourStepId(desk.page)) === 'previews', 'ArrowLeft goes to the previous step');
  await desk.page.keyboard.press('ArrowRight');
  assert((await tourStepId(desk.page)) === 'film', 'ArrowRight goes to the next step');
  await desk.page.getByTestId('judge-tour-prev').click();
  assert((await tourStepId(desk.page)) === 'previews', 'Prev button goes to the previous step');
  await desk.page.getByTestId('judge-tour-dot-home').click();

  // Focus trap: Shift+Tab from the dialog wraps to the last control, Tab cycles inside the dialog.
  await desk.page.locator('[role="dialog"][aria-modal="true"]').focus();
  const trap = await desk.page.evaluate(() => document.activeElement === document.querySelector('[role="dialog"][aria-modal="true"]'));
  assert(trap, 'dialog itself can hold focus (tabIndex -1)');
  await desk.page.keyboard.press('Shift+Tab');
  const afterShiftTab = await desk.page.evaluate(() => ({
    label: document.activeElement?.getAttribute('aria-label') || document.activeElement?.textContent?.trim().slice(0, 30),
    inside: Boolean(document.querySelector('[role="dialog"][aria-modal="true"]')?.contains(document.activeElement)),
  }));
  assert(afterShiftTab.inside && afterShiftTab.label === 'Next step', 'Shift+Tab from the dialog wraps focus to the last control (Next)');
  for (let i = 0; i < 26; i += 1) await desk.page.keyboard.press('Tab');
  const stillInside = await desk.page.evaluate(() => Boolean(document.querySelector('[role="dialog"][aria-modal="true"]')?.contains(document.activeElement)));
  assert(stillInside, 'Tab keeps focus trapped inside the dialog across 26 presses');

  // Esc closes, cleans the URL and returns focus to the trigger.
  await desk.page.keyboard.press('Escape');
  await desk.page.getByTestId('judge-tour').waitFor({ state: 'detached', timeout: 5000 });
  assert(!urlParts(desk.page).params.has('tour') && !urlParts(desk.page).params.has('step'), 'Esc closes the tour and removes ?tour/?step from the URL');
  assert((await desk.page.evaluate(() => document.activeElement?.getAttribute('data-testid'))) === 'tour-cta-hero', 'focus returns to the hero trigger after Esc');
  assert((await desk.page.evaluate(() => document.body.style.overflow)) !== 'hidden', 'body scroll is restored after closing');

  // Backdrop click closes; focus returns to the header trigger.
  await openTourAndWait(desk.page, desk.page.getByTestId('tour-cta-header'));
  await waitText(desk.page, 'Kivo judge tour');
  await desk.page.getByTestId('judge-tour-backdrop').click({ position: { x: 8, y: 8 } });
  await desk.page.getByTestId('judge-tour').waitFor({ state: 'detached', timeout: 5000 });
  assert((await desk.page.evaluate(() => document.activeElement?.getAttribute('data-testid'))) === 'tour-cta-header', 'backdrop click closes the tour and returns focus to the header trigger');

  // Header CTA + close button + fast-path chip open the tour.
  await openTourAndWait(desk.page, desk.page.getByTestId('tour-cta-header'));
  await desk.page.getByTestId('judge-tour-close').click();
  await desk.page.getByTestId('judge-tour').waitFor({ state: 'detached', timeout: 5000 });
  assert(true, 'header 60-sec tour button opens and Close closes the tour');
  await openTourAndWait(desk.page, desk.page.getByTestId('fastpath-refusal'));
  assert((await tourStepId(desk.page)) === 'refusal', 'hero fast-path chip "$12.00 refused" opens the tour at step 4');
  await desk.page.keyboard.press('Escape');
  await desk.page.getByTestId('judge-tour').waitFor({ state: 'detached', timeout: 5000 });
  await openTourAndWait(desk.page, desk.page.getByTestId('tour-cta-map'));
  assert((await tourStepId(desk.page)) === 'home', 'screen-map "Start the 60-second tour" opens the tour');
  await desk.page.keyboard.press('Escape');
  await desk.page.getByTestId('judge-tour').waitFor({ state: 'detached', timeout: 5000 });
  assert(true, 'screen-map tour button works and Esc closes it');

  // Reduced motion: starts paused, Play starts autoplay, last step finishes cleanly.
  log('');
  log('--- B2. Reduced motion, direct ?tour=1 links, finish at step 10 ---');
  await desk.page.emulateMedia({ reducedMotion: 'reduce' });
  await gotoLanding(desk.page, '/?tour=1');
  await desk.page.getByTestId('judge-tour').waitFor({ state: 'visible', timeout: 8000 });
  assert((await tourStepId(desk.page)) === 'home', '/?tour=1 opens the tour on step 1');
  assert((await desk.page.getByTestId('judge-tour-play').getAttribute('aria-label')) === 'Play tour', 'reduced motion: tour opens paused (button says Play tour)');
  await desk.page.waitForTimeout(1500);
  assert((await tourStepId(desk.page)) === 'home', 'reduced motion: tour does not auto-advance while paused');
  await desk.page.getByTestId('judge-tour-play').click();
  await waitTourStep(desk.page, 'keys', 8000);
  assert(true, 'reduced motion: pressing Play starts autoplay (advances to keys)');
  await desk.page.emulateMedia({ reducedMotion: 'no-preference' });

  // Finish at the last step: autoplay stops, Replay restarts from step 1.
  await desk.page.keyboard.press('Escape');
  await desk.page.getByTestId('judge-tour').waitFor({ state: 'detached', timeout: 5000 });
  await gotoLanding(desk.page, '/?tour=1&step=film');
  await desk.page.getByTestId('judge-tour').waitFor({ state: 'visible', timeout: 8000 });
  assert((await tourStepId(desk.page)) === 'film', '/?tour=1&step=film opens directly on step 10');
  assert((await desk.page.getByTestId('judge-tour-play').getAttribute('aria-label')) === 'Pause tour', 'step 10 autoplays by default');
  await desk.page.waitForFunction(() => document.querySelector('[data-testid="judge-tour-play"]')?.getAttribute('aria-label') === 'Replay tour', undefined, { timeout: 8500 });
  assert((await tourStepId(desk.page)) === 'film', 'autoplay stops on the last step instead of looping');
  assert((await desk.page.getByTestId('judge-tour-status').innerText()).trim() === 'Finished', 'finished state is shown after 6s on step 10');
  await desk.page.getByTestId('judge-tour-play').click();
  await waitTourStep(desk.page, 'home', 3000);
  assert(true, 'Replay restarts the tour from step 1');
  await desk.page.keyboard.press('Escape');
  await desk.page.getByTestId('judge-tour').waitFor({ state: 'detached', timeout: 5000 });
  await desk.context.close();

  /* ============ C. Every tour step "Open this screen" in a fresh context ============ */
  log('');
  log('--- C. Every tour step opens its real screen in a fresh context (no passkey) ---');
  for (const step of TOUR) {
    const expected = STEP_EXPECT[step.id];
    const expectedSurface = expected.surface;
    const { context, page } = await newPage(`tour-${step.id}`);
    await page.goto(BASE + `/?tour=1&step=${step.id}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.getByTestId('judge-tour').waitFor({ state: 'visible', timeout: 60000 });
    // Pause so the step cannot autoplay away mid-check (default autoplay starts first).
    await page.waitForFunction(
      () => document.querySelector('[data-testid="judge-tour-play"]')?.getAttribute('aria-label') === 'Pause tour',
      undefined,
      { timeout: 4000 },
    ).catch(() => {});
    if ((await page.getByTestId('judge-tour-play').getAttribute('aria-label')) === 'Pause tour') {
      await page.getByTestId('judge-tour-play').click();
    }
    assert((await tourStepId(page)) === step.id, `fresh ?tour=1&step=${step.id}: opens on step ${step.n} (${step.id})`);
    assert((await page.getByTestId('judge-tour-title').innerText()) === step.title, `step ${step.n}: title matches "${step.title}"`);
    assert((await page.getByTestId('judge-tour-counter').innerText()).replace(/\s+/g, ' ').trim() === `${step.n} / 10`, `step ${step.n}: counter shows ${step.n} / 10`);
    const tags = await page.evaluate(() => Array.from(document.querySelectorAll('[data-testid="judge-tour"] [data-mode]')).map((el) => el.innerText.trim()));
    assert(tags.includes(step.mode), `step ${step.n}: mode tag is ${step.mode}`);
    assert((await page.getByTestId('judge-tour-open-screen').getAttribute('data-surface-id')) === expectedSurface, `step ${step.n}: action targets surface ${expectedSurface}`);
    const openBtn = page.getByTestId('judge-tour-open-screen');
    if (expectedSurface === 'film') {
      assert((await openBtn.innerText()).includes('Play the film (MP4, 4:15)'), 'step 10: action plays the recorded film');
      await expectFilmPopup(context, page, openBtn, 'tour step 10 (film)');
      assert((await tourStepId(page)) === 'film', 'film opens in a new tab and leaves the tour in place');
    } else {
      await openBtn.click();
      await expectArrived(page, `tour-${step.id}`, expected, `tour step ${step.n} (${step.id}) "Open this screen"`);
    }
    await context.close();
  }

  /* ============ D. Screen map links + shareable /?demo= bootstrap ============ */
  log('');
  log('--- D. Screen map "Open this screen" links and /?demo= links in fresh contexts ---');
  for (const id of CARD_IDS) {
    const { context, page } = await newPage(`map-${id}`);
    await gotoLanding(page);
    const link = page.getByTestId(`screen-open-${id}`);
    await link.scrollIntoViewIfNeeded();
    await page.waitForTimeout(150);
    assert((await link.getAttribute('href')) === `/?demo=${SCREENS[id].surface}`, `screen-map ${id}: href is /?demo=${SCREENS[id].surface}`);
    const target = new URL(await link.getAttribute('data-target'), BASE);
    assert(
      target.pathname === SCREENS[id].route && (!SCREENS[id].tip || target.searchParams.get('tip') === SCREENS[id].tip),
      `screen-map ${id}: data-target opens ${SCREENS[id].route}${SCREENS[id].tip ? `?tip=${SCREENS[id].tip}` : ''}`,
    );
    await link.click();
    await expectArrived(page, `map-${id}`, SCREENS[id], `screen-map card ${id}`);
    if (id === 'home') {
      assert((await page.evaluate(() => window.scrollY)) === 0, 'Home deep link opens at the top of the app (no leftover landing scroll)');
    }
    await context.close();
  }

  // Film card (external tab).
  {
    const { context, page } = await newPage('map-film');
    await gotoLanding(page);
    const link = page.getByTestId('screen-open-film');
    await link.scrollIntoViewIfNeeded();
    await expectFilmPopup(context, page, link, 'screen-map film card');
    await context.close();
  }

  // Shareable bootstrap in a brand-new tab: every app surface via /?demo=<id>.
  const DEMO_BOOTSTRAPS = [
    ['home', SCREENS.home],
    ['keys', SCREENS.keys],
    ['keys-within-cap', { ...SCREENS.keys, surface: 'keys-within-cap', tip: 'within-cap' }],
    ['keys-refusal', { ...SCREENS.keys, surface: 'keys-refusal', tip: 'refusal' }],
    ['rules-freeze', SCREENS.rules],
    ['pay', SCREENS.pay],
    ['pay-corridor', SCREENS.corridor],
    ['activity', SCREENS.activity],
    ['recovery', SCREENS.recovery],
    ['restore', SCREENS.restore],
    ['shop', SCREENS.shop],
    ['savings', SCREENS.savings],
    ['card', SCREENS.card],
    ['ckb', SCREENS.ckb],
  ];
  for (const [surface, expected] of DEMO_BOOTSTRAPS) {
    const { context, page } = await newPage(`demo-${surface}`);
    await page.goto(BASE + `/?demo=${surface}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await expectArrived(page, `demo-${surface}`, expected, `shareable /?demo=${surface}`);
    if (surface === 'keys-refusal') {
      assert((await page.getByTestId('judge-tip').innerText()).includes('Try $12.00'), 'refusal deep link shows the judge tip with the $12.00 instruction');
      await shot(page, 'hosted-keys-refusal-tip');
    }
    if (surface === 'home') {
      assert(urlParts(page).search === '', '/?demo=home clears the query string');
    }
    await context.close();
  }

  /* ============ E. In-app judge chip + real app flows ============ */
  log('');
  log('--- E. In-app judge chip, Try the demo scroll fix, real $1.50 settle and $12.00 refusal ---');
  {
    const { context, page } = await newPage('app-flow');
    await gotoLanding(page);
    await page.getByRole('button', { name: /Try the demo/i }).click();
    await waitText(page, 'Available balance', 45000);
    await waitText(page, 'Sam (Uni Brother)');
    assert(await page.getByTestId('app-tour-chip').isVisible(), 'Try the demo opens the unlocked demo app with the floating judge tour chip');
    const scrollY = await page.evaluate(() => window.scrollY);
    assert(scrollY === 0, 'Try the demo lands at the top of Home (no leftover landing scroll)');
    await shot(page, 'hosted-app-home-chip');

    // Chip opens the tour over the app and navigates the already-unlocked demo.
    await openTourAndWait(page, page.getByTestId('app-tour-chip'));
    assert((await tourStepId(page)) === 'home', 'in-app judge chip opens the tour at step 1');
    await page.getByTestId('judge-tour-dot-refusal').click();
    assert((await tourStepId(page)) === 'refusal', 'in-app tour can jump to the refusal step');
    await page.getByTestId('judge-tour-open-screen').click();
    await page.waitForURL((url) => url.pathname === '/keys' && url.searchParams.get('tip') === 'refusal', { timeout: 25000 });
    assert((await page.getByTestId('judge-tour').count()) === 0, 'in-app tour closes when it opens the target screen');
    assert((await page.getByTestId('judge-tip').getAttribute('data-tip-id')) === 'refusal', 'in-app tour lands on /keys?tip=refusal with the tip');
    assert(await page.getByTestId('app-tour-chip').isVisible(), 'judge chip stays available inside the demo app');
    await waitText(page, 'Sam (Uni Brother)');

    // Dismiss the tip.
    await page.getByRole('button', { name: 'Dismiss judge tip' }).click();
    await page.waitForTimeout(250);
    assert((await page.getByTestId('judge-tip').count()) === 0, 'judge tip can be dismissed');
    assert(urlParts(page).params.get('tip') === null, 'dismissing the tip also removes ?tip= from the URL');

    // Existing real flows still work with the tip layer in place.
    const payResponses = [];
    page.on('response', async (res) => {
      if (!res.url().includes('/api/fiber/pay')) return;
      let body = null;
      try {
        body = await res.json();
      } catch {
        body = null;
      }
      payResponses.push({ status: res.status(), body });
    });
    await page.getByRole('button', { name: /Spend \$1\.50/ }).first().click();
    await page.getByRole('dialog').waitFor({ state: 'visible', timeout: 20000 });
    await waitText(page, 'Payment settled', 20000);
    const receiptText = await page.getByRole('dialog').innerText();
    assert(receiptText.includes('Interactive Sandbox receipt, simulated for this demo. No testnet funds moved.'), '$1.50 spend opens an honest Interactive Sandbox receipt');
    assert(receiptText.includes('Campus Cafe') && receiptText.includes('$0.00'), 'receipt names the payee and shows the $0.00 fee');
    await page.getByRole('dialog').getByRole('button', { name: 'Close', exact: true }).click();
    await page.getByRole('dialog').waitFor({ state: 'detached', timeout: 8000 });
    await page.getByRole('button', { name: /Try \$12\.00/ }).first().click();
    await waitText(page, "Exceeds Sam (Uni Brother)'s $10.00 max per tap", 20000);
    assert(true, 'Try $12.00 over the $10.00 cap shows the Policy Layer refusal in the key card');
    await page.waitForTimeout(400);
    const settled = payResponses.find((r) => r.body?.status === 'settled');
    const refused = payResponses.find((r) => r.body?.status === 'refused');
    assert(Boolean(settled) && settled.body.mode === 'sandbox' && settled.body.recipientMode === 'single_configured_demo_node', 'settled response is sandbox + single_configured_demo_node');
    assert(Boolean(refused) && refused.status === 403 && refused.body.ruleTriggered === 'KEY_TAP_LIMIT', 'refused response is HTTP 403 KEY_TAP_LIMIT');
    await context.close();
  }

  /* ============ F. Mobile landing + tour + screen map (390x844) ============ */
  log('');
  log('--- F. Mobile 390x844: above-the-fold CTA, tour fits, screen map, deep link ---');
  {
    const { context, page } = await newPage('mobile', MOBILE, { isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await gotoLanding(page);
    const mob = await page.evaluate(() => {
      const r = (sel) => {
        const el = document.querySelector(sel);
        if (!el) return null;
        const b = el.getBoundingClientRect();
        return { top: Math.round(b.top + window.scrollY), bottom: Math.round(b.bottom + window.scrollY), left: Math.round(b.left), right: Math.round(b.right) };
      };
      return {
        vh: window.innerHeight,
        vw: window.innerWidth,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        tourHero: r('[data-testid="tour-cta-hero"]'),
        h1: document.querySelector('h1')?.innerText.replace(/\n/g, ' / '),
        headerOverflow: document.documentElement.scrollWidth,
      };
    });
    assert(mob.overflow === 0 && mob.headerOverflow <= mob.vw, 'mobile 390px landing: no horizontal overflow');
    assert(mob.tourHero && mob.tourHero.bottom <= mob.vh && mob.tourHero.left >= 0 && mob.tourHero.right <= mob.vw, 'mobile above the fold: "Take the 60-second tour" CTA fully visible in the first 844px');
    assert(mob.h1 === 'Give out a key, / not your wallet.', 'mobile H1 unchanged');
    await shot(page, 'mobile-landing-hero');

    await page.getByTestId('tour-cta-hero').click();
    await page.getByTestId('judge-tour').waitFor({ state: 'visible', timeout: 8000 });
    const fits = async () => {
      const box = await page.locator('[role="dialog"][aria-modal="true"]').boundingBox();
      return box && box.y >= 0 && box.y + box.height <= 845 && box.x >= 0 && box.x + box.width <= 390;
    };
    assert(await fits(), 'mobile tour: dialog fits inside the 390x844 viewport on step 1');
    await page.waitForTimeout(350);
    await page.getByTestId('judge-tour-dot-refusal').click();
    await page.waitForTimeout(300);
    assert((await tourStepId(page)) === 'refusal', 'mobile tour: dot navigation works');
    assert(await fits(), 'mobile tour: dialog still fits inside the viewport on step 4');
    assert(await page.getByTestId('judge-tour-open-screen').isVisible(), 'mobile tour: "Open this screen" action is visible without scrolling');
    await shot(page, 'mobile-tour-step-4');
    await page.getByTestId('judge-tour-next').click();
    assert((await tourStepId(page)) === 'rules', 'mobile tour: Next works');
    await page.getByTestId('judge-tour-prev').click();
    await page.getByTestId('judge-tour-close').click();
    await page.getByTestId('judge-tour').waitFor({ state: 'detached', timeout: 5000 });
    assert(true, 'mobile tour: Close returns to the landing page');

    // Screen map on mobile: one column, no overflow, images load lazily.
    await page.evaluate(() => document.querySelector('#app-map')?.scrollIntoView({ block: 'start' }));
    await page.waitForTimeout(700);
    const mapMob = await page.evaluate(() => {
      const cards = Array.from(document.querySelectorAll('[data-testid^="screen-card-"]'));
      return {
        count: cards.length,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        widths: cards.map((c) => Math.round(c.getBoundingClientRect().width)),
        firstTop: Math.round(cards[0].getBoundingClientRect().top),
        secondTop: Math.round(cards[1].getBoundingClientRect().top),
      };
    });
    assert(mapMob.count === 14 && mapMob.overflow === 0, 'mobile screen map: 14 cards, no horizontal overflow');
    assert(mapMob.widths.every((w) => w <= 360 && w > 280), 'mobile screen map: cards fit the 390px column');
    assert(mapMob.secondTop > mapMob.firstTop, 'mobile screen map: cards stack vertically');

    // Mobile deep link from a screen-map card in a fresh context.
    await context.close();
    const m2 = await newPage('mobile-deeplink', MOBILE, { isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await gotoLanding(m2.page);
    const keysLink = m2.page.getByTestId('screen-open-keys');
    await keysLink.scrollIntoViewIfNeeded();
    await m2.page.waitForTimeout(200);
    await keysLink.click();
    await expectArrived(m2.page, 'mobile card keys', SCREENS.keys, 'mobile screen-map card keys');
    await m2.context.close();
  }

  await browser.close();

  if (unexpected.length > 0) {
    log('');
    log('Unexpected browser errors:');
    for (const line of unexpected) log('  ' + line);
    failure = failure || new Error(`${unexpected.length} unexpected console/page error(s)`);
  } else {
    assert(true, 'zero unexpected console errors or page errors across all checked pages');
  }

  log('');
  log(`RESULT: ${passed.length} assertions passed, ${unexpected.length} unexpected browser errors, ${shotCount} screenshots saved.`);
} catch (error) {
  failure = error;
  console.error('\n' + String(error?.stack || error));
  if (unexpected.length > 0) {
    console.error('Unexpected browser errors so far:');
    for (const line of unexpected) console.error('  ' + line);
  }
} finally {
  await browser.close().catch(() => {});
  if (server) server.kill();
}

if (WRITE) {
  mkdirSync(OUT_DIR, { recursive: true });
  lines.push('');
  if (failure) lines.push('FAILED: ' + String(failure.message || failure));
  if (errors.length > 0) lines.push('Server stderr:', ...errors);
  writeFileSync(path.join(OUT_DIR, 'tour-check.txt'), lines.join('\n') + '\n', 'utf8');
}

if (failure) {
  console.error('tour-browser-check FAILED: ' + (failure.message || failure));
  process.exit(1);
}
console.log(`tour-browser-check PASS (${passed.length} assertions)`);
process.exit(0);
