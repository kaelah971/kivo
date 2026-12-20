/**
 * Judge Tour + screen map configuration.
 *
 * Pure data and tiny helpers only (no React, no DOM) so Vitest can verify the
 * 10-step tour, the screen map, every demo deep link and every mode label.
 *
 * Honesty rules for every string in this file:
 * - Hosted screens are Interactive Sandbox. The live Fiber Testnet run is the
 *   local two-node testnet film only, labelled "Local Fiber Testnet (film/recorded)".
 * - Savings yield, card, shop/till, FX and payout are previews or roadmap.
 * - No em dashes, no invented numbers, no "pay anyone" claims.
 */

export const TOUR_MODES = {
  sandbox: 'Interactive Sandbox',
  film: 'Local Fiber Testnet (film/recorded)',
  testPreview: 'Test preview',
  simulated: 'Simulated preview',
  roadmap: 'Roadmap',
} as const;

export type TourModeKey = keyof typeof TOUR_MODES;
export type TourModeLabel = (typeof TOUR_MODES)[TourModeKey];

/** Route paths that exist in this build (used to validate deep links). */
export const APP_ROUTES = [
  '/',
  '/activity',
  '/card',
  '/ckb',
  '/faucet',
  '/join',
  '/keys',
  '/me',
  '/me/rules',
  '/pay',
  '/recovery',
  '/restore',
  '/savings',
  '/shop',
  '/stall',
] as const;

/** The recorded live Fiber Testnet film (GitHub Release asset, not hosted runtime). */
export const TOUR_FILM_URL =
  'https://github.com/kaelah971/kivo/releases/download/demo-v2/kivo-demo.mp4';
export const TOUR_RELEASE_URL = 'https://github.com/kaelah971/kivo/releases/tag/demo-v2';

/* ------------------------------------------------------------------ */
/* Judge tips: shown by <JudgeTip /> when a deep link carries ?tip=     */
/* ------------------------------------------------------------------ */

export interface JudgeTip {
  id: string;
  /** App route this tip belongs to; the tip never renders on another route. */
  route: string;
  title: string;
  body: string;
}

export const JUDGE_TIPS: Record<string, JudgeTip> = {
  'within-cap': {
    id: 'within-cap',
    route: '/keys',
    title: 'Try a $1.50 tap inside the cap',
    body: 'On Sam’s key, tap Spend $1.50. It is under the $10.00 per-tap limit, so the Policy Layer allows it, Interactive Sandbox settles it and the receipt opens.',
  },
  refusal: {
    id: 'refusal',
    route: '/keys',
    title: 'Try a $12.00 tap over the cap',
    body: 'On Sam’s key, tap Try $12.00. It is over the $10.00 per-tap limit, so the Policy Layer refuses it before any payment is sent and $0.00 moves.',
  },
  freeze: {
    id: 'freeze',
    route: '/me/rules',
    title: 'Freeze every key in one tap',
    body: 'Turn on Panic Switch: Freeze All Keys, then open Keys and try a spend. The Policy Layer refuses it with KEY_FROZEN until you switch Panic Switch off.',
  },
  corridor: {
    id: 'corridor',
    route: '/pay',
    title: 'Preview a cross-border corridor',
    body: 'Pick a saved contact and a corridor tile to see the FX quote. Cross-border FX and payout are a simulated preview: the payment settles in Test Dollars and no payout is sent.',
  },
  activity: {
    id: 'activity',
    route: '/activity',
    title: 'Receipts with mode labels',
    body: 'Every settled or refused attempt is listed here. Sandbox receipts say Interactive Sandbox and carry a sandbox hash; refused attempts show the Policy Layer reason and $0.00 moved.',
  },
  recovery: {
    id: 'recovery',
    route: '/recovery',
    title: 'Demo wallets skip backup',
    body: 'A real wallet writes down a 12-word recovery phrase and saves an encrypted backup file. The demo wallet is seeded on this device, so it needs no backup.',
  },
  restore: {
    id: 'restore',
    route: '/restore',
    title: 'Try the restore screen',
    body: 'No wallet needed here. Enter a 12-word phrase and load its encrypted backup file to unlock the backup preview; nothing leaves this browser.',
  },
  shop: {
    id: 'shop',
    route: '/shop',
    title: 'Test-mode shop preview',
    body: 'Open a test shop to see the till, limits and stall link. Shop and till sales move simulated Test Dollars in the local ledger and never call the Fiber pay route.',
  },
  savings: {
    id: 'savings',
    route: '/savings',
    title: 'Simulated test yield',
    body: 'Personal and family pots show simulated test yield at an indicative rate. It changes, is not a promise and moves Test Dollars only.',
  },
  card: {
    id: 'card',
    route: '/card',
    title: 'Test card, real issuing is roadmap',
    body: 'Top up and use a test card for subscriptions. Card entries are simulated Test Dollar ledger moves, not real card charges, and never Fiber payments.',
  },
  ckb: {
    id: 'ckb',
    route: '/ckb',
    title: 'Honest CKB status',
    body: 'In Interactive Sandbox no testnet CKB moves, so this page shows no live CKB data. Live node values appear only in Live Fiber Testnet mode with local nodes (see the film).',
  },
};

