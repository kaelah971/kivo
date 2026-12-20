import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  APP_ROUTES,
  DEMO_SURFACES,
  JUDGE_TIPS,
  SCREEN_MAP,
  SCREEN_MAP_APP_COUNT,
  TOUR_MODES,
  TOUR_RELEASE_URL,
  TOUR_STEPS,
  TOUR_STEP_COUNT,
  TOUR_TOTAL_MS,
  demoBootstrapHref,
  getDemoSurface,
  getTourStep,
  getTourStepNumber,
  parseTourSearch,
  resolveDemoEntry,
  resolveDemoPath,
  resolveTourStepId,
  screenMapRoutes,
  tourUrl,
} from '@/lib/judge-tour';

const PUBLIC_DIR = path.join(process.cwd(), 'public');
const MODE_KEYS = Object.keys(TOUR_MODES) as Array<keyof typeof TOUR_MODES>;
const REQUIRED_ROUTES = [
  '/',
  '/keys',
  '/me/rules',
  '/pay',
  '/activity',
  '/shop',
  '/savings',
  '/card',
  '/ckb',
  '/recovery',
  '/restore',
];
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const FORBIDDEN_COPY = [/pay anyone/i, /only you can move/i, /limits that hold/i, /guaranteed/i, /risk[- ]free/i];

function allCopy(): string {
  return [
    ...TOUR_STEPS.flatMap((s) => [s.kicker, s.title, s.body, s.proof, s.alt, s.modeNote ?? '']),
    ...SCREEN_MAP.flatMap((c) => [c.title, c.blurb, c.alt ?? '', c.modeNote ?? '', ...(c.roadmap ?? [])]),
    ...Object.values(JUDGE_TIPS).flatMap((t) => [t.title, t.body]),
    ...Object.values(DEMO_SURFACES).map((s) => s.label),
  ].join('\n');
}