/* ------------------------------------------------------------------ */
/* Demo surfaces: every "Open this screen" deep link target            */
/* ------------------------------------------------------------------ */

export interface DemoSurface {
  /** Slug used in the shareable bootstrap link: /?demo=<id>. */
  id: string;
  /** Destination opened after the demo wallet is unlocked (or in-app). */
  path: string;
  /** Pathname only, validated against APP_ROUTES. */
  route: string;
  /** Optional ?tip= key rendered by <JudgeTip /> on the target screen. */
  tip?: string;
  /** True for links that leave the app (the recorded film). */
  external?: boolean;
  /** Short name used by screen-map / docs. */
  label: string;
  /** Button label used by the tour's "Open this screen" action. */
  action: string;
}

export const DEMO_SURFACES: Record<string, DemoSurface> = {
  home: { id: 'home', path: '/', route: '/', label: 'Home', action: 'Open Home in the demo' },
  keys: {
    id: 'keys',
    path: '/keys',
    route: '/keys',
    label: 'Keys & limits',
    action: 'Open Keys & limits in the demo',
  },
  'keys-within-cap': {
    id: 'keys-within-cap',
    path: '/keys?tip=within-cap',
    route: '/keys',
    tip: 'within-cap',
    label: 'Keys: tap $1.50 inside the cap',
    action: 'Open Keys and tap Spend $1.50',
  },
  'keys-refusal': {
    id: 'keys-refusal',
    path: '/keys?tip=refusal',
    route: '/keys',
    tip: 'refusal',
    label: 'Keys: try $12.00 over the cap',
    action: 'Open Keys and tap Try $12.00',
  },
  'rules-freeze': {
    id: 'rules-freeze',
    path: '/me/rules?tip=freeze',
    route: '/me/rules',
    tip: 'freeze',
    label: 'Wallet Rules: Panic Switch',
    action: 'Open Wallet Rules and Panic Switch',
  },
  pay: {
    id: 'pay',
    path: '/pay?tab=send',
    route: '/pay',
    label: 'Pay, scan & receive',
    action: 'Open Pay, scan & receive',
  },
  'pay-corridor': {
    id: 'pay-corridor',
    path: '/pay?tab=send&to=Ada&tip=corridor',
    route: '/pay',
    tip: 'corridor',
    label: 'Pay: cross-border preview',
    action: 'Open the cross-border preview',
  },
  activity: {
    id: 'activity',
    path: '/activity?tip=activity',
    route: '/activity',
    tip: 'activity',
    label: 'Activity & receipts',
    action: 'Open Activity & receipts',
  },
  recovery: {
    id: 'recovery',
    path: '/recovery?tip=recovery',
    route: '/recovery',
    tip: 'recovery',
    label: 'Recovery phrase',
    action: 'Open the Recovery phrase screen',
  },
  restore: {
    id: 'restore',
    path: '/restore?tip=restore',
    route: '/restore',
    tip: 'restore',
    label: 'Restore wallet',
    action: 'Open the Restore wallet screen',
  },
  shop: {
    id: 'shop',
    path: '/shop?tip=shop',
    route: '/shop',
    tip: 'shop',
    label: 'Shop & till',
    action: 'Open the Shop & till preview',
  },
  savings: {
    id: 'savings',
    path: '/savings?tip=savings',
    route: '/savings',
    tip: 'savings',
    label: 'Savings pots',
    action: 'Open Savings pots',
  },
  card: {
    id: 'card',
    path: '/card?tip=card',
    route: '/card',
    tip: 'card',
    label: 'Dollar Card',
    action: 'Open Dollar Card',
  },
  ckb: {
    id: 'ckb',
    path: '/ckb?tip=ckb',
    route: '/ckb',
    tip: 'ckb',
    label: 'CKB & Fiber',
    action: 'Open CKB & Fiber',
  },
  film: {
    id: 'film',
    path: TOUR_FILM_URL,
    route: '',
    external: true,
    label: 'Live Fiber Testnet film (4:15)',
    action: 'Play the film (MP4, 4:15)',
  },
};

/** Shareable bootstrap link that works even in a brand-new tab. */
export function demoBootstrapHref(surfaceId: string): string {
  return `/?demo=${encodeURIComponent(surfaceId)}`;
}

export function getDemoSurface(surfaceId: string | null | undefined): DemoSurface | undefined {
  if (!surfaceId) return undefined;
  return Object.prototype.hasOwnProperty.call(DEMO_SURFACES, surfaceId)
    ? DEMO_SURFACES[surfaceId]
    : undefined;
}

/** App path to open for a surface; undefined when the id is unknown. */
export function resolveDemoPath(surfaceId: string | null | undefined): string | undefined {
  return getDemoSurface(surfaceId)?.path;
}

/* ------------------------------------------------------------------ */
/* Screen map ("See the whole app")                                     */
/* ------------------------------------------------------------------ */

export interface ScreenMapCard {
  id: string;
  title: string;
  blurb: string;
  mode: TourModeKey;
  /** Optional extra honesty note shown under the mode tag. */
  modeNote?: string;
  /** Screenshot or poster (omitted for the text-only roadmap card). */
  image?: string;
  alt?: string;
  /** Demo surface opened by "Open this screen". */
  surfaceId?: string;
  /** External link (film) instead of a demo surface. */
  externalHref?: string;
  /** Roadmap card: bullet list, no link. */
  roadmap?: string[];
  /** Marks the four cards highlighted in the above-the-fold fast path. */
  quick?: boolean;
}