function assetFile(publicPath: string): string {
  return path.join(PUBLIC_DIR, publicPath.replace(/^\//, ''));
}

describe('Judge Tour: mode labels and honesty', () => {
  it('uses exactly the four allowed mode labels plus roadmap', () => {
    expect(TOUR_MODES).toEqual({
      sandbox: 'Interactive Sandbox',
      film: 'Local Fiber Testnet (film/recorded)',
      testPreview: 'Test preview',
      simulated: 'Simulated preview',
      roadmap: 'Roadmap',
    });
  });

  it('never uses em dashes or forbidden overclaims in any tour, tip or screen-map copy', () => {
    const copy = allCopy();
    expect(copy.includes('\u2014')).toBe(false);
    for (const pattern of FORBIDDEN_COPY) expect(copy).not.toMatch(pattern);
  });

  it('labels every tour step and screen-map card with a known mode', () => {
    for (const step of TOUR_STEPS) expect(MODE_KEYS).toContain(step.mode);
    for (const card of SCREEN_MAP) expect(MODE_KEYS).toContain(card.mode);
  });

  it('keeps the recorded live Fiber Testnet run as the only film-labelled step', () => {
    const filmSteps = TOUR_STEPS.filter((s) => s.mode === 'film');
    expect(filmSteps).toHaveLength(1);
    expect(filmSteps[0].id).toBe('film');
    expect(filmSteps[0].proof).toMatch(/recorded/i);
    expect(filmSteps[0].body).toMatch(/local fnn/i);
    expect(filmSteps[0].body).toMatch(/Interactive Sandbox/);
    for (const step of TOUR_STEPS.filter((s) => s.mode !== 'film')) {
      expect(`${step.kicker} ${step.title} ${step.body} ${step.proof}`).not.toMatch(/\bLive\b/);
    }
  });

  it('never claims the hosted screen map cards are live Fiber', () => {
    const nonFilm = SCREEN_MAP.filter((c) => c.mode !== 'film');
    for (const card of nonFilm) {
      expect(`${card.title} ${card.blurb} ${card.modeNote ?? ''}`).not.toMatch(/\bLive\b/);
    }
    const previewCards = SCREEN_MAP.filter((c) => c.mode === 'testPreview' || c.mode === 'simulated');
    expect(previewCards.map((c) => c.id)).toEqual(
      expect.arrayContaining(['shop', 'savings', 'card', 'corridor']),
    );
    for (const card of previewCards) expect(card.modeNote, `${card.id} has an honesty note`).toBeTruthy();
    const roadmap = SCREEN_MAP.find((c) => c.mode === 'roadmap');
    expect(roadmap?.roadmap?.length).toBeGreaterThanOrEqual(4);
    expect(roadmap?.roadmap?.join(' ')).toMatch(/merchant acquiring/);
    expect(roadmap?.roadmap?.join(' ')).toMatch(/card issuing/);
    expect(roadmap?.roadmap?.join(' ')).toMatch(/Multi-payee routing/);
  });
});

describe('Judge Tour: 10 steps in 60 seconds', () => {
  it('has exactly 10 steps numbered in order with unique slug ids', () => {
    expect(TOUR_STEP_COUNT).toBe(10);
    expect(TOUR_STEPS).toHaveLength(10);
    expect(TOUR_STEPS.map((s) => s.order)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    const ids = TOUR_STEPS.map((s) => s.id);
    expect(new Set(ids).size).toBe(10);
    for (const id of ids) expect(id).toMatch(SLUG);
    expect(ids).toEqual([
      'home',
      'keys',
      'within-cap',
      'refusal',
      'rules',
      'pay',
      'recovery',
      'shop',
      'previews',
      'film',
    ]);
  });

  it('autoplay durations stay readable and sum to exactly 60 seconds', () => {
    for (const step of TOUR_STEPS) {
      expect(step.durationMs).toBeGreaterThanOrEqual(5000);
      expect(step.durationMs).toBeLessThanOrEqual(7000);
    }
    expect(TOUR_STEPS.reduce((sum, s) => sum + s.durationMs, 0)).toBe(TOUR_TOTAL_MS);
    expect(TOUR_TOTAL_MS).toBe(60_000);
  });

  it('every step has complete copy, a proof line, alt text and an existing compressed image', () => {
    for (const step of TOUR_STEPS) {
      for (const value of [step.kicker, step.title, step.body, step.proof, step.alt]) {
        expect(value.trim().length, `${step.id} copy is filled`).toBeGreaterThan(8);
      }
      expect(step.image, `${step.id} image path`).toMatch(/^\/(tour\/[a-z0-9-]+\.webp|demo-poster\.webp)$/);
      const file = assetFile(step.image);
      expect(existsSync(file), `${step.image} exists`).toBe(true);
    }
  });

  it('every step opens a real surface (or the film) and no two steps share an image', () => {
    const images = TOUR_STEPS.map((s) => s.image);
    expect(new Set(images).size).toBe(images.length);
    for (const step of TOUR_STEPS) {
      const surface = getDemoSurface(step.surfaceId);
      expect(surface, `${step.id} -> ${step.surfaceId}`).toBeDefined();
      if (step.id === 'film') {
        expect(surface?.external).toBe(true);
        expect(surface?.path).toBe(TOUR_RELEASE_URL.replace('/releases/tag/demo-v2', '/releases/download/demo-v2/kivo-demo.mp4'));
      } else {
        expect(surface?.external).toBeUndefined();
        expect(REQUIRED_ROUTES).toContain(surface?.route);
      }
    }
  });

  it('covers the core product story in order: settle, refuse, freeze, pay, restore, shop, previews, film', () => {
    const byId = new Map(TOUR_STEPS.map((s) => [s.id, s]));
    expect(byId.get('within-cap')?.body).toMatch(/\$1\.50/);
    expect(byId.get('within-cap')?.proof).toMatch(/\$1\.50 allowed/);
    expect(byId.get('refusal')?.body).toMatch(/\$12\.00/);
    expect(byId.get('refusal')?.proof).toMatch(/\$0\.00 moved/);
    expect(byId.get('rules')?.body).toMatch(/Panic Switch/);
    expect(byId.get('rules')?.proof).toMatch(/KEY_FROZEN/);
    expect(byId.get('pay')?.modeNote).toMatch(/Simulated preview/);
    expect(byId.get('recovery')?.body).toMatch(/12-word recovery phrase/);
    expect(byId.get('shop')?.mode).toBe('testPreview');
    expect(byId.get('shop')?.body).toMatch(/never call the Fiber pay route/);
    expect(byId.get('previews')?.mode).toBe('simulated');
    expect(byId.get('previews')?.body).toMatch(/simulated test yield/);
    expect(byId.get('film')?.body).toMatch(/205 ms/);
    expect(byId.get('film')?.body).toMatch(/\$0\.00 measured fee/);
  });
});

describe('Judge Tour: ?tour=1 and ?step= parsing', () => {
  it('resolves step ids and 1-based numbers, falling back to the first step', () => {
    expect(resolveTourStepId('refusal')).toBe('refusal');
    expect(resolveTourStepId('REFUSAL')).toBe('refusal');
    expect(resolveTourStepId('1')).toBe('home');
    expect(resolveTourStepId('3')).toBe('within-cap');
    expect(resolveTourStepId('10')).toBe('film');
    expect(resolveTourStepId('0')).toBe('home');
    expect(resolveTourStepId('11')).toBe('home');
    expect(resolveTourStepId('nope')).toBe('home');
    expect(resolveTourStepId('')).toBe('home');
    expect(resolveTourStepId(null)).toBe('home');
    expect(resolveTourStepId(undefined)).toBe('home');
  });

  it('maps step ids to 1-based numbers and looks up steps', () => {
    expect(TOUR_STEPS.map((s) => getTourStepNumber(s.id))).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(getTourStepNumber('film')).toBe(10);
    expect(getTourStepNumber('unknown')).toBe(1);
    expect(getTourStep('recovery')?.order).toBe(7);
    expect(getTourStep('unknown')).toBeUndefined();
  });

  it('builds canonical tour URLs', () => {
    expect(tourUrl()).toBe('/?tour=1&step=home');
    expect(tourUrl('refusal')).toBe('/?tour=1&step=refusal');
    expect(tourUrl('4')).toBe('/?tour=1&step=refusal');
    expect(tourUrl('bogus')).toBe('/?tour=1&step=home');
  });

  it('parses the landing query string', () => {
    expect(parseTourSearch('')).toEqual({ open: false, stepIndex: 0, stepId: 'home' });
    expect(parseTourSearch('?demo=keys')).toEqual({ open: false, stepIndex: 0, stepId: 'home' });
    expect(parseTourSearch('?tour=0')).toEqual({ open: false, stepIndex: 0, stepId: 'home' });
    expect(parseTourSearch('?tour=1')).toEqual({ open: true, stepIndex: 0, stepId: 'home' });
    expect(parseTourSearch('?tour=1&step=refusal')).toEqual({
      open: true,
      stepIndex: 3,
      stepId: 'refusal',
    });
    expect(parseTourSearch('?tour=1&step=7')).toEqual({
      open: true,
      stepIndex: 6,
      stepId: 'recovery',
    });
    expect(parseTourSearch('tour=1&step=film')).toEqual({
      open: true,
      stepIndex: 9,
      stepId: 'film',
    });
    expect(parseTourSearch('?tour=1&step=bogus')).toEqual({
      open: true,
      stepIndex: 0,
      stepId: 'home',
    });
  });
});

describe('Demo deep links (?demo= and Open this screen)', () => {
  it('every surface id matches its key and every path starts from a real route', () => {
    const entries = Object.entries(DEMO_SURFACES);
    expect(entries.length).toBeGreaterThanOrEqual(15);
    for (const [key, surface] of entries) {
      expect(surface.id).toBe(key);
      expect(surface.label.length).toBeGreaterThan(2);
      expect(surface.action.length).toBeGreaterThan(8);
      expect(surface.action).not.toMatch(/[\u2014\n]/);
      if (surface.external) {
        expect(surface.path).toMatch(/^https:\/\/github\.com\/kaelah971\/kivo\/releases\//);
        expect(surface.tip).toBeUndefined();
      } else {
        expect(surface.path.startsWith('/')).toBe(true);
        expect(APP_ROUTES).toContain(surface.route);
        expect(surface.path.split('?')[0]).toBe(surface.route);
        if (surface.tip) {
          expect(JUDGE_TIPS[surface.tip]).toBeDefined();
          expect(JUDGE_TIPS[surface.tip].route).toBe(surface.route);
          expect(surface.path).toContain(`tip=${surface.tip}`);
        }
      }
    }
  });

  it('builds bootstrap hrefs that work in a brand-new tab', () => {
    expect(demoBootstrapHref('keys')).toBe('/?demo=keys');
    expect(demoBootstrapHref('keys-refusal')).toBe('/?demo=keys-refusal');
    expect(resolveDemoEntry('keys-refusal')?.path).toBe('/keys?tip=refusal');
    expect(resolveDemoEntry('home')?.path).toBe('/');
    expect(resolveDemoEntry('pay-corridor')?.path).toBe('/pay?tab=send&to=Ada&tip=corridor');
    expect(resolveDemoEntry('restore')?.path).toBe('/restore?tip=restore');
    expect(resolveDemoEntry('nope')).toBeNull();
    expect(resolveDemoEntry('')).toBeNull();
    expect(resolveDemoEntry(null)).toBeNull();
    expect(resolveDemoPath('toString')).toBeUndefined();
    expect(resolveDemoPath('shop')).toBe('/shop?tip=shop');
  });

  it('gives every judge tip a matching route and uses every tip at least once', () => {
    const referenced = new Set(
      Object.values(DEMO_SURFACES)
        .map((s) => s.tip)
        .filter(Boolean),
    );
    for (const [key, tip] of Object.entries(JUDGE_TIPS)) {
      expect(tip.id).toBe(key);
      expect(APP_ROUTES).toContain(tip.route);
      expect(tip.title.trim().length).toBeGreaterThan(5);
      expect(tip.body.trim().length).toBeGreaterThan(20);
      expect(referenced.has(key), `${key} is reachable from a deep link`).toBe(true);
    }
  });

  it('covers all required app routes in the screen map and keeps every surface reachable from a card', () => {
    expect(SCREEN_MAP_APP_COUNT).toBe(12);
    expect(SCREEN_MAP).toHaveLength(14);
    const routes = screenMapRoutes();
    for (const route of REQUIRED_ROUTES) expect(routes).toContain(route);
    const cardSurfaceIds = new Set(SCREEN_MAP.map((c) => c.surfaceId).filter((id): id is string => Boolean(id)));
    const cardRoutes = new Set(routes);
    for (const step of TOUR_STEPS) {
      if (step.id === 'film') continue;
      const surface = getDemoSurface(step.surfaceId);
      const covered =
        cardSurfaceIds.has(step.surfaceId) || Boolean(surface?.route && cardRoutes.has(surface.route));
      expect(covered, `${step.surfaceId} is covered by a screen-map card`).toBe(true);
    }
    // No demo surface is orphaned: every one is linked from a card or the tour.
    const linked = new Set<string>([...cardSurfaceIds, ...TOUR_STEPS.map((s) => s.surfaceId)]);
    for (const id of Object.keys(DEMO_SURFACES)) {
      expect(linked.has(id), `${id} is linked from the tour or screen map`).toBe(true);
    }
  });

  it('screen-map cards are well formed, labelled and point at valid surfaces', () => {
    const ids = SCREEN_MAP.map((c) => c.id);
    expect(new Set(ids).size).toBe(SCREEN_MAP.length);
    const modes = new Set(SCREEN_MAP.map((c) => c.mode));
    for (const mode of ['sandbox', 'testPreview', 'simulated', 'film', 'roadmap']) {
      expect(modes.has(mode as never), `screen map includes a ${mode} card`).toBe(true);
    }
    for (const card of SCREEN_MAP) {
      expect(card.id).toMatch(SLUG);
      expect(card.title.trim().length).toBeGreaterThan(2);
      expect(card.blurb.trim().length).toBeGreaterThan(25);
      if (card.surfaceId) {
        const surface = getDemoSurface(card.surfaceId);
        expect(surface, `${card.id} -> ${card.surfaceId}`).toBeDefined();
        expect(surface?.external).toBeUndefined();
        expect(card.externalHref).toBeUndefined();
        expect(MODE_KEYS).toContain(card.mode);
      } else if (card.externalHref) {
        expect(card.mode).toBe('film');
        expect(card.externalHref).toBe(DEMO_SURFACES.film.path);
      } else {
        expect(card.mode).toBe('roadmap');
        expect(card.roadmap?.length).toBeGreaterThan(0);
      }
      if (card.image) {
        expect(card.alt?.trim().length).toBeGreaterThan(15);
        const file = assetFile(card.image);
        expect(existsSync(file), `${card.image} exists`).toBe(true);
      }
    }
  });

  it('includes the film release link used by the film card and tour', () => {
    expect(TOUR_RELEASE_URL).toBe('https://github.com/kaelah971/kivo/releases/tag/demo-v2');
    expect(DEMO_SURFACES.film.path).toBe(
      'https://github.com/kaelah971/kivo/releases/download/demo-v2/kivo-demo.mp4',
    );
  });
});

describe('Tour image assets stay light', () => {
  const dir = path.join(PUBLIC_DIR, 'tour');
  const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.webp')) : [];

  it('ships every captured app screen as a real WebP under public/tour', () => {
    expect(files.length).toBeGreaterThanOrEqual(15);
    for (const name of files) {
      const buf = readFileSync(path.join(dir, name));
      expect(buf.subarray(0, 4).toString('ascii'), `${name} RIFF header`).toBe('RIFF');
      expect(buf.subarray(8, 12).toString('ascii'), `${name} WEBP header`).toBe('WEBP');
      expect(buf.length, `${name} under 140 KB`).toBeLessThan(140 * 1024);
    }
  });

  it('keeps the whole tour image folder well under 1 MB', () => {
    const total = files.reduce((sum, name) => sum + statSync(path.join(dir, name)).size, 0);
    expect(total).toBeGreaterThan(0);
    expect(total).toBeLessThan(1024 * 1024);
  });

  it('keeps the film poster asset used by the tour under 140 KB', () => {
    const poster = statSync(assetFile('/demo-poster.webp')).size;
    expect(poster).toBeLessThan(140 * 1024);
  });
});