export const SCREEN_MAP: ScreenMapCard[] = [
  {
    id: 'home',
    title: 'Home',
    blurb:
      'Test Dollar balance, quick actions and the family key at a glance. Add money, send, receive or cash out from one screen.',
    mode: 'sandbox',
    image: '/tour/home.webp',
    alt: 'Kivo Home screen in Interactive Sandbox showing a $45.00 Test Dollar balance and Sam’s weekly allowance key.',
    surfaceId: 'home',
    quick: true,
  },
  {
    id: 'keys',
    title: 'Keys & limits',
    blurb:
      'Give out a key, not your wallet. Every allowance or agent key carries its own weekly or daily cap, per-tap limit, expiry and freeze switch.',
    mode: 'sandbox',
    image: '/tour/keys.webp',
    alt: 'Keys screen showing Sam’s allowance key: $30.00 a week, $10.00 max per tap, with Spend $1.50 and Try $12.00 buttons.',
    surfaceId: 'keys',
    quick: true,
  },
  {
    id: 'rules',
    title: 'Wallet Rules',
    blurb:
      'Owner guardrails: a global per-tap ceiling, the default weekly allowance, an allowance payee allowlist and the one-tap Panic Switch.',
    mode: 'sandbox',
    image: '/tour/rules.webp',
    alt: 'Wallet Rules screen showing the global max per tap, default weekly allowance, passkey threshold and allowlist guardrails.',
    surfaceId: 'rules-freeze',
    quick: true,
  },
  {
    id: 'pay',
    title: 'Pay, scan & receive',
    blurb:
      'Scan or share a Kivo Code, send to a saved contact or show your own code to get paid. Owner sends are checked by the same server Policy Layer.',
    mode: 'sandbox',
    image: '/tour/pay.webp',
    alt: 'Pay screen on the Send tab with a saved contact selected, an amount and the corridor presets visible.',
    surfaceId: 'pay',
  },
  {
    id: 'corridor',
    title: 'Cross-border preview',
    blurb:
      'Corridor tiles flip the quote between currencies so you can see the FX preview. The payment itself still settles in Test Dollars.',
    mode: 'simulated',
    modeNote: 'FX quote and payout plan are a preview; no payout is sent.',
    image: '/tour/corridor.webp',
    alt: 'Pay screen showing a cross-border quote in two currencies above an Interactive Sandbox send form.',
    surfaceId: 'pay-corridor',
  },
  {
    id: 'activity',
    title: 'Activity & receipts',
    blurb:
      'Every settled or refused attempt with its receipt. Sandbox receipts say Interactive Sandbox; refusals show the Policy Layer reason and $0.00 moved.',
    mode: 'sandbox',
    image: '/tour/activity.webp',
    alt: 'Activity screen listing a settled $1.50 sandbox payment, a refused $12.00 attempt and earlier Test Dollar activity.',
    surfaceId: 'activity',
  },
  {
    id: 'restore',
    title: 'Restore wallet',
    blurb:
      'Bring a real wallet back on a new phone with its 12-word recovery phrase and encrypted backup file. Opens without a wallet or passkey.',
    mode: 'sandbox',
    image: '/tour/restore.webp',
    alt: 'Restore wallet screen with fields for a 12-word recovery phrase and an encrypted backup file.',
    surfaceId: 'restore',
  },
  {
    id: 'recovery',
    title: 'Recovery phrase',
    blurb:
      'Real wallets write down 12 words and download an encrypted backup. The seeded demo wallet needs no backup, and this screen says so.',
    mode: 'sandbox',
    image: '/tour/recovery.webp',
    alt: 'Recovery phrase screen in the demo wallet explaining that demo wallets do not need a backup.',
    surfaceId: 'recovery',
  },
  {
    id: 'shop',
    title: 'Shop & till',
    blurb:
      'Open a test shop, set per-sale and daily limits, and preview the till and stall link. Sales are simulated Test Dollar credits.',
    mode: 'testPreview',
    modeNote: 'Shop, till and stall move Test Dollars in the local ledger; no Fiber payment is involved.',
    image: '/tour/shop.webp',
    alt: 'Shop screen inviting the owner to open a test shop, with till, limits and stall link features listed.',
    surfaceId: 'shop',
    quick: true,
  },
  {
    id: 'savings',
    title: 'Savings pots',
    blurb:
      'Personal and family savings pots with simulated test yield at an indicative rate. It changes, is not a promise, and moves Test Dollars only.',
    mode: 'simulated',
    modeNote: 'Simulated test yield at an indicative rate; not a promise.',
    image: '/tour/savings.webp',
    alt: 'Savings screen with Personal and Family tabs and a simulated test yield label.',
    surfaceId: 'savings',
  },
  {
    id: 'card',
    title: 'Dollar Card',
    blurb:
      'A test card for subscriptions, topped up from the Kivo balance. Card entries are simulated ledger moves; real issuing is roadmap.',
    mode: 'simulated',
    modeNote: 'Real card issuing with a licensed partner is roadmap.',
    image: '/tour/card.webp',
    alt: 'Dollar Card screen showing a test card preview and a note that real card issuing is coming soon.',
    surfaceId: 'card',
  },
  {
    id: 'ckb',
    title: 'CKB & Fiber',
    blurb:
      'The testnet coin under every Test Dollar. In Interactive Sandbox no testnet CKB moves, so the page shows no live CKB data.',
    mode: 'sandbox',
    image: '/tour/ckb.webp',
    alt: 'CKB screen stating there is no live CKB data in Interactive Sandbox.',
    surfaceId: 'ckb',
  },
  {
    id: 'roadmap',
    title: 'Roadmap, not built yet',
    blurb:
      'What this build does not do, so nothing on this page is mistaken for it:',
    mode: 'roadmap',
    roadmap: [
      'Real merchant acquiring and per-shop Fiber receiving',
      'Real card issuing with a licensed partner',
      'Cross-border FX and payout rails',
      'Multi-payee routing: live payments settle to the single configured recipient node; the payee is a policy label',
      'Production custody with client-side signing, API keys, webhooks and machine payments',
    ],
  },
  {
    id: 'film',
    title: 'Live Fiber Testnet film (4:15)',
    blurb:
      'The recorded proof: two local fnn v0.10.1 testnet nodes settle a $1.50 allowance spend in 205 ms with a $0.00 measured fee and a real payment hash.',
    mode: 'film',
    image: '/demo-poster.webp',
    alt: 'Kivo demo film poster: Give out a key, not your wallet.',
    externalHref: TOUR_FILM_URL,
  },
];

/** Number of real app screens in the screen map (excludes roadmap + film). */
export const SCREEN_MAP_APP_COUNT = SCREEN_MAP.filter((card) => {
  const surface = getDemoSurface(card.surfaceId);
  return Boolean(surface && !surface.external && surface.route);
}).length;

/** Surfaces the screen map must cover (tested). */
export const QUICK_SCREEN_IDS = SCREEN_MAP.filter((card) => card.quick).map((card) => card.id);

/** Primary routes the screen map cards open (including the film card). */
export function screenMapRoutes(): string[] {
  return SCREEN_MAP.flatMap((card) => {
    const surface = getDemoSurface(card.surfaceId);
    return surface && surface.route ? [surface.route] : [];
  });
}

/* ------------------------------------------------------------------ */
/* The 10-step, 60-second Judge Tour                                    */
/* ------------------------------------------------------------------ */

export interface TourStep {
  /** URL slug used by /?tour=1&step=<id>. */
  id: string;
  /** 1-based position in the tour. */
  order: number;
  kicker: string;
  title: string;
  body: string;
  /** One factual line shown as a proof chip. */
  proof: string;
  mode: TourModeKey;
  /** Optional honesty note when part of the step is a preview. */
  modeNote?: string;
  image: string;
  alt: string;
  /** Demo surface opened by "Open this screen live". */
  surfaceId: string;
  /** Autoplay length in milliseconds. The ten steps sum to 60 seconds. */
  durationMs: number;
}

export const TOUR_STEP_COUNT = 10;
export const TOUR_TOTAL_MS = 60_000;

export const TOUR_STEPS: TourStep[] = [
  {
    id: 'home',
    order: 1,
    kicker: 'Start here',
    title: 'One wallet for the whole family',
    body: 'The seeded demo wallet opens with no signup and no passkey: $45.00 in Test Dollars, Sam’s weekly allowance key and quick actions to add, send, receive or cash out. Everything on the hosted demo runs in Interactive Sandbox.',
    proof: '$45.00 Test Dollars · Sam’s key · no signup or passkey',
    mode: 'sandbox',
    image: '/tour/home.webp',
    alt: 'Kivo Home screen in Interactive Sandbox with a $45.00 balance and Sam’s allowance card.',
    surfaceId: 'home',
    durationMs: 6000,
  },
  {
    id: 'keys',
    order: 2,
    kicker: 'Keys with limits',
    title: 'Give out a key, not your wallet',
    body: 'Sam’s allowance key carries its own rules: $30.00 a week, $10.00 most per tap and an expiry date a year out. You hand over the key, never your wallet, and the server Policy Layer checks every tap against these limits first.',
    proof: '$30.00 a week · $10.00 max per tap · expiry date',
    mode: 'sandbox',
    image: '/tour/keys.webp',
    alt: 'Keys screen with Sam’s allowance key showing $30.00 a week and a $10.00 per-tap limit, with Spend $1.50 and Try $12.00 buttons.',
    surfaceId: 'keys',
    durationMs: 6000,
  },
  {
    id: 'within-cap',
    order: 3,
    kicker: 'Inside the limit',
    title: '$1.50 settles, and a receipt opens',
    body: 'Tap Spend $1.50 on Sam’s key. It is inside the cap, so the Policy Layer allows it and Interactive Sandbox settles it. The receipt states the mode, a sandbox hash, measured latency and a $0.00 fee, and the spent total moves from $1.50 to $3.00.',
    proof: '$1.50 allowed · $0.00 fee · receipt opens',
    mode: 'sandbox',
    image: '/tour/keys-settled.webp',
    alt: 'Receipt sheet for a settled $1.50 payment showing the Interactive Sandbox label, sandbox hash, latency and $0.00 fee.',
    surfaceId: 'keys-within-cap',
    durationMs: 6500,
  },
  {
    id: 'refusal',
    order: 4,
    kicker: 'Over the limit',
    title: '$12.00 is refused before anything moves',
    body: 'Tap Try $12.00 on the same key. The $10.00 per-tap cap fails in the server Policy Layer, the request stops before any payment is dispatched, and $0.00 moves. The refused attempt is recorded with its reason, never disguised as a payment.',
    proof: '$12.00 on a $10.00 cap → refused · $0.00 moved',
    mode: 'sandbox',
    image: '/tour/keys-refused.webp',
    alt: 'Sam’s key after Try $12.00: a refusal message stating the spend exceeds the $10.00 max per tap, with the balance unchanged.',
    surfaceId: 'keys-refusal',
    durationMs: 6500,
  },
  {
    id: 'rules',
    order: 5,
    kicker: 'Wallet Rules',
    title: 'Freeze every key in one tap',
    body: 'Wallet Rules hold the owner’s guardrails: a global per-tap ceiling, the default weekly allowance, an allowlist for allowance payees and the Panic Switch. With Panic Switch on, every allowance and agent key is refused as KEY_FROZEN until you switch it off.',
    proof: 'Panic Switch on → KEY_FROZEN · $0.00 moved',
    mode: 'sandbox',
    image: '/tour/rules-frozen.webp',
    alt: 'Wallet Rules screen with the Panic Switch turned on and a note that every allowance and agent key is frozen.',
    surfaceId: 'rules-freeze',
    durationMs: 6000,
  },
  {
    id: 'pay',
    order: 6,
    kicker: 'Pay and get paid',
    title: 'Tap, scan, send or show your Kivo Code',
    body: 'Pay by Kivo Code, send Test Dollars to a saved contact or show your own code to get paid. Corridor tiles preview cross-border quotes in other currencies, while the payment itself settles in Test Dollars inside Interactive Sandbox.',
    proof: 'Kivo Code · saved contacts · corridor quote preview',
    mode: 'sandbox',
    modeNote: 'Cross-border FX and payout are a Simulated preview; the payment settles in Test Dollars.',
    image: '/tour/corridor.webp',
    alt: 'Pay screen with a saved contact, an amount and a cross-border corridor quote shown above the Interactive Sandbox send form.',
    surfaceId: 'pay-corridor',
    durationMs: 5500,
  },
  {
    id: 'recovery',
    order: 7,
    kicker: 'Backup and restore',
    title: 'Lose your phone, keep your wallet',
    body: 'A real wallet writes down a 12-word recovery phrase and saves an encrypted backup file. On a new phone, the restore screen brings that wallet back. It opens right here without a wallet or passkey, and the seeded demo wallet needs no backup.',
    proof: '12-word phrase + encrypted backup · restores locally',
    mode: 'sandbox',
    image: '/tour/restore.webp',
    alt: 'Restore wallet screen: Lose your phone, keep your wallet, with 12-word recovery phrase and encrypted backup fields.',
    surfaceId: 'restore',
    durationMs: 5500,
  },
  {
    id: 'shop',
    order: 8,
    kicker: 'Kivo for shops',
    title: 'A till with limits you control',
    body: 'Open a test shop, set per-sale and daily limits, and preview the till, receipts and stall link. Shop, till and stall sales move simulated Test Dollars in the local ledger and never call the Fiber pay route. Real merchant acquiring is roadmap.',
    proof: 'Test-mode preview · simulated Test Dollars · not Fiber',
    mode: 'testPreview',
    modeNote: 'Real merchant acquiring and per-shop Fiber receiving are roadmap.',
    image: '/tour/shop.webp',
    alt: 'Shop screen with the Open a shop panel and a note that till sales are simulated Test Dollar credits.',
    surfaceId: 'shop',
    durationMs: 6000,
  },
  {
    id: 'previews',
    order: 9,
    kicker: 'Labelled previews',
    title: 'Savings and card stay honest previews',
    body: 'Savings pots show simulated test yield at an indicative rate that changes and is not a promise. The Dollar Card is a test card whose entries never touch a real card network. The CKB page says plainly that sandbox mode moves no testnet CKB, and Activity lists every attempt with its mode label.',
    proof: 'Simulated yield · test card · no live CKB in sandbox',
    mode: 'simulated',
    modeNote: 'CKB page and Activity list are Interactive Sandbox; real card issuing is roadmap.',
    image: '/tour/savings.webp',
    alt: 'Savings screen with Personal and Family tabs and a simulated test yield label.',
    surfaceId: 'savings',
    durationMs: 6000,
  },
  {
    id: 'film',
    order: 10,
    kicker: 'The live proof',
    title: 'Two local Fiber Testnet nodes, on film',
    body: 'The 4:15 film records Kivo against two local fnn v0.10.1 testnet nodes: a $1.50 allowance spend settles in 205 ms with a $0.00 measured fee and a real payment hash, and a $12.00 attempt is refused before dispatch. The hosted demo on this page never runs live Fiber; it stays in Interactive Sandbox.',
    proof: '205 ms · $0.00 measured fee · hash 0xb3ff…eea3 · recorded',
    mode: 'film',
    image: '/demo-poster.webp',
    alt: 'Kivo demo film poster: Give out a key, not your wallet.',
    surfaceId: 'film',
    durationMs: 6000,
  },
];

const STEP_IDS = TOUR_STEPS.map((step) => step.id);

export function getTourStep(stepId: string | null | undefined): TourStep | undefined {
  if (!stepId) return undefined;
  return TOUR_STEPS.find((step) => step.id === stepId);
}

/** Always returns a valid step id; unknown values fall back to the first step. */
export function resolveTourStepId(raw: string | null | undefined): string {
  const value = (raw ?? '').trim().toLowerCase();
  if (!value) return STEP_IDS[0];
  if (STEP_IDS.includes(value)) return value;
  if (/^\d+$/.test(value)) {
    const index = Number(value) - 1;
    if (index >= 0 && index < STEP_IDS.length) return STEP_IDS[index];
  }
  return STEP_IDS[0];
}

/** 1-based step number for a step id (falls back to 1). */
export function getTourStepNumber(stepId: string | null | undefined): number {
  const step = getTourStep(resolveTourStepId(stepId));
  return step ? step.order : 1;
}

/** Landing URL for a tour step: /?tour=1&step=<id>. */
export function tourUrl(stepId?: string | null): string {
  return `/?tour=1&step=${encodeURIComponent(resolveTourStepId(stepId ?? STEP_IDS[0]))}`;
}

/** Parse the query string for the landing tour entry (/ and ?tour=1[&step=id]). */
export function parseTourSearch(search: string): { open: boolean; stepIndex: number; stepId: string } {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const requested = params.get('tour');
  const open = requested === '1';
  const stepId = resolveTourStepId(params.get('step'));
  return { open, stepIndex: getTourStepNumber(stepId) - 1, stepId };
}

/** Demo surface for a raw `?demo=` value (null when absent or unknown). */
export function resolveDemoEntry(demoId: string | null | undefined): DemoSurface | null {
  if (!demoId) return null;
  const surface = getDemoSurface(demoId.trim());
  if (!surface) return null;
  return surface;
}
