'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { formatUsd, round2 } from '@/lib/currency';
import {
  CARD_DAILY_LIMIT_USD,
  addOneMonth,
  type CardSubscription,
  type DollarCard,
  type SubscriptionPayInput,
} from '@/lib/card';
import {
  SAVINGS_DAY_MS,
  SAVINGS_TEST_APY_PCT,
  SAVINGS_YEAR_MS,
  accrueSavings,
  emptySavings,
  formatPayoutTime,
  nextPayoutAt,
  type FamilyPayoutPlan,
  type SavingsBucket,
  type SavingsScope,
  type SavingsState,
} from '@/lib/savings';
import {
  SHOP_DEFAULT_DAILY_USD,
  SHOP_DEFAULT_PER_SALE_USD,
  SHOP_MAX_PRODUCTS,
  SHOP_MAX_TERMINALS,
  SHOP_PAIRING_TTL_MS,
  generatePairingCode,
  shopSalesToday,
  shopTerminalSalesToday,
  type PendingPairing,
  type ShopProduct,
  type ShopState,
  type ShopTerminal,
} from '@/lib/shop';
import { generateFiberAddress, isValidFiberAddress } from '@/lib/address';
import { syncPolicySession } from '@/lib/policy-session-client';
import { DEMO_SEED_CONTACTS, accountLast4, sanitizeCorridor } from '@/lib/corridor';
import { isValidSticker } from '@/lib/stickers';
import { shortName } from '@/lib/format';
import {
  backupCode,
  backupFileText,
  backupFilename,
  createEncryptedBackup,
  generateRecoveryPhrase,
  isValidRecoveryPhrase,
  normalizePhrase,
  sanitizeStoredPhrase,
} from '@/lib/recovery';
import {
  createPasskey,
  describePasskeyError,
  verifyAnyPasskey,
  webAuthnSupported,
  type StoredPasskey,
} from '@/lib/webauthn';
import type { InvitePayload } from '@/lib/invite';
import type {
  CorridorTransfer,
  CurrencyCode,
  FiberMode,
  FiberStatusResponse,
  KeyKind,
  PayApiResponse,
  PayoutMethod,
  PayoutSnapshot,
  SavedContact,
  SpendingKey,
  WalletRules,
  WalletTransaction,
} from '@/lib/fiber/types';

/* ------------------------------------------------------------------ */
/* Storage keys                                                        */
/* ------------------------------------------------------------------ */

const REAL_STORAGE_KEY = 'kivo.wallet.v3';
const DEMO_STORAGE_KEY = 'kivo.wallet.demo.v3';
const STORAGE_VERSION = 3;
const PASSKEY_KEY = 'kivo.passkey.v2';
const BACKUP_PASSKEY_KEY = 'kivo.passkey.backup.v2';
const SESSION_KEY = 'kivo.session.v2';
const SESSION_MODE_KEY = 'kivo.session.mode.v2';
const ACTIVE_PROFILE_KEY = 'kivo.activeProfile.v2';
const RECOVERY_SKIP_KEY = 'kivo.recovery.skip.v1';

export type AuthMethod = 'webauthn' | 'demo';
export type WalletMode = 'demo' | 'wallet';

export interface ActiveProfile {
  role: 'owner' | 'dependent';
  keyId?: string;
}

export interface ProfileView {
  role: 'owner' | 'dependent';
  /** First name / short display label, e.g. "Amara" or "Sam". */
  name: string;
  /** Full label, e.g. "Sam (Uni Brother)" for dependents, or owner name. */
  label: string;
  ownerName: string;
  keyId?: string;
  key?: SpendingKey;
}

export const DEFAULT_RULES: WalletRules = {
  globalMaxPerTapUsd: 50,
  defaultWeeklyAllowanceUsd: 30,
  requirePasskeyAboveUsd: 25,
  panicFreezeAll: false,
  restrictToAllowlist: true,
  allowedPayees: ['Campus Cafe', "Mia's Bakery", 'Transit', 'Bookshop'],
};

const CURRENCY_CODES: CurrencyCode[] = ['USD', 'NGN', 'KES', 'IDR', 'EUR', 'GBP', 'SGD'];

export interface NewKeyInput {
  kind: KeyKind;
  label: string;
  period: 'daily' | 'weekly';
  periodLimitUsd: number;
  maxPerTapUsd: number;
  expiresAt: string;
}

export interface SpendResult {
  ok: boolean;
  refused?: boolean;
  transaction?: WalletTransaction;
  reason?: string;
  ruleTriggered?: string;
  error?: string;
}

export interface CardPayResult {
  ok: boolean;
  refused?: boolean;
  transaction?: WalletTransaction;
  reason?: string;
  error?: string;
}

interface WalletData {
  balanceUsd: number;
  currency: CurrencyCode;
  rules: WalletRules;
  keys: SpendingKey[];
  txs: WalletTransaction[];
  ownerName: string;
  /** Fiber-style test wallet address shown on the owner/dependent profile card. */
  address: string;
  /** ISO timestamp when this wallet was created (for "Member since …"). */
  createdAt: string;
  mode: WalletMode;
  /** True for a device booted from an invite link: a scoped allowance wallet with no owner view. */
  standalone: boolean;
  /** Kivo Dollar Card (test), null until the owner runs the test ID check. */
  card: DollarCard | null;
  subscriptions: CardSubscription[];
  /** Personal + Family savings pots with simulated test yield. */
  savings: SavingsState;
  /** Kivo Shop (test), owner shop with limits + optional paired helper key. */
  shop: ShopState | null;
  /** Recipients saved by the owner (bank / mobile money details). Demo wallet gets seeded contacts. */
  contacts: SavedContact[];
  /** Playful avatar sticker chosen on Home (optional, validated against STICKERS). */
  sticker?: string;
  /** 12-word recovery phrase + backup timestamps (real wallets only). */
  recovery?: RecoveryInfo;
}

export interface RecoveryInfo {
  /** BIP39 12-word recovery phrase. Stored on this device so the owner can view it again in Me. */
  phrase: string;
  createdAt: string;
  /** When the owner confirmed they wrote the phrase down. */
  confirmedAt?: string;
  /** When an encrypted backup file was last created from this wallet. */
  backupAt?: string;
}

/** Input for saving or updating a recipient contact. */
export interface ContactInput {
  name: string;
  city?: string;
  country?: string;
  currency: CurrencyCode;
  method: PayoutMethod;
  provider?: string;
  accountNumber: string;
}

export interface InvitePeek {
  mode: WalletMode;
  key: SpendingKey;
  ownerName: string;
  standalone: boolean;
}

export interface WalletContextValue {
  hydrated: boolean;
  unlocked: boolean;
  authMethod: AuthMethod | null;
  passkeyInfo: StoredPasskey | null;
  backupPasskeyInfo: StoredPasskey | null;
  hasRealWallet: boolean;
  hasDemoWallet: boolean;
  walletMode: WalletMode;
  isDemo: boolean;
  isStandalone: boolean;
  ownerName: string;
  /** Playful avatar sticker picked on Home (null until chosen). */
  sticker: string | null;
  setSticker: (sticker: string) => void;
  walletAddress: string;
  walletCreatedAt: string;
  profile: ProfileView;
  peekInvite: (keyId: string) => InvitePeek | null;

  /* Onboarding & auth */
  unlockWithWebAuthn: () => Promise<{ ok: boolean; error?: string }>;
  unlockWithDemo: () => void;
  createWallet: (input: { name: string; currency: CurrencyCode }) => Promise<{ ok: boolean; error?: string }>;
  completeWalletSetup: (input: {
    name: string;
    currency: CurrencyCode;
  }) => Promise<{ ok: boolean; error?: string }>;
  acceptInvite: (input: {
    name: string;
    currency: CurrencyCode;
    invite: InvitePayload;
  }) => Promise<{ ok: boolean; error?: string }>;
  openInviteFromLocal: (
    mode: WalletMode,
    keyId: string,
  ) => { ok: boolean; error?: string };
  addBackupPasskey: () => Promise<{ ok: boolean; error?: string }>;
  removeBackupPasskey: () => void;
  lock: () => void;

  /* Recovery phrase + encrypted backup */
  recoveryPhrase: string | null;
  recoveryInfo: { createdAt: string; confirmedAt?: string; backupAt?: string } | null;
  pendingRecoveryOnboarding: boolean;
  confirmRecoveryPhrase: () => void;
  skipRecoveryForNow: () => void;
  ensureRecoveryPhrase: () => { ok: boolean; phrase?: string; error?: string };
  downloadEncryptedBackup: () => Promise<{
    ok: boolean;
    filename?: string;
    text?: string;
    code?: string;
    error?: string;
  }>;
  restoreWalletFromBackup: (input: { data: unknown; phrase: string }) => Promise<{ ok: boolean; error?: string }>;

  /* Household profiles */
  openDependent: (keyId: string) => boolean;
  switchToOwner: () => void;

  balanceUsd: number;
  currency: CurrencyCode;
  setCurrency: (code: CurrencyCode) => void;

  /* Kivo Dollar Card (test) + subscriptions */
  card: DollarCard | null;
  subscriptions: CardSubscription[];
  cardSpentTodayUsd: number;
  cardRemainingTodayUsd: number;
  issueCard: (input?: { holderName?: string }) => Promise<{ ok: boolean; error?: string }>;
  topUpCard: (amountUsd: number) => CardPayResult;
  setCardFrozen: (frozen: boolean) => void;
  paySubscription: (plan: SubscriptionPayInput) => Promise<CardPayResult>;
  removeSubscription: (subscriptionId: string) => void;

  /* Savings (personal + family, simulated test yield) */
  savings: SavingsState;
  saveToSavings: (scope: SavingsScope, amountUsd: number) => CardPayResult;
  withdrawFromSavings: (scope: SavingsScope, amountUsd: number) => CardPayResult;
  setFamilyPayoutPlan: (input: {
    amountUsd: number;
    dayOfMonth: number;
    time: string;
  }) => { ok: boolean; error?: string };
  clearFamilyPayoutPlan: () => void;
  releaseFamilyPayoutNow: () => CardPayResult;
  simulateSavingsYield: (scope: SavingsScope, days?: number) => {
    ok: boolean;
    error?: string;
    earned?: number;
  };

  /* Kivo Shop (test shop with limits + helper key) */
  shop: ShopState | null;
  isShopHelper: boolean;
  shopSalesTodayUsd: number;
  shopSalesTodayCount: number;
  shopSalesTodayAverageUsd: number;
  openShop: (input: {
    name: string;
    tagline?: string;
    perSaleLimitUsd?: number;
    dailyLimitUsd?: number;
  }) => { ok: boolean; error?: string };
  updateShopSettings: (patch: {
    name?: string;
    tagline?: string;
    perSaleLimitUsd?: number;
    dailyLimitUsd?: number;
  }) => { ok: boolean; error?: string };
  setShopPaused: (paused: boolean) => void;
  addShopProduct: (input: { name: string; priceUsd: number }) => { ok: boolean; error?: string };
  removeShopProduct: (productId: string) => void;
  openShopStall: (input: { name?: string; tagline?: string }) => { ok: boolean; error?: string };
  /** Current dependent profile's paired terminal (null for owner, unpaired helpers or standalone). */
  shopTerminal: ShopTerminal | null;
  createShopPairing: (input: {
    keyId: string;
    name: string;
    perSaleLimitUsd: number;
    dailyLimitUsd: number;
  }) => { ok: boolean; code?: string; expiresAt?: string; error?: string };
  redeemShopPairing: (code: string) => { ok: boolean; error?: string; terminalId?: string };
  removeShopTerminal: (terminalId: string) => void;
  recordShopSale: (input: { amountUsd: number; note?: string }) => CardPayResult;
  withdrawShopBalance: (amountUsd: number) => CardPayResult;

  rules: WalletRules;
  updateRules: (patch: Partial<WalletRules>) => void;
  resetRules: () => void;

  keys: SpendingKey[];
  addKey: (input: NewKeyInput) => SpendingKey | null;
  setKeyFrozen: (keyId: string, frozen: boolean) => void;

  txs: WalletTransaction[];
  busyKeyId: string | null;
  ownerBusy: boolean;
  spendWithKey: (
    keyId: string,
    amountUsd: number,
    payee: string,
    memo?: string,
    /** Optional cross-border corridor display metadata (reference-rate quote). */
    corridor?: CorridorTransfer,
    /** Optional masked payout snapshot of the saved contact being paid. */
    payout?: PayoutSnapshot,
  ) => Promise<SpendResult>;
  ownerSend: (
    amountUsd: number,
    payee: string,
    memo?: string,
    /** Optional cross-border corridor display metadata (reference-rate quote). */
    corridor?: CorridorTransfer,
    /** Optional masked payout snapshot of the saved contact being paid. */
    payout?: PayoutSnapshot,
  ) => Promise<SpendResult>;
  addTestDollars: (amountUsd: number) => WalletTransaction | null;

  /* Saved contacts (owner wallet; demo wallet starts with seeded demo contacts) */
  contacts: SavedContact[];
  addContact: (input: ContactInput) => { ok: boolean; contact?: SavedContact; error?: string };
  updateContact: (
    contactId: string,
    input: ContactInput,
  ) => { ok: boolean; contact?: SavedContact; error?: string };
  removeContact: (contactId: string) => void;
  /**
   * Credits the owner's Kivo balance after the recipient Fiber node confirms a
   * receive invoice was paid (`Paid`). Idempotent per Fiber payment hash.
   */
  creditFiberReceive: (input: {
    amountUsd: number;
    paymentHash: string;
    description?: string;
  }) => { ok: boolean; tx?: WalletTransaction; error?: string };

  fiberStatus: FiberStatusResponse | null;
  fiberMode: FiberMode;
  fiberLoading: boolean;
  refreshFiberStatus: () => Promise<void>;

  activeReceipt: WalletTransaction | null;
  openReceipt: (tx: WalletTransaction) => void;
  closeReceipt: () => void;

  toast: string | null;
  notify: (message: string) => void;
  resetDemo: () => void;
}

const WalletContext = createContext<WalletContextValue | null>(null);

/* ------------------------------------------------------------------ */
/* Storage & session helpers                                           */
/* ------------------------------------------------------------------ */

function storageKeyFor(mode: WalletMode): string {
  return mode === 'demo' ? DEMO_STORAGE_KEY : REAL_STORAGE_KEY;
}

function randomHex(bytes: number): string {
  const arr = new Uint8Array(bytes);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < bytes; i += 1) arr[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
}

function makeId(prefix: string): string {
  return `${prefix}_${randomHex(6)}`;
}

function sanitizeRules(input: Partial<WalletRules> | undefined): WalletRules {
  const merged: WalletRules = { ...DEFAULT_RULES, ...(input ?? {}) };
  const clampMoney = (v: unknown, fallback: number, min: number, max: number) => {
    const n = Number(v);
    if (!Number.isFinite(n)) return fallback;
    return Math.round(Math.min(max, Math.max(min, n)) * 100) / 100;
  };
  const payeesRaw = Array.isArray(merged.allowedPayees) ? merged.allowedPayees : DEFAULT_RULES.allowedPayees;
  const seen = new Set<string>();
  const allowedPayees: string[] = [];
  for (const raw of payeesRaw) {
    if (typeof raw !== 'string') continue;
    const clean = raw.trim().slice(0, 40);
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    allowedPayees.push(clean);
    if (allowedPayees.length >= 24) break;
  }
  return {
    globalMaxPerTapUsd: clampMoney(merged.globalMaxPerTapUsd, DEFAULT_RULES.globalMaxPerTapUsd, 1, 500),
    defaultWeeklyAllowanceUsd: clampMoney(
      merged.defaultWeeklyAllowanceUsd,
      DEFAULT_RULES.defaultWeeklyAllowanceUsd,
      1,
      500,
    ),
    requirePasskeyAboveUsd: clampMoney(
      merged.requirePasskeyAboveUsd,
      DEFAULT_RULES.requirePasskeyAboveUsd,
      0,
      500,
    ),
    panicFreezeAll: Boolean(merged.panicFreezeAll),
    restrictToAllowlist: Boolean(merged.restrictToAllowlist),
    allowedPayees: allowedPayees.length > 0 ? allowedPayees : [...DEFAULT_RULES.allowedPayees],
  };
}

function createDemoData(): WalletData {
  const now = Date.now();
  const hoursAgo = (hours: number) => new Date(now - hours * 3600 * 1000).toISOString();

  return {
    balanceUsd: 45,
    currency: 'USD',
    rules: sanitizeRules(DEFAULT_RULES),
    ownerName: 'Kivo Owner',
    address: generateFiberAddress(),
    createdAt: new Date(now).toISOString(),
    mode: 'demo',
    standalone: false,
    card: null,
    subscriptions: [],
    savings: emptySavings(),
    shop: null,
    // Seeded demo contacts live ONLY in the demo wallet (the judge's playground).
    contacts: DEMO_SEED_CONTACTS.map((contact, index) => ({
      ...contact,
      id: `contact_demo_${index + 1}`,
      createdAt: hoursAgo(72 - index * 4),
    })),
    keys: [
      {
        id: 'key_sam_seed',
        kind: 'allowance',
        label: 'Sam (Uni Brother)',
        period: 'weekly',
        periodLimitUsd: 30,
        spentInPeriodUsd: 1.5,
        maxPerTapUsd: 10,
        // Keep the seeded demo key valid for a year so the judge path never expires.
        expiresAt: new Date(now + 365 * 24 * 60 * 60 * 1000).toISOString(),
        frozen: false,
        keyFingerprint: 'kivo_key_9f2a7c41d',
        createdAt: hoursAgo(72),
      },
    ],
    txs: [
      {
        id: 'seed_lunch',
        status: 'settled',
        type: 'allowance_spend',
        title: 'Sam (Uni Brother) → Campus Cafe',
        memo: 'Lunch',
        amountUsd: -1.5,
        routingFeeUsd: 0,
        latencyMs: 642,
        timestamp: hoursAgo(1),
        paymentHash: '0x3f7a9c2e51b84d06a1f0c9e8d7b6a5c4e3f2d1c0b9a8978675645342312f0e1d',
        keyId: 'key_sam_seed',
        mode: 'sandbox',
      },
      {
        id: 'seed_refused',
        status: 'refused',
        type: 'allowance_spend',
        title: 'Sam (Uni Brother) → Sneaker Store',
        memo: 'Sneakers',
        amountUsd: -12,
        routingFeeUsd: 0,
        latencyMs: 0,
        timestamp: hoursAgo(3),
        refusalReason: "Blocked: Exceeds Sam (Uni Brother)'s $10.00 max per tap.",
        keyId: 'key_sam_seed',
        mode: 'sandbox',
      },
      {
        id: 'seed_send',
        status: 'settled',
        type: 'send',
        title: 'You → Ada',
        memo: 'Cab split',
        amountUsd: -2,
        routingFeeUsd: 0,
        latencyMs: 588,
        timestamp: hoursAgo(26),
        paymentHash: '0xa1b2c3d4e5f60718293a4b5c6d7e8f90112233445566778899aabbccddeeff00',
        mode: 'sandbox',
      },
      {
        id: 'seed_faucet',
        status: 'settled',
        type: 'faucet',
        title: 'Test Dollars faucet',
        memo: 'Welcome credit',
        amountUsd: 48.5,
        routingFeeUsd: 0,
        latencyMs: 0,
        timestamp: hoursAgo(50),
        mode: 'sandbox',
      },
    ],
  };
}

function createFreshWalletData(name: string, currency: CurrencyCode, recoveryPhrase?: string): WalletData {
  const now = new Date().toISOString();
  return {
    balanceUsd: 0,
    currency,
    rules: sanitizeRules(DEFAULT_RULES),
    keys: [],
    txs: [],
    ownerName: name.trim().slice(0, 40) || 'Kivo Owner',
    address: generateFiberAddress(),
    createdAt: now,
    mode: 'wallet',
    standalone: false,
    card: null,
    subscriptions: [],
    savings: emptySavings(),
    shop: null,
    contacts: [],
    recovery: recoveryPhrase ? { phrase: recoveryPhrase, createdAt: now } : undefined,
  };
}

function createInvitedWalletData(invite: InvitePayload, currency: CurrencyCode, recoveryPhrase?: string): WalletData {
  const now = new Date().toISOString();
  const key: SpendingKey = {
    ...invite.key,
    id: invite.key.id || makeId('key'),
    kind: 'allowance',
    spentInPeriodUsd: 0,
    frozen: false,
  };
  return {
    // Used only for the API's channel-balance sanity check; allowance views never show it.
    balanceUsd: Math.max(1000, Math.round(key.periodLimitUsd * 10)),
    currency,
    rules: sanitizeRules({ ...DEFAULT_RULES, ...invite.rules, panicFreezeAll: false }),
    keys: [key],
    txs: [],
    ownerName: invite.ownerName || 'Household',
    address: generateFiberAddress(),
    createdAt: now,
    mode: 'wallet',
    standalone: true,
    card: null,
    subscriptions: [],
    savings: emptySavings(),
    shop: null,
    contacts: [],
    recovery: recoveryPhrase ? { phrase: recoveryPhrase, createdAt: now } : undefined,
  };
}

function normalizeCard(raw: unknown): DollarCard | null {
  if (!raw || typeof raw !== 'object') return null;
  const c = raw as Partial<DollarCard>;
  const digits = typeof c.last4 === 'string' ? c.last4.replace(/\D/g, '').slice(-4) : '';
  if (digits.length !== 4) return null;
  const balance = Number(c.balanceUsd);
  const limit = Number(c.dailyLimitUsd);
  return {
    id: typeof c.id === 'string' && c.id ? c.id : makeId('card'),
    last4: digits,
    expiry: typeof c.expiry === 'string' && c.expiry ? c.expiry : '12/29',
    cvv: typeof c.cvv === 'string' && c.cvv ? c.cvv.slice(0, 4) : '123',
    holderName:
      typeof c.holderName === 'string' && c.holderName.trim()
        ? c.holderName.trim().slice(0, 40)
        : 'Kivo Owner',
    balanceUsd: Number.isFinite(balance) ? Math.max(0, round2(balance)) : 0,
    dailyLimitUsd: Number.isFinite(limit)
      ? Math.min(1000, Math.max(1, round2(limit)))
      : CARD_DAILY_LIMIT_USD,
    frozen: Boolean(c.frozen),
    idVerified: Boolean(c.idVerified),
    createdAt:
      typeof c.createdAt === 'string' && c.createdAt
        ? c.createdAt
        : new Date().toISOString(),
  };
}

function normalizeSubscriptions(raw: unknown): CardSubscription[] {
  if (!Array.isArray(raw)) return [];
  const out: CardSubscription[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const s = item as Partial<CardSubscription>;
    if (
      typeof s.id !== 'string' ||
      typeof s.serviceId !== 'string' ||
      typeof s.provider !== 'string' ||
      typeof s.name !== 'string'
    ) {
      continue;
    }
    const amount = Number(s.amountUsd);
    if (!Number.isFinite(amount) || amount <= 0) continue;
    if (s.cadence !== 'monthly') continue;
    if (typeof s.nextDueAt !== 'string' || Number.isNaN(new Date(s.nextDueAt).getTime())) {
      continue;
    }
    out.push({
      id: s.id,
      serviceId: s.serviceId,
      provider: s.provider.slice(0, 40),
      name: s.name.slice(0, 60),
      amountUsd: round2(amount),
      cadence: 'monthly',
      nextDueAt: s.nextDueAt,
      lastPaidAt: typeof s.lastPaidAt === 'string' ? s.lastPaidAt : undefined,
      createdAt:
        typeof s.createdAt === 'string' && s.createdAt
          ? s.createdAt
          : new Date().toISOString(),
    });
    if (out.length >= 24) break;
  }
  return out;
}

function spentOnCardToday(txs: WalletTransaction[], now: Date = new Date()): number {
  let total = 0;
  for (const tx of txs) {
    if (tx.type !== 'card_spend' || tx.status !== 'settled') continue;
    const d = new Date(tx.timestamp);
    if (
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate()
    ) {
      total += Math.abs(tx.amountUsd);
    }
  }
  return round2(total);
}

function normalizeBucket(raw: unknown, fallbackIso: string): SavingsBucket {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<SavingsBucket>;
  const balance = Number(r.balanceUsd);
  const earned = Number(r.earnedUsd);
  const last =
    typeof r.lastAccruedAt === 'string' && !Number.isNaN(new Date(r.lastAccruedAt).getTime())
      ? r.lastAccruedAt
      : fallbackIso;
  return {
    balanceUsd: Number.isFinite(balance) && balance > 0 ? balance : 0,
    earnedUsd: Number.isFinite(earned) && earned > 0 ? earned : 0,
    lastAccruedAt: last,
  };
}

function normalizeSavings(raw: unknown): SavingsState {
  if (!raw || typeof raw !== 'object') return emptySavings();
  const r = raw as Partial<SavingsState>;
  const nowIso = new Date().toISOString();
  const personal = normalizeBucket(r.personal, nowIso);
  const family = normalizeBucket(r.family, nowIso);
  let familyPlan: FamilyPayoutPlan | null = null;
  const p = r.familyPlan as Partial<FamilyPayoutPlan> | null | undefined;
  if (p && typeof p === 'object') {
    const amount = Number(p.amountUsd);
    const day = Number(p.dayOfMonth);
    const time =
      typeof p.time === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(p.time) ? p.time : null;
    const nextRun =
      typeof p.nextRunAt === 'string' && !Number.isNaN(new Date(p.nextRunAt).getTime())
        ? p.nextRunAt
        : null;
    if (
      Number.isFinite(amount) &&
      amount > 0 &&
      Number.isInteger(day) &&
      day >= 1 &&
      day <= 28 &&
      time &&
      nextRun
    ) {
      familyPlan = {
        amountUsd: round2(amount),
        dayOfMonth: day,
        time,
        nextRunAt: nextRun,
        lastRunAt: typeof p.lastRunAt === 'string' ? p.lastRunAt : undefined,
        createdAt:
          typeof p.createdAt === 'string' && p.createdAt ? p.createdAt : nowIso,
      };
    }
  }
  return { personal, family, familyPlan };
}

function normalizeShop(raw: unknown): ShopState | null {
  if (!raw || typeof raw !== 'object') return null;
  const s = raw as Partial<ShopState> & { helperKeyId?: unknown };
  if (typeof s.id !== 'string' || typeof s.name !== 'string' || !s.name.trim()) return null;
  const perSale = Number(s.perSaleLimitUsd);
  const daily = Number(s.dailyLimitUsd);
  const perSaleLimitUsd =
    Number.isFinite(perSale) && perSale > 0
      ? Math.min(10000, round2(perSale))
      : SHOP_DEFAULT_PER_SALE_USD;
  const dailyRaw =
    Number.isFinite(daily) && daily > 0
      ? Math.min(100000, round2(daily))
      : SHOP_DEFAULT_DAILY_USD;
  const dailyLimitUsd = Math.max(perSaleLimitUsd, dailyRaw);

  const products: ShopProduct[] = [];
  if (Array.isArray(s.products)) {
    for (const item of s.products) {
      if (!item || typeof item !== 'object') continue;
      const p = item as Partial<ShopProduct>;
      if (typeof p.id !== 'string' || typeof p.name !== 'string') continue;
      const price = Number(p.priceUsd);
      if (!Number.isFinite(price) || price <= 0) continue;
      const name = p.name.trim().slice(0, 40);
      if (!name) continue;
      products.push({ id: p.id, name, priceUsd: Math.min(10000, round2(price)) });
      if (products.length >= SHOP_MAX_PRODUCTS) break;
    }
  }

  const openedAt =
    typeof s.openedAt === 'string' && s.openedAt ? s.openedAt : new Date().toISOString();

  const terminals: ShopTerminal[] = [];
  const pushTerminal = (rawT: unknown) => {
    if (!rawT || typeof rawT !== 'object' || terminals.length >= SHOP_MAX_TERMINALS) return;
    const t = rawT as Partial<ShopTerminal>;
    if (typeof t.keyId !== 'string' || !t.keyId) return;
    if (terminals.some((x) => x.keyId === t.keyId)) return;
    const tPerSale = Number(t.perSaleLimitUsd);
    const tDaily = Number(t.dailyLimitUsd);
    const ps =
      Number.isFinite(tPerSale) && tPerSale > 0
        ? Math.min(perSaleLimitUsd, round2(tPerSale))
        : perSaleLimitUsd;
    const dlRaw =
      Number.isFinite(tDaily) && tDaily > 0
        ? Math.min(dailyLimitUsd, round2(tDaily))
        : dailyLimitUsd;
    terminals.push({
      id: typeof t.id === 'string' && t.id ? t.id : makeId('term'),
      keyId: t.keyId,
      name:
        typeof t.name === 'string' && t.name.trim()
          ? t.name.trim().slice(0, 40)
          : 'Paired phone',
      perSaleLimitUsd: ps,
      dailyLimitUsd: Math.max(ps, dlRaw),
      pairedAt: typeof t.pairedAt === 'string' && t.pairedAt ? t.pairedAt : openedAt,
    });
  };
  if (Array.isArray(s.terminals)) {
    for (const t of s.terminals) pushTerminal(t);
  }
  // Migration: older builds stored a single helperKeyId → treat it as a paired terminal.
  if (terminals.length === 0 && typeof s.helperKeyId === 'string' && s.helperKeyId) {
    pushTerminal({
      keyId: s.helperKeyId,
      name: 'Paired phone',
      perSaleLimitUsd,
      dailyLimitUsd,
      pairedAt: openedAt,
    });
  }

  let pendingPairing: PendingPairing | null = null;
  const pp = s.pendingPairing as Partial<PendingPairing> | null | undefined;
  if (pp && typeof pp === 'object') {
    const code = typeof pp.code === 'string' ? pp.code.trim().toUpperCase() : '';
    const keyId = typeof pp.keyId === 'string' ? pp.keyId : '';
    const name = typeof pp.name === 'string' ? pp.name.trim().slice(0, 40) : '';
    const exp = typeof pp.expiresAt === 'string' ? new Date(pp.expiresAt).getTime() : NaN;
    const ps = Number(pp.perSaleLimitUsd);
    const dl = Number(pp.dailyLimitUsd);
    if (
      /^[A-Z0-9]{6}$/.test(code) &&
      keyId &&
      name &&
      Number.isFinite(exp) &&
      Number.isFinite(ps) &&
      Number.isFinite(dl) &&
      ps > 0 &&
      dl >= ps
    ) {
      const cleanPs = Math.min(perSaleLimitUsd, round2(ps));
      pendingPairing = {
        code,
        keyId,
        name,
        perSaleLimitUsd: cleanPs,
        dailyLimitUsd: Math.max(cleanPs, Math.min(dailyLimitUsd, round2(dl))),
        createdAt:
          typeof pp.createdAt === 'string' && pp.createdAt
            ? pp.createdAt
            : new Date().toISOString(),
        expiresAt: new Date(exp).toISOString(),
      };
    }
  }

  const stallOpen = typeof s.stallOpen === 'boolean' ? s.stallOpen : products.length > 0;

  return {
    id: s.id,
    name: s.name.trim().slice(0, 40),
    tagline: typeof s.tagline === 'string' ? s.tagline.trim().slice(0, 80) : '',
    openedAt,
    paused: Boolean(s.paused),
    perSaleLimitUsd,
    dailyLimitUsd,
    products,
    terminals,
    pendingPairing,
    stallOpen,
    balanceUsd:
      Number.isFinite(Number(s.balanceUsd)) && Number(s.balanceUsd) > 0
        ? round2(Number(s.balanceUsd))
        : 0,
    address: isValidFiberAddress(s.address) ? s.address : generateFiberAddress(),
  };
}

const MAX_SAVED_CONTACTS = 40;

function normalizeContacts(raw: unknown): SavedContact[] {
  if (!Array.isArray(raw)) return [];
  const out: SavedContact[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const c = item as Partial<SavedContact>;
    const name = typeof c.name === 'string' ? c.name.trim().replace(/\s+/g, ' ').slice(0, 40) : '';
    const currency = c.currency as CurrencyCode;
    const accountNumber =
      typeof c.accountNumber === 'string' ? c.accountNumber.trim().replace(/\s+/g, ' ').slice(0, 40) : '';
    const accountChars = accountNumber.replace(/[^0-9A-Za-z]/g, '').length;
    if (!name || !CURRENCY_CODES.includes(currency) || accountChars < 4) continue;
    out.push({
      id: typeof c.id === 'string' && c.id ? c.id : makeId('contact'),
      name,
      city: typeof c.city === 'string' && c.city.trim() ? c.city.trim().slice(0, 40) : undefined,
      country:
        typeof c.country === 'string' && c.country.trim() ? c.country.trim().slice(0, 40) : undefined,
      currency,
      method: c.method === 'mobile_money' ? 'mobile_money' : 'bank',
      provider:
        typeof c.provider === 'string' && c.provider.trim() ? c.provider.trim().slice(0, 40) : undefined,
      accountNumber,
      createdAt:
        typeof c.createdAt === 'string' && !Number.isNaN(new Date(c.createdAt).getTime())
          ? c.createdAt
          : new Date().toISOString(),
    });
    if (out.length >= MAX_SAVED_CONTACTS) break;
  }
  return out;
}

function sanitizeContactInput(
  input: ContactInput,
): { value: Omit<SavedContact, 'id' | 'createdAt'> } | { error: string } {
  const name = (input.name ?? '').trim().replace(/\s+/g, ' ').slice(0, 40);
  if (!name) return { error: 'Add the contact’s name.' };
  if (!CURRENCY_CODES.includes(input.currency)) return { error: 'Pick the contact’s currency.' };
  const method: PayoutMethod = input.method === 'mobile_money' ? 'mobile_money' : 'bank';
  const accountNumber = (input.accountNumber ?? '').trim().replace(/\s+/g, ' ').slice(0, 40);
  if (accountNumber.replace(/[^0-9A-Za-z]/g, '').length < 4) {
    return {
      error:
        method === 'mobile_money'
          ? 'Add the mobile money number (at least 4 digits).'
          : 'Add the bank account number (at least 4 digits).',
    };
  }
  if (!/^[0-9A-Za-z +-]+$/.test(accountNumber)) {
    return { error: 'Account number can use letters, digits, spaces, + and -.' };
  }
  return {
    value: {
      name,
      city: (input.city ?? '').trim().slice(0, 40) || undefined,
      country: (input.country ?? '').trim().slice(0, 40) || undefined,
      currency: input.currency,
      method,
      provider: (input.provider ?? '').trim().slice(0, 40) || undefined,
      accountNumber,
    },
  };
}

/** Only a masked snapshot (last 4) of payout details is ever stored on a transaction. */
function sanitizePayout(raw: unknown): PayoutSnapshot | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const r = raw as Partial<PayoutSnapshot>;
  const last4 = typeof r.last4 === 'string' ? accountLast4(r.last4) : '';
  if (last4.length !== 4) return undefined;
  const provider =
    typeof r.provider === 'string' && r.provider.trim() ? r.provider.trim().slice(0, 40) : undefined;
  return { method: r.method === 'mobile_money' ? 'mobile_money' : 'bank', provider, last4 };
}

function normalizeRecovery(raw: unknown, mode: WalletMode): RecoveryInfo | undefined {
  if (mode !== 'wallet' || !raw || typeof raw !== 'object') return undefined;
  const r = raw as Partial<RecoveryInfo>;
  const phrase = sanitizeStoredPhrase(r.phrase);
  if (!phrase) return undefined;
  const iso = (value: unknown): string | undefined =>
    typeof value === 'string' && !Number.isNaN(new Date(value).getTime()) ? value : undefined;
  return {
    phrase,
    createdAt: iso(r.createdAt) ?? new Date().toISOString(),
    confirmedAt: iso(r.confirmedAt),
    backupAt: iso(r.backupAt),
  };
}

function normalizeData(raw: unknown, fallbackMode: WalletMode): WalletData | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<WalletData>;
  if (typeof r.balanceUsd !== 'number' || !Number.isFinite(r.balanceUsd)) return null;
  if (!Array.isArray(r.keys) || !Array.isArray(r.txs)) return null;
  const currency = CURRENCY_CODES.includes(r.currency as CurrencyCode)
    ? (r.currency as CurrencyCode)
    : 'USD';
  const mode: WalletMode = r.mode === 'demo' || r.mode === 'wallet' ? r.mode : fallbackMode;
  const keys = r.keys.filter(
    (k): k is SpendingKey =>
      !!k && typeof k === 'object' && typeof k.id === 'string' && typeof k.label === 'string',
  );
  const txs = r.txs.filter(
    (t): t is WalletTransaction =>
      !!t && typeof t === 'object' && typeof t.id === 'string' && typeof t.title === 'string',
  );
  return {
    balanceUsd: round2(Math.max(0, r.balanceUsd)),
    currency,
    rules: sanitizeRules(r.rules),
    keys,
    txs,
    ownerName:
      typeof r.ownerName === 'string' && r.ownerName.trim()
        ? r.ownerName.trim().slice(0, 40)
        : 'Kivo Owner',
    address: isValidFiberAddress(r.address) ? r.address : generateFiberAddress(),
    createdAt:
      typeof r.createdAt === 'string' && !Number.isNaN(new Date(r.createdAt).getTime())
        ? r.createdAt
        : new Date().toISOString(),
    mode,
    standalone: Boolean(r.standalone),
    card: normalizeCard(r.card),
    subscriptions: normalizeSubscriptions(r.subscriptions),
    savings: normalizeSavings(r.savings),
    shop: normalizeShop(r.shop),
    contacts: normalizeContacts(r.contacts),
    sticker: isValidSticker(r.sticker) ? r.sticker : undefined,
    recovery: normalizeRecovery(r.recovery, mode),
  };
}

function readWallet(mode: WalletMode): WalletData | null {
  try {
    const raw = localStorage.getItem(storageKeyFor(mode));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { version?: number; data?: unknown };
    if (parsed?.version !== STORAGE_VERSION) return null;
    return normalizeData(parsed.data, mode);
  } catch {
    return null;
  }
}

function writeWallet(data: WalletData): void {
  try {
    localStorage.setItem(
      storageKeyFor(data.mode),
      JSON.stringify({ version: STORAGE_VERSION, data }),
    );
  } catch {
    /* storage full / unavailable, keep in-memory state */
  }
}

function profileToSessionValue(profile: ActiveProfile): string {
  return profile.role === 'dependent' && profile.keyId ? `dep:${profile.keyId}` : 'owner';
}

function writeSession(mode: WalletMode, auth: AuthMethod, profile: ActiveProfile): void {
  try {
    sessionStorage.setItem(SESSION_KEY, auth);
    sessionStorage.setItem(SESSION_MODE_KEY, mode);
    sessionStorage.setItem(ACTIVE_PROFILE_KEY, profileToSessionValue(profile));
  } catch {
    /* ignore */
  }
}

function clearSession(): void {
  try {
    sessionStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_MODE_KEY);
    sessionStorage.removeItem(ACTIVE_PROFILE_KEY);
  } catch {
    /* ignore */
  }
}

/* ------------------------------------------------------------------ */
/* Provider                                                            */
/* ------------------------------------------------------------------ */

export function WalletProvider({ children }: { children: ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [authMethod, setAuthMethod] = useState<AuthMethod | null>(null);
  const [passkeyInfo, setPasskeyInfo] = useState<StoredPasskey | null>(null);
  const [backupPasskeyInfo, setBackupPasskeyInfo] = useState<StoredPasskey | null>(null);
  const [hasRealWallet, setHasRealWallet] = useState(false);
  const [hasDemoWallet, setHasDemoWallet] = useState(false);
  const [recoverySkipped, setRecoverySkipped] = useState(false);
  const [data, setData] = useState<WalletData>(() => createDemoData());
  const dataRef = useRef(data);
  dataRef.current = data;

  const [activeProfile, setActiveProfile] = useState<ActiveProfile>({ role: 'owner' });
  const activeProfileRef = useRef(activeProfile);
  activeProfileRef.current = activeProfile;

  const [fiberStatus, setFiberStatus] = useState<FiberStatusResponse | null>(null);
  const [fiberLoading, setFiberLoading] = useState(true);
  const fiberMode: FiberMode = fiberStatus?.mode ?? 'sandbox';
  const fiberModeRef = useRef<FiberMode>(fiberMode);
  fiberModeRef.current = fiberMode;

  const [busyKeyId, setBusyKeyId] = useState<string | null>(null);
  const [ownerBusy, setOwnerBusy] = useState(false);
  const [activeReceipt, setActiveReceipt] = useState<WalletTransaction | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  const notify = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2400);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, []);

  /* ---------- Hydrate from localStorage / sessionStorage ---------- */
  useEffect(() => {
    try {
      const storedPasskey = localStorage.getItem(PASSKEY_KEY);
      if (storedPasskey) {
        const parsedPk = JSON.parse(storedPasskey) as StoredPasskey;
        if (parsedPk && typeof parsedPk.credentialId === 'string') setPasskeyInfo(parsedPk);
      }
      const storedBackup = localStorage.getItem(BACKUP_PASSKEY_KEY);
      if (storedBackup) {
        const parsedBackup = JSON.parse(storedBackup) as StoredPasskey;
        if (parsedBackup && typeof parsedBackup.credentialId === 'string') {
          setBackupPasskeyInfo(parsedBackup);
        }
      }

      const realWallet = readWallet('wallet');
      setHasRealWallet(!!realWallet);
      setHasDemoWallet(!!readWallet('demo'));
      setRecoverySkipped(sessionStorage.getItem(RECOVERY_SKIP_KEY) === '1');

      const session = sessionStorage.getItem(SESSION_KEY);
      if (session === 'webauthn' || session === 'demo') {
        const mode: WalletMode = sessionStorage.getItem(SESSION_MODE_KEY) === 'demo' ? 'demo' : 'wallet';
        const stored = readWallet(mode);
        if (stored) {
          setData(stored);
          setAuthMethod(session);
          setUnlocked(true);
          let nextProfile: ActiveProfile = { role: 'owner' };
          if (stored.standalone) {
            const firstKey = stored.keys.find((k) => k.kind === 'allowance');
            if (firstKey) nextProfile = { role: 'dependent', keyId: firstKey.id };
          } else {
            const sessionProfile = sessionStorage.getItem(ACTIVE_PROFILE_KEY) ?? 'owner';
            if (sessionProfile.startsWith('dep:')) {
              const keyId = sessionProfile.slice(4);
              const exists = stored.keys.some((k) => k.id === keyId && k.kind === 'allowance');
              if (exists) nextProfile = { role: 'dependent', keyId };
            }
          }
          setActiveProfile(nextProfile);
        } else {
          clearSession();
        }
      }
    } catch {
      /* ignore corrupt storage */
    }
    setHydrated(true);
  }, []);

  /* ---------- Persist the active ledger ---------- */
  useEffect(() => {
    if (!hydrated || !unlocked) return;
    writeWallet(data);
    if (data.mode === 'wallet') setHasRealWallet(true);
    if (data.mode === 'demo') setHasDemoWallet(true);
  }, [data, hydrated, unlocked]);

  /*
   * Keep the server policy session in step with owner-side edits (new keys,
   * freeze, Wallet Rules, faucet or receive credits). The Pay route reads
   * policy state only from that sealed session; a sync also runs right before
   * each payment attempt, so a spend never races this timer.
   */
  useEffect(() => {
    if (!hydrated || !unlocked) return;
    const timer = window.setTimeout(() => {
      const snapshot = dataRef.current;
      void syncPolicySession({
        walletId: snapshot.address,
        ownerName: snapshot.ownerName,
        balanceUsd: snapshot.balanceUsd,
        rules: snapshot.rules,
        keys: snapshot.keys,
      });
    }, 200);
    return () => window.clearTimeout(timer);
  }, [hydrated, unlocked, data.balanceUsd, data.rules, data.keys]);

  /* ---------- Live sync across tabs sharing the same ledger ---------- */
  useEffect(() => {
    if (!hydrated) return;
    const onStorage = (event: StorageEvent) => {
      if (!event.key || event.newValue === null) return;
      const current = dataRef.current;
      if (event.key !== storageKeyFor(current.mode)) return;
      try {
        const parsed = JSON.parse(event.newValue) as { version?: number; data?: unknown };
        if (parsed?.version !== STORAGE_VERSION) return;
        const normalized = normalizeData(parsed.data, current.mode);
        if (normalized && normalized.mode === current.mode) setData(normalized);
      } catch {
        /* ignore */
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [hydrated]);

  /* ---------- Fiber status ---------- */
  const refreshFiberStatus = useCallback(async () => {
    setFiberLoading(true);
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 7000);
    try {
      const res = await fetch('/api/fiber/status', { cache: 'no-store', signal: controller.signal });
      if (!res.ok) throw new Error(`Status endpoint returned ${res.status}`);
      const status = (await res.json()) as FiberStatusResponse;
      setFiberStatus(status);
    } catch (error) {
      setFiberStatus({
        mode: 'sandbox',
        checkedAt: new Date().toISOString(),
        owner: null,
        recipient: null,
        reason: error instanceof Error ? error.message : 'Status check failed.',
      });
    } finally {
      window.clearTimeout(timer);
      setFiberLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    void refreshFiberStatus();
  }, [hydrated, refreshFiberStatus]);

  const credentialIds = useCallback((): string[] => {
    return [passkeyInfo?.credentialId, backupPasskeyInfo?.credentialId].filter(
      (id): id is string => typeof id === 'string' && id.length > 0,
    );
  }, [passkeyInfo, backupPasskeyInfo]);

  /* ---------- Auth & onboarding ---------- */

  /** Open an existing real wallet with the passkey(s) registered on this browser. */
  const unlockWithWebAuthn = useCallback(async (): Promise<{ ok: boolean; error?: string }> => {
    if (!webAuthnSupported()) {
      return {
        ok: false,
        error: 'Passkeys are not available in this browser. Try the demo to explore Kivo.',
      };
    }
    const ids = credentialIds();
    if (ids.length === 0) {
      return { ok: false, error: 'No passkey found on this browser. Create a wallet to get started.' };
    }
    try {
      const ok = await verifyAnyPasskey(ids);
      if (!ok) {
        return { ok: false, error: 'Passkey verification failed. Try again.' };
      }
      const stored = readWallet('wallet');
      if (!stored) {
        return { ok: false, error: 'No wallet data found for this passkey on this browser.' };
      }
      let nextProfile: ActiveProfile = { role: 'owner' };
      if (stored.standalone) {
        const firstKey = stored.keys.find((k) => k.kind === 'allowance');
        if (firstKey) nextProfile = { role: 'dependent', keyId: firstKey.id };
      }
      setData(stored);
      setAuthMethod('webauthn');
      setUnlocked(true);
      setActiveProfile(nextProfile);
      writeSession('wallet', 'webauthn', nextProfile);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: describePasskeyError(error) };
    }
  }, [credentialIds]);

  /** Create a brand-new wallet for a new user: passkey + name + currency → fresh empty ledger. */
  const createWallet = useCallback(
    async (input: { name: string; currency: CurrencyCode }): Promise<{ ok: boolean; error?: string }> => {
      const name = input.name.trim().slice(0, 40);
      if (!name) return { ok: false, error: 'Tell us what people should call you.' };
      if (!webAuthnSupported()) {
        return {
          ok: false,
          error: 'Passkeys are not available in this browser. Use the demo to explore Kivo instead.',
        };
      }
      try {
        const info = await createPasskey(name);
        localStorage.setItem(PASSKEY_KEY, JSON.stringify(info));
        setPasskeyInfo(info);
        const phrase = generateRecoveryPhrase();
        const fresh = createFreshWalletData(name, input.currency, phrase);
        writeWallet(fresh);
        setHasRealWallet(true);
        setData(fresh);
        setAuthMethod('webauthn');
        setUnlocked(true);
        setActiveProfile({ role: 'owner' });
        writeSession('wallet', 'webauthn', { role: 'owner' });
        return { ok: true };
      } catch (error) {
        return { ok: false, error: describePasskeyError(error) };
      }
    },
    [],
  );

  /** Existing passkey from a previous build but no wallet data yet: verify it, then ask name/currency. */
  const completeWalletSetup = useCallback(
    async (input: { name: string; currency: CurrencyCode }): Promise<{ ok: boolean; error?: string }> => {
      const name = input.name.trim().slice(0, 40);
      if (!name) return { ok: false, error: 'Tell us what people should call you.' };
      const ids = credentialIds();
      if (ids.length === 0) {
        return { ok: false, error: 'No passkey found on this browser. Create a new wallet instead.' };
      }
      try {
        const ok = await verifyAnyPasskey(ids);
        if (!ok) return { ok: false, error: 'Passkey verification failed. Try again.' };
        const fresh = createFreshWalletData(name, input.currency, generateRecoveryPhrase());
        writeWallet(fresh);
        setHasRealWallet(true);
        setData(fresh);
        setAuthMethod('webauthn');
        setUnlocked(true);
        setActiveProfile({ role: 'owner' });
        writeSession('wallet', 'webauthn', { role: 'owner' });
        return { ok: true };
      } catch (error) {
        return { ok: false, error: describePasskeyError(error) };
      }
    },
    [credentialIds],
  );

  /** Accept a household invite on a device without the owner's ledger: scoped allowance wallet. */
  const acceptInvite = useCallback(
    async (input: {
      name: string;
      currency: CurrencyCode;
      invite: InvitePayload;
    }): Promise<{ ok: boolean; error?: string }> => {
      if (readWallet('wallet')) {
        return {
          ok: false,
          error: 'This browser already has a Kivo wallet. Open the invite from the owner’s wallet or use a device without a wallet.',
        };
      }
      try {
        const ids = credentialIds();
        if (ids.length === 0) {
          if (!webAuthnSupported()) {
            return {
              ok: false,
              error: 'Passkeys are not available in this browser, so this invite can’t be claimed here.',
            };
          }
          const info = await createPasskey(input.name.trim() || 'Kivo Member');
          localStorage.setItem(PASSKEY_KEY, JSON.stringify(info));
          setPasskeyInfo(info);
        } else {
          const ok = await verifyAnyPasskey(ids);
          if (!ok) return { ok: false, error: 'Passkey verification failed. Try again.' };
        }
        const invited = createInvitedWalletData(input.invite, input.currency, generateRecoveryPhrase());
        writeWallet(invited);
        setHasRealWallet(true);
        setData(invited);
        setAuthMethod('webauthn');
        setUnlocked(true);
        const profile: ActiveProfile = { role: 'dependent', keyId: invited.keys[0].id };
        setActiveProfile(profile);
        writeSession('wallet', 'webauthn', profile);
        notify(`Welcome, ${shortName(invited.keys[0].label)}`);
        return { ok: true };
      } catch (error) {
        return { ok: false, error: describePasskeyError(error) };
      }
    },
    [credentialIds, notify],
  );

  /** Demo: always explicit, never auto-entered after passkey creation. Uses its own storage. */
  const unlockWithDemo = useCallback(() => {
    const stored = readWallet('demo') ?? createDemoData();
    writeWallet(stored);
    setHasDemoWallet(true);
    setData(stored);
    setAuthMethod('demo');
    setUnlocked(true);
    setActiveProfile({ role: 'owner' });
    writeSession('demo', 'demo', { role: 'owner' });
  }, []);

  /** Open a dependent profile from the local ledger (invite opened in a tab on the same browser). */
  const openInviteFromLocal = useCallback(
    (mode: WalletMode, keyId: string): { ok: boolean; error?: string } => {
      const stored = readWallet(mode);
      if (!stored) return { ok: false, error: 'No matching wallet ledger on this browser.' };
      const key = stored.keys.find((k) => k.id === keyId && k.kind === 'allowance');
      if (!key) return { ok: false, error: 'That allowance key is no longer in the wallet.' };
      const auth: AuthMethod = mode === 'demo' ? 'demo' : 'webauthn';
      const profile: ActiveProfile = { role: 'dependent', keyId };
      setData(stored);
      setAuthMethod(auth);
      setUnlocked(true);
      setActiveProfile(profile);
      writeSession(mode, auth, profile);
      return { ok: true };
    },
    [],
  );

  const addBackupPasskey = useCallback(async (): Promise<{ ok: boolean; error?: string }> => {
    if (!webAuthnSupported()) {
      return {
        ok: false,
        error: 'Passkeys are not supported in this browser. Backup passkeys need WebAuthn.',
      };
    }
    if (backupPasskeyInfo) {
      return { ok: false, error: 'A backup passkey is already registered on this browser.' };
    }
    try {
      const info = await createPasskey('Kivo Backup', { backup: true });
      localStorage.setItem(BACKUP_PASSKEY_KEY, JSON.stringify(info));
      setBackupPasskeyInfo(info);
      notify('Backup passkey added');
      return { ok: true };
    } catch (error) {
      return { ok: false, error: describePasskeyError(error) };
    }
  }, [backupPasskeyInfo, notify]);

  const removeBackupPasskey = useCallback(() => {
    try {
      localStorage.removeItem(BACKUP_PASSKEY_KEY);
    } catch {
      /* ignore */
    }
    setBackupPasskeyInfo(null);
    notify('Backup passkey removed');
  }, [notify]);

  /* ---------- Recovery phrase + encrypted backup ---------- */

  const confirmRecoveryPhrase = useCallback(() => {
    try {
      sessionStorage.removeItem(RECOVERY_SKIP_KEY);
    } catch {
      /* ignore */
    }
    setRecoverySkipped(false);
    setData((prev) =>
      prev.recovery
        ? { ...prev, recovery: { ...prev.recovery, confirmedAt: new Date().toISOString() } }
        : prev,
    );
  }, []);

  const skipRecoveryForNow = useCallback(() => {
    try {
      sessionStorage.setItem(RECOVERY_SKIP_KEY, '1');
    } catch {
      /* ignore */
    }
    setRecoverySkipped(true);
  }, []);

  const ensureRecoveryPhrase = useCallback((): { ok: boolean; phrase?: string; error?: string } => {
    const current = dataRef.current;
    if (current.mode !== 'wallet') {
      return { ok: false, error: 'The demo wallet uses sample data and doesn’t need a recovery phrase.' };
    }
    if (current.recovery?.phrase) return { ok: true, phrase: current.recovery.phrase };
    try {
      const phrase = generateRecoveryPhrase();
      setData((prev) => ({
        ...prev,
        recovery: { phrase, createdAt: new Date().toISOString() },
      }));
      return { ok: true, phrase };
    } catch (error) {
      return {
        ok: false,
        error: error instanceof Error ? error.message : 'Could not create a recovery phrase.',
      };
    }
  }, []);

  const downloadEncryptedBackup = useCallback(async (): Promise<{
    ok: boolean;
    filename?: string;
    text?: string;
    code?: string;
    error?: string;
  }> => {
    const current = dataRef.current;
    const phrase = current.recovery?.phrase;
    if (current.mode !== 'wallet' || !phrase) {
      return { ok: false, error: 'Create your recovery phrase first.' };
    }
    try {
      const now = new Date().toISOString();
      // Stamp backupAt before encrypting so the backup file itself records when it was made.
      const snapshot: WalletData = current.recovery
        ? { ...current, recovery: { ...current.recovery, backupAt: now } }
        : current;
      const envelope = await createEncryptedBackup(phrase, snapshot);
      setData(snapshot);
      return {
        ok: true,
        filename: backupFilename(current.ownerName),
        text: backupFileText(envelope),
        code: backupCode(envelope),
      };
    } catch (error) {
      return {
        ok: false,
        error: error instanceof Error ? error.message : 'Could not create the encrypted backup.',
      };
    }
  }, []);

  /** Restore a decrypted backup on this device with a brand-new passkey. */
  const restoreWalletFromBackup = useCallback(
    async (input: { data: unknown; phrase: string }): Promise<{ ok: boolean; error?: string }> => {
      if (!webAuthnSupported()) {
        return {
          ok: false,
          error: 'Passkeys are not available in this browser, so the restored wallet can’t be secured here.',
        };
      }
      const restored = normalizeData(input.data, 'wallet');
      if (!restored || restored.mode !== 'wallet') {
        return { ok: false, error: 'That backup doesn’t contain a Kivo wallet.' };
      }
      if (!isValidRecoveryPhrase(input.phrase)) {
        return { ok: false, error: 'That recovery phrase is not valid.' };
      }
      try {
        const info = await createPasskey(restored.ownerName || 'Kivo Member');
        const now = new Date().toISOString();
        const next: WalletData = {
          ...restored,
          mode: 'wallet',
          recovery: {
            phrase: normalizePhrase(input.phrase),
            createdAt: restored.recovery?.createdAt ?? now,
            confirmedAt: now,
            backupAt: restored.recovery?.backupAt,
          },
        };
        localStorage.setItem(PASSKEY_KEY, JSON.stringify(info));
        try {
          localStorage.removeItem(BACKUP_PASSKEY_KEY);
          sessionStorage.removeItem(RECOVERY_SKIP_KEY);
        } catch {
          /* ignore */
        }
        setPasskeyInfo(info);
        setBackupPasskeyInfo(null);
        setRecoverySkipped(false);
        writeWallet(next);
        setHasRealWallet(true);
        setData(next);
        setAuthMethod('webauthn');
        setUnlocked(true);
        setActiveReceipt(null);
        const profile: ActiveProfile =
          next.standalone && next.keys[0]
            ? { role: 'dependent', keyId: next.keys[0].id }
            : { role: 'owner' };
        setActiveProfile(profile);
        writeSession('wallet', 'webauthn', profile);
        notify(`Welcome back, ${next.ownerName}`);
        return { ok: true };
      } catch (error) {
        return { ok: false, error: describePasskeyError(error) };
      }
    },
    [notify],
  );

  const lock = useCallback(() => {
    clearSession();
    setUnlocked(false);
    setAuthMethod(null);
    setActiveProfile({ role: 'owner' });
    setActiveReceipt(null);
  }, []);

  /* ---------- Household profiles ---------- */
  const openDependent = useCallback(
    (keyId: string): boolean => {
      const key = dataRef.current.keys.find((k) => k.id === keyId && k.kind === 'allowance');
      if (!key) return false;
      const profile: ActiveProfile = { role: 'dependent', keyId };
      setActiveProfile(profile);
      try {
        sessionStorage.setItem(ACTIVE_PROFILE_KEY, profileToSessionValue(profile));
      } catch {
        /* ignore */
      }
      notify(`Now viewing ${shortName(key.label)}’s wallet`);
      return true;
    },
    [notify],
  );

  const switchToOwner = useCallback(() => {
    if (dataRef.current.standalone) return;
    setActiveProfile({ role: 'owner' });
    try {
      sessionStorage.setItem(ACTIVE_PROFILE_KEY, 'owner');
    } catch {
      /* ignore */
    }
    notify(`Back to ${dataRef.current.ownerName}’s wallet`);
  }, [notify]);

  /** Read-only peek (no secrets, no balance) at local ledgers to match an invite link. */
  const peekInvite = useCallback((keyId: string): InvitePeek | null => {
    for (const mode of ['wallet', 'demo'] as WalletMode[]) {
      const stored = readWallet(mode);
      if (!stored) continue;
      const key = stored.keys.find((k) => k.id === keyId && k.kind === 'allowance');
      if (key) {
        return { mode, key, ownerName: stored.ownerName, standalone: stored.standalone };
      }
    }
    return null;
  }, []);

  /* ---------- Wallet actions ---------- */
  const setCurrency = useCallback((code: CurrencyCode) => {
    if (!CURRENCY_CODES.includes(code)) return;
    setData((prev) => ({ ...prev, currency: code }));
  }, []);

  const updateRules = useCallback((patch: Partial<WalletRules>) => {
    if (activeProfileRef.current.role === 'dependent') return;
    setData((prev) => {
      const nextRules = sanitizeRules({ ...prev.rules, ...patch });
      return { ...prev, rules: nextRules };
    });
  }, []);

  const resetRules = useCallback(() => {
    if (activeProfileRef.current.role === 'dependent') return;
    setData((prev) => ({ ...prev, rules: sanitizeRules(DEFAULT_RULES) }));
  }, []);

  const addKey = useCallback(
    (input: NewKeyInput): SpendingKey | null => {
      if (activeProfileRef.current.role === 'dependent') return null;
      const label = input.label.trim().slice(0, 60);
      if (!label) return null;
      const limit = round2(Math.min(500, Math.max(0.5, Number(input.periodLimitUsd) || 0)));
      const maxTap = round2(Math.min(500, Math.max(0.25, Number(input.maxPerTapUsd) || 0)));
      if (!Number.isFinite(limit) || !Number.isFinite(maxTap)) return null;
      const key: SpendingKey = {
        id: makeId('key'),
        kind: input.kind,
        label,
        period: input.period,
        periodLimitUsd: limit,
        spentInPeriodUsd: 0,
        maxPerTapUsd: maxTap,
        expiresAt: input.expiresAt,
        frozen: false,
        keyFingerprint: `kivo_key_${randomHex(9)}`,
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({ ...prev, keys: [key, ...prev.keys] }));
      notify(input.kind === 'allowance' ? 'Allowance key created' : 'Agent key created');
      return key;
    },
    [notify],
  );

  const setKeyFrozen = useCallback(
    (keyId: string, frozen: boolean) => {
      if (activeProfileRef.current.role === 'dependent') return;
      setData((prev) => ({
        ...prev,
        keys: prev.keys.map((k) => (k.id === keyId ? { ...k, frozen } : k)),
      }));
      notify(frozen ? 'Key frozen, spending blocked' : 'Key unfrozen, spending restored');
    },
    [notify],
  );

  /* ---------- Saved contacts (owner saves real payout details; demo wallet seeded) ---------- */

  const addContact = useCallback(
    (input: ContactInput): { ok: boolean; contact?: SavedContact; error?: string } => {
      if (activeProfileRef.current.role === 'dependent') {
        return { ok: false, error: 'Saved contacts belong to the owner wallet.' };
      }
      const clean = sanitizeContactInput(input);
      if ('error' in clean) return { ok: false, error: clean.error };
      if (dataRef.current.contacts.length >= MAX_SAVED_CONTACTS) {
        return { ok: false, error: `You can save up to ${MAX_SAVED_CONTACTS} contacts.` };
      }
      const contact: SavedContact = {
        id: makeId('contact'),
        ...clean.value,
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({ ...prev, contacts: [contact, ...prev.contacts] }));
      notify(`${contact.name} saved to contacts`);
      return { ok: true, contact };
    },
    [notify],
  );

  const updateContact = useCallback(
    (contactId: string, input: ContactInput): { ok: boolean; contact?: SavedContact; error?: string } => {
      if (activeProfileRef.current.role === 'dependent') {
        return { ok: false, error: 'Saved contacts belong to the owner wallet.' };
      }
      const existing = dataRef.current.contacts.find((c) => c.id === contactId);
      if (!existing) return { ok: false, error: 'That contact no longer exists.' };
      const clean = sanitizeContactInput(input);
      if ('error' in clean) return { ok: false, error: clean.error };
      const updated: SavedContact = {
        id: existing.id,
        ...clean.value,
        createdAt: existing.createdAt,
      };
      setData((prev) => ({
        ...prev,
        contacts: prev.contacts.map((c) => (c.id === contactId ? updated : c)),
      }));
      notify(`${updated.name} updated`);
      return { ok: true, contact: updated };
    },
    [notify],
  );

  const removeContact = useCallback(
    (contactId: string) => {
      if (activeProfileRef.current.role === 'dependent') return;
      const existing = dataRef.current.contacts.find((c) => c.id === contactId);
      if (!existing) return;
      setData((prev) => ({ ...prev, contacts: prev.contacts.filter((c) => c.id !== contactId) }));
      notify(`${existing.name} removed from contacts`);
    },
    [notify],
  );

  const setSticker = useCallback(
    (sticker: string) => {
      if (!isValidSticker(sticker)) return;
      setData((prev) => ({ ...prev, sticker }));
      notify('Sticker updated');
    },
    [notify],
  );

  const openReceipt = useCallback((tx: WalletTransaction) => setActiveReceipt(tx), []);
  const closeReceipt = useCallback(() => setActiveReceipt(null), []);

  const spendWithKey = useCallback(
    async (
      keyId: string,
      amountUsd: number,
      payee: string,
      memo?: string,
      corridor?: CorridorTransfer,
      payout?: PayoutSnapshot,
    ): Promise<SpendResult> => {
      const current = dataRef.current;
      const cleanCorridor = sanitizeCorridor(corridor);
      const cleanPayout = sanitizePayout(payout);
      const active = activeProfileRef.current;
      if (active.role === 'dependent' && active.keyId !== keyId) {
        return { ok: false, error: 'This allowance wallet can only spend from its own key.' };
      }
      const key = current.keys.find((k) => k.id === keyId);
      if (!key) return { ok: false, error: 'That spending key no longer exists.' };
      const cents = round2(amountUsd);
      const cleanPayee = payee.trim().slice(0, 120);
      const cleanMemo = memo?.trim().slice(0, 160) || undefined;
      if (!Number.isFinite(cents) || cents <= 0) {
        return { ok: false, error: 'Enter an amount greater than $0.00.' };
      }
      if (!cleanPayee) return { ok: false, error: 'Add a payee before testing.' };

      setBusyKeyId(keyId);
      const startedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const type = key.kind === 'allowance' ? ('allowance_spend' as const) : ('agent_spend' as const);
      const title = `${key.label} → ${cleanPayee}`;

      try {
        // Policy state is server-side: sync the owner snapshot, then send intent only.
        await syncPolicySession({
          walletId: current.address,
          ownerName: current.ownerName,
          balanceUsd: current.balanceUsd,
          rules: current.rules,
          keys: current.keys,
        });
        const res = await fetch('/api/fiber/pay', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            amountUsd: cents,
            payee: cleanPayee,
            memo: cleanMemo,
            keyId,
          }),
        });

        let json: PayApiResponse | { error?: string };
        try {
          json = (await res.json()) as PayApiResponse | { error?: string };
        } catch {
          json = { error: 'Unexpected response from the payment service.' };
        }

        const nowIso = new Date().toISOString();

        if ('status' in json && json.status === 'refused') {
          const refusalReason = json.reason || 'Blocked by Kivo Policy Layer.';
          const tx: WalletTransaction = {
            id: makeId('tx'),
            status: 'refused',
            type,
            title,
            memo: cleanMemo,
            amountUsd: -cents,
            routingFeeUsd: 0,
            latencyMs: Math.max(
              0,
              Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - startedAt),
            ),
            timestamp: nowIso,
            refusalReason,
            keyId,
            mode: fiberModeRef.current,
          };
          setData((prev) => ({ ...prev, txs: [tx, ...prev.txs] }));
          return {
            ok: false,
            refused: true,
            reason: refusalReason,
            ruleTriggered: json.ruleTriggered,
            transaction: tx,
          };
        }

        if (res.ok && 'status' in json && json.status === 'settled') {
          const tx: WalletTransaction = {
            id: makeId('tx'),
            status: 'settled',
            type,
            title,
            memo: cleanMemo,
            amountUsd: -cents,
            routingFeeUsd: json.routingFeeUsd ?? 0,
            latencyMs: json.latencyMs,
            timestamp: nowIso,
            paymentHash: json.paymentHash,
            keyId,
            ...(cleanCorridor ? { corridor: cleanCorridor } : {}),
            ...(cleanPayout ? { payout: cleanPayout } : {}),
            mode: json.mode,
          };
          setData((prev) => ({
            ...prev,
            balanceUsd: round2(prev.balanceUsd - cents),
            keys: prev.keys.map((k) =>
              k.id === keyId ? { ...k, spentInPeriodUsd: round2(k.spentInPeriodUsd + cents) } : k,
            ),
            txs: [tx, ...prev.txs],
          }));
          setActiveReceipt(tx);
          return { ok: true, transaction: tx };
        }

        const errorMessage =
          ('error' in json && typeof json.error === 'string' && json.error) ||
          'Payment could not be completed. No funds were moved.';
        return { ok: false, error: errorMessage };
      } catch {
        return {
          ok: false,
          error: 'Could not reach the payment service. Check your connection and try again.',
        };
      } finally {
        setBusyKeyId(null);
      }
    },
    [],
  );

  const ownerSend = useCallback(
    async (
      amountUsd: number,
      payee: string,
      memo?: string,
      corridor?: CorridorTransfer,
      payout?: PayoutSnapshot,
    ): Promise<SpendResult> => {
      if (activeProfileRef.current.role === 'dependent') {
        return { ok: false, error: 'Allowance wallets can only pay with their allowance key.' };
      }
      const current = dataRef.current;
      const cents = round2(amountUsd);
      const cleanPayee = payee.trim().slice(0, 120);
      const cleanMemo = memo?.trim().slice(0, 160) || undefined;
      const cleanCorridor = sanitizeCorridor(corridor);
      const cleanPayout = sanitizePayout(payout);
      if (!Number.isFinite(cents) || cents <= 0) {
        return { ok: false, error: 'Enter an amount greater than $0.00.' };
      }
      if (!cleanPayee) return { ok: false, error: 'Add a payee before sending.' };

      setOwnerBusy(true);
      const startedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const title = `You → ${cleanPayee}`;

      try {
        // Policy state is server-side: sync the owner snapshot, then send intent only.
        await syncPolicySession({
          walletId: current.address,
          ownerName: current.ownerName,
          balanceUsd: current.balanceUsd,
          rules: current.rules,
          keys: current.keys,
        });
        const res = await fetch('/api/fiber/pay', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            amountUsd: cents,
            payee: cleanPayee,
            memo: cleanMemo,
          }),
        });

        let json: PayApiResponse | { error?: string };
        try {
          json = (await res.json()) as PayApiResponse | { error?: string };
        } catch {
          json = { error: 'Unexpected response from the payment service.' };
        }

        const nowIso = new Date().toISOString();

        if ('status' in json && json.status === 'refused') {
          const refusalReason = json.reason || 'Blocked by Kivo Policy Layer.';
          const tx: WalletTransaction = {
            id: makeId('tx'),
            status: 'refused',
            type: 'send',
            title,
            memo: cleanMemo,
            amountUsd: -cents,
            routingFeeUsd: 0,
            latencyMs: Math.max(
              0,
              Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - startedAt),
            ),
            timestamp: nowIso,
            refusalReason,
            mode: fiberModeRef.current,
          };
          setData((prev) => ({ ...prev, txs: [tx, ...prev.txs] }));
          return { ok: false, refused: true, reason: refusalReason, transaction: tx };
        }

        if (res.ok && 'status' in json && json.status === 'settled') {
          const tx: WalletTransaction = {
            id: makeId('tx'),
            status: 'settled',
            type: 'send',
            title,
            memo: cleanMemo,
            amountUsd: -cents,
            routingFeeUsd: json.routingFeeUsd ?? 0,
            latencyMs: json.latencyMs,
            timestamp: nowIso,
            paymentHash: json.paymentHash,
            ...(cleanCorridor ? { corridor: cleanCorridor } : {}),
            ...(cleanPayout ? { payout: cleanPayout } : {}),
            mode: json.mode,
          };
          setData((prev) => ({
            ...prev,
            balanceUsd: round2(prev.balanceUsd - cents),
            txs: [tx, ...prev.txs],
          }));
          setActiveReceipt(tx);
          return { ok: true, transaction: tx };
        }

        const errorMessage =
          ('error' in json && typeof json.error === 'string' && json.error) ||
          'Payment could not be completed. No funds were moved.';
        return { ok: false, error: errorMessage };
      } catch {
        return {
          ok: false,
          error: 'Could not reach the payment service. Check your connection and try again.',
        };
      } finally {
        setOwnerBusy(false);
      }
    },
    [],
  );

  const addTestDollars = useCallback(
    (amountUsd: number): WalletTransaction | null => {
      if (activeProfileRef.current.role === 'dependent') {
        notify('Allowance wallets can’t add Test Dollars, switch to the owner wallet.');
        return null;
      }
      const cents = round2(Math.max(0.01, amountUsd));
      const tx: WalletTransaction = {
        id: makeId('tx'),
        status: 'settled',
        type: 'faucet',
        title: 'Test Dollars faucet',
        memo: 'Demo USD units',
        amountUsd: cents,
        routingFeeUsd: 0,
        latencyMs: 0,
        timestamp: new Date().toISOString(),
        mode: fiberModeRef.current,
      };
      setData((prev) => ({
        ...prev,
        balanceUsd: round2(prev.balanceUsd + cents),
        txs: [tx, ...prev.txs],
      }));
      setActiveReceipt(tx);
      notify(`Added $${cents.toFixed(2)} Test Dollars`);
      return tx;
    },
    [notify],
  );

  const creditFiberReceive = useCallback(
    (input: {
      amountUsd: number;
      paymentHash: string;
      description?: string;
    }): { ok: boolean; tx?: WalletTransaction; error?: string } => {
      if (activeProfileRef.current.role === 'dependent') {
        return { ok: false, error: 'Only the owner wallet can receive a Fiber payment.' };
      }
      const cents = round2(Number(input.amountUsd));
      if (!Number.isFinite(cents) || cents <= 0) {
        return { ok: false, error: 'Invalid receive amount.' };
      }
      if (!/^0x[0-9a-f]{64}$/i.test(input.paymentHash)) {
        return { ok: false, error: 'Invalid Fiber payment hash.' };
      }
      // One Fiber invoice (payment hash) can only ever be credited once.
      const existing = dataRef.current.txs.find(
        (t) => t.status === 'settled' && t.paymentHash === input.paymentHash,
      );
      if (existing) return { ok: true, tx: existing };
      const tx: WalletTransaction = {
        id: makeId('tx'),
        status: 'settled',
        type: 'receive',
        title: 'Received on Fiber',
        memo: input.description?.trim().slice(0, 120) || 'Fiber Testnet payment',
        amountUsd: cents,
        routingFeeUsd: 0,
        latencyMs: 0,
        timestamp: new Date().toISOString(),
        paymentHash: input.paymentHash,
        mode: 'live',
      };
      setData((prev) => ({
        ...prev,
        balanceUsd: round2(prev.balanceUsd + cents),
        txs: [tx, ...prev.txs],
      }));
      notify(`Received $${cents.toFixed(2)} on Fiber`);
      return { ok: true, tx };
    },
    [notify],
  );

  /* ---------- Kivo Dollar Card (test) + subscriptions ---------- */

  const issueCard = useCallback(
    async (input?: { holderName?: string }): Promise<{ ok: boolean; error?: string }> => {
      if (activeProfileRef.current.role === 'dependent') {
        return { ok: false, error: 'Kivo Dollar Card is managed by the owner wallet.' };
      }
      if (dataRef.current.card) {
        return { ok: false, error: 'You already have a Kivo Dollar Card.' };
      }
      // Simulated "One ID check" step, no real KYC or issuer is involved.
      await new Promise((resolve) => window.setTimeout(resolve, 700));
      if (dataRef.current.card) {
        return { ok: false, error: 'You already have a Kivo Dollar Card.' };
      }
      const now = new Date();
      const last4 = String(Math.floor(1000 + Math.random() * 9000));
      const expiry = `${String(now.getMonth() + 1).padStart(2, '0')}/${String(
        (now.getFullYear() + 3) % 100,
      ).padStart(2, '0')}`;
      const holder =
        (input?.holderName ?? dataRef.current.ownerName).trim().slice(0, 40) ||
        dataRef.current.ownerName;
      const card: DollarCard = {
        id: makeId('card'),
        last4,
        expiry,
        cvv: '123',
        holderName: holder,
        balanceUsd: 0,
        dailyLimitUsd: CARD_DAILY_LIMIT_USD,
        frozen: false,
        idVerified: true,
        createdAt: now.toISOString(),
      };
      setData((prev) => ({ ...prev, card }));
      notify('Test Dollar Card issued');
      return { ok: true };
    },
    [notify],
  );

  const topUpCard = useCallback(
    (amountUsd: number): CardPayResult => {
      if (activeProfileRef.current.role === 'dependent') {
        return { ok: false, error: 'Kivo Dollar Card is managed by the owner wallet.' };
      }
      const current = dataRef.current;
      if (!current.card) {
        return { ok: false, error: 'Get your Kivo Dollar Card first.' };
      }
      const cents = round2(amountUsd);
      if (!Number.isFinite(cents) || cents <= 0) {
        return { ok: false, error: 'Enter an amount greater than $0.00.' };
      }
      if (cents > current.balanceUsd) {
        return {
          ok: false,
          error: `Not enough Kivo balance (${formatUsd(current.balanceUsd)} available). Add Test Dollars from the faucet first.`,
        };
      }
      const nowIso = new Date().toISOString();
      const tx: WalletTransaction = {
        id: makeId('tx'),
        status: 'settled',
        type: 'card_topup',
        title: 'Kivo balance → Dollar Card',
        memo: 'Top up · test card',
        amountUsd: -cents,
        routingFeeUsd: 0,
        latencyMs: 0,
        timestamp: nowIso,
        mode: 'test',
      };
      setData((prev) =>
        prev.card
          ? {
              ...prev,
              balanceUsd: round2(prev.balanceUsd - cents),
              card: { ...prev.card, balanceUsd: round2(prev.card.balanceUsd + cents) },
              txs: [tx, ...prev.txs],
            }
          : prev,
      );
      setActiveReceipt(tx);
      notify(`Card topped up · ${formatUsd(cents)}`);
      return { ok: true, transaction: tx };
    },
    [notify],
  );

  const setCardFrozen = useCallback(
    (frozen: boolean) => {
      if (activeProfileRef.current.role === 'dependent') return;
      if (!dataRef.current.card) return;
      setData((prev) => (prev.card ? { ...prev, card: { ...prev.card, frozen } } : prev));
      notify(frozen ? 'Card frozen, payments blocked' : 'Card unfrozen, payments restored');
    },
    [notify],
  );

  const paySubscription = useCallback(
    async (plan: SubscriptionPayInput): Promise<CardPayResult> => {
      if (activeProfileRef.current.role === 'dependent') {
        return { ok: false, error: 'Kivo Dollar Card is managed by the owner wallet.' };
      }
      const initial = dataRef.current;
      if (!initial.card) {
        return { ok: false, error: 'Get your Kivo Dollar Card first.' };
      }
      if (!initial.card.idVerified) {
        return { ok: false, error: 'Complete the one-time test ID check first.' };
      }
      const amount = round2(plan.amountUsd);
      if (!Number.isFinite(amount) || amount <= 0) {
        return { ok: false, error: 'Invalid subscription amount.' };
      }
      // Small UX pause for the simulated card check (no network call is made).
      await new Promise((resolve) => window.setTimeout(resolve, 420));

      const current = dataRef.current;
      const card = current.card;
      if (!card) {
        return { ok: false, error: 'Get your Kivo Dollar Card first.' };
      }
      const now = new Date();
      const nowIso = now.toISOString();
      const spentToday = spentOnCardToday(current.txs, now);
      const title = `${plan.name} · Dollar Card`;
      const memo = `Subscription · ${plan.provider} · monthly · test card`;

      let refusalReason: string | null = null;
      if (card.frozen) {
        refusalReason = 'Blocked: Kivo Dollar Card is frozen, unfreeze it in one tap.';
      } else if (round2(spentToday + amount) > card.dailyLimitUsd) {
        const left = Math.max(0, round2(card.dailyLimitUsd - spentToday));
        refusalReason = `Blocked: Exceeds your ${formatUsd(card.dailyLimitUsd)} daily card limit (${formatUsd(left)} left today).`;
      } else if (card.balanceUsd < amount) {
        refusalReason = `Blocked: Card balance is too low (${formatUsd(card.balanceUsd)} available), top up from Kivo balance.`;
      }

      if (refusalReason) {
        const tx: WalletTransaction = {
          id: makeId('tx'),
          status: 'refused',
          type: 'card_spend',
          title,
          memo,
          amountUsd: -amount,
          routingFeeUsd: 0,
          latencyMs: 0,
          timestamp: nowIso,
          refusalReason,
          mode: 'test',
        };
        setData((prev) => ({ ...prev, txs: [tx, ...prev.txs] }));
        return { ok: false, refused: true, reason: refusalReason, transaction: tx };
      }

      const nextDueAt = addOneMonth(now).toISOString();
      const tx: WalletTransaction = {
        id: makeId('tx'),
        status: 'settled',
        type: 'card_spend',
        title,
        memo,
        amountUsd: -amount,
        routingFeeUsd: 0,
        latencyMs: 0,
        timestamp: nowIso,
        mode: 'test',
      };
      setData((prev) => {
        if (!prev.card) return prev;
        const existing = prev.subscriptions.find((s) => s.serviceId === plan.serviceId);
        const updated: CardSubscription = existing
          ? {
              ...existing,
              provider: plan.provider,
              name: plan.name,
              amountUsd: amount,
              cadence: 'monthly',
              nextDueAt,
              lastPaidAt: nowIso,
            }
          : {
              id: makeId('sub'),
              serviceId: plan.serviceId,
              provider: plan.provider,
              name: plan.name,
              amountUsd: amount,
              cadence: 'monthly',
              nextDueAt,
              lastPaidAt: nowIso,
              createdAt: nowIso,
            };
        const subscriptions = existing
          ? prev.subscriptions.map((s) => (s.id === existing.id ? updated : s))
          : [updated, ...prev.subscriptions];
        return {
          ...prev,
          card: { ...prev.card, balanceUsd: round2(prev.card.balanceUsd - amount) },
          subscriptions,
          txs: [tx, ...prev.txs],
        };
      });
      setActiveReceipt(tx);
      notify(`${plan.name} paid with test card`);
      return { ok: true, transaction: tx };
    },
    [notify],
  );

  const removeSubscription = useCallback(
    (subscriptionId: string) => {
      if (activeProfileRef.current.role === 'dependent') return;
      setData((prev) => ({
        ...prev,
        subscriptions: prev.subscriptions.filter((s) => s.id !== subscriptionId),
      }));
      notify('Subscription removed');
    },
    [notify],
  );

  /* ---------- Savings (personal + family, simulated test yield) ---------- */

  const accrueSavingsData = useCallback((current: WalletData, now: Date): WalletData => {
    const next = accrueSavings(current.savings, now);
    return next === current.savings ? current : { ...current, savings: next };
  }, []);

  /** Accrue test yield and auto-release a due Family payout while Kivo is open. */
  const tickSavings = useCallback(() => {
    const current = dataRef.current;
    const now = new Date();
    const nowIso = now.toISOString();
    let next = accrueSavingsData(current, now);
    let payoutTx: WalletTransaction | null = null;

    const plan = next.savings.familyPlan;
    if (plan && now.getTime() >= new Date(plan.nextRunAt).getTime()) {
      const available = round2(next.savings.family.balanceUsd);
      if (available > 0) {
        const release = Math.min(round2(plan.amountUsd), available);
        if (release > 0) {
          const remainingRaw = next.savings.family.balanceUsd - release;
          const newFamilyBalance = remainingRaw < 0.01 ? 0 : remainingRaw;
          payoutTx = {
            id: makeId('tx'),
            status: 'settled',
            type: 'savings_payout',
            title: 'Family savings → Kivo wallet',
            memo: `Scheduled payout · ${formatPayoutTime(plan.time)} · test`,
            amountUsd: release,
            routingFeeUsd: 0,
            latencyMs: 0,
            timestamp: nowIso,
            mode: 'test',
          };
          next = {
            ...next,
            balanceUsd: round2(next.balanceUsd + release),
            savings: {
              ...next.savings,
              family: { ...next.savings.family, balanceUsd: newFamilyBalance },
              familyPlan: {
                ...plan,
                lastRunAt: nowIso,
                nextRunAt: nextPayoutAt(plan.dayOfMonth, plan.time, now),
              },
            },
            txs: [payoutTx, ...next.txs],
          };
        }
      }
    }

    if (next !== current) {
      setData(next);
      if (payoutTx) {
        notify(`Family payout released · ${formatUsd(payoutTx.amountUsd)} to Kivo wallet`);
      }
    }
  }, [accrueSavingsData, notify]);

  useEffect(() => {
    if (!hydrated || !unlocked) return;
    tickSavings();
    const id = window.setInterval(() => tickSavings(), 30000);
    return () => window.clearInterval(id);
  }, [hydrated, unlocked, tickSavings]);

  const saveToSavings = useCallback(
    (scope: SavingsScope, amountUsd: number): CardPayResult => {
      if (activeProfileRef.current.role === 'dependent') {
        return { ok: false, error: 'Savings is managed by the owner wallet.' };
      }
      const now = new Date();
      const current = accrueSavingsData(dataRef.current, now);
      const cents = round2(amountUsd);
      if (!Number.isFinite(cents) || cents <= 0) {
        return { ok: false, error: 'Enter an amount greater than $0.00.' };
      }
      if (cents > round2(current.balanceUsd)) {
        return {
          ok: false,
          error: `Not enough Kivo balance (${formatUsd(current.balanceUsd)} available).`,
        };
      }
      const bucket = current.savings[scope];
      const tx: WalletTransaction = {
        id: makeId('tx'),
        status: 'settled',
        type: 'savings_deposit',
        title:
          scope === 'personal'
            ? 'Kivo balance → Personal savings'
            : 'Kivo balance → Family savings',
        memo: 'Savings · test yield',
        amountUsd: -cents,
        routingFeeUsd: 0,
        latencyMs: 0,
        timestamp: now.toISOString(),
        mode: 'test',
      };
      setData({
        ...current,
        balanceUsd: round2(current.balanceUsd - cents),
        savings: {
          ...current.savings,
          [scope]: { ...bucket, balanceUsd: bucket.balanceUsd + cents },
        },
        txs: [tx, ...current.txs],
      });
      setActiveReceipt(tx);
      notify(`Saved ${formatUsd(cents)} to ${scope} savings`);
      return { ok: true, transaction: tx };
    },
    [accrueSavingsData, notify],
  );

  const withdrawFromSavings = useCallback(
    (scope: SavingsScope, amountUsd: number): CardPayResult => {
      if (activeProfileRef.current.role === 'dependent') {
        return { ok: false, error: 'Savings is managed by the owner wallet.' };
      }
      if (scope !== 'personal') {
        return {
          ok: false,
          error: 'Family savings pays out through the monthly family payout plan.',
        };
      }
      const now = new Date();
      const current = accrueSavingsData(dataRef.current, now);
      const bucket = current.savings.personal;
      const available = round2(bucket.balanceUsd);
      const cents = round2(amountUsd);
      if (!Number.isFinite(cents) || cents <= 0) {
        return { ok: false, error: 'Enter an amount greater than $0.00.' };
      }
      if (cents > available) {
        return { ok: false, error: `You only have ${formatUsd(available)} in personal savings.` };
      }
      const takeAll = cents >= available - 0.0001;
      const newBalance = takeAll ? 0 : Math.max(0, bucket.balanceUsd - cents);
      const tx: WalletTransaction = {
        id: makeId('tx'),
        status: 'settled',
        type: 'savings_withdraw',
        title: 'Personal savings → Kivo wallet',
        memo: 'Withdrawal · test savings',
        amountUsd: cents,
        routingFeeUsd: 0,
        latencyMs: 0,
        timestamp: now.toISOString(),
        mode: 'test',
      };
      setData({
        ...current,
        balanceUsd: round2(current.balanceUsd + cents),
        savings: {
          ...current.savings,
          personal: { ...bucket, balanceUsd: newBalance },
        },
        txs: [tx, ...current.txs],
      });
      setActiveReceipt(tx);
      notify(`Withdrew ${formatUsd(cents)} to Kivo wallet`);
      return { ok: true, transaction: tx };
    },
    [accrueSavingsData, notify],
  );

  const setFamilyPayoutPlan = useCallback(
    (input: {
      amountUsd: number;
      dayOfMonth: number;
      time: string;
    }): { ok: boolean; error?: string } => {
      if (activeProfileRef.current.role === 'dependent') {
        return { ok: false, error: 'Savings is managed by the owner wallet.' };
      }
      const cents = round2(input.amountUsd);
      if (!Number.isFinite(cents) || cents <= 0) {
        return { ok: false, error: 'Enter a payout amount greater than $0.00.' };
      }
      const day = Math.round(Number(input.dayOfMonth));
      if (!Number.isInteger(day) || day < 1 || day > 28) {
        return { ok: false, error: 'Pick a payout day between the 1st and 28th.' };
      }
      const time = input.time;
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
        return { ok: false, error: 'Pick a valid payout time.' };
      }
      const now = new Date();
      const current = accrueSavingsData(dataRef.current, now);
      const existing = current.savings.familyPlan;
      const plan: FamilyPayoutPlan = {
        amountUsd: cents,
        dayOfMonth: day,
        time,
        nextRunAt: nextPayoutAt(day, time, now),
        lastRunAt: existing?.lastRunAt,
        createdAt: existing?.createdAt ?? now.toISOString(),
      };
      setData({
        ...current,
        savings: { ...current.savings, familyPlan: plan },
      });
      notify('Family payout plan saved');
      return { ok: true };
    },
    [accrueSavingsData, notify],
  );

  const clearFamilyPayoutPlan = useCallback(() => {
    if (activeProfileRef.current.role === 'dependent') return;
    setData((prev) => {
      if (!prev.savings.familyPlan) return prev;
      return { ...prev, savings: { ...prev.savings, familyPlan: null } };
    });
    notify('Family payout plan removed');
  }, [notify]);

  /** Test affordance: release the scheduled Family payout immediately. */
  const releaseFamilyPayoutNow = useCallback((): CardPayResult => {
    if (activeProfileRef.current.role === 'dependent') {
      return { ok: false, error: 'Savings is managed by the owner wallet.' };
    }
    const now = new Date();
    const nowIso = now.toISOString();
    const current = accrueSavingsData(dataRef.current, now);
    const plan = current.savings.familyPlan;
    if (!plan) {
      return { ok: false, error: 'Set a family payout plan first.' };
    }
    const available = round2(current.savings.family.balanceUsd);
    if (available <= 0) {
      return { ok: false, error: 'Family savings is empty, save something first.' };
    }
    const release = Math.min(round2(plan.amountUsd), available);
    if (release <= 0) {
      return { ok: false, error: 'Nothing to release yet.' };
    }
    const remainingRaw = current.savings.family.balanceUsd - release;
    const newFamilyBalance = remainingRaw < 0.01 ? 0 : remainingRaw;
    const tx: WalletTransaction = {
      id: makeId('tx'),
      status: 'settled',
      type: 'savings_payout',
      title: 'Family savings → Kivo wallet',
      memo: `Payout · ${formatPayoutTime(plan.time)} · test`,
      amountUsd: release,
      routingFeeUsd: 0,
      latencyMs: 0,
      timestamp: nowIso,
      mode: 'test',
    };
    setData({
      ...current,
      balanceUsd: round2(current.balanceUsd + release),
      savings: {
        ...current.savings,
        family: { ...current.savings.family, balanceUsd: newFamilyBalance },
        familyPlan: {
          ...plan,
          lastRunAt: nowIso,
          nextRunAt: nextPayoutAt(plan.dayOfMonth, plan.time, now),
        },
      },
      txs: [tx, ...current.txs],
    });
    setActiveReceipt(tx);
    notify(`Family payout released · ${formatUsd(release)}`);
    return { ok: true, transaction: tx };
  }, [accrueSavingsData, notify]);

  /** Test-only fast-forward of simulated yield (default 30 days) at today's indicative rate. */
  const simulateSavingsYield = useCallback(
    (scope: SavingsScope, days: number = 30): { ok: boolean; error?: string; earned?: number } => {
      if (activeProfileRef.current.role === 'dependent') {
        return { ok: false, error: 'Savings is managed by the owner wallet.' };
      }
      const safeDays = Math.min(365, Math.max(1, Math.round(days)));
      const now = new Date();
      const current = accrueSavingsData(dataRef.current, now);
      const bucket = current.savings[scope];
      if (bucket.balanceUsd <= 0) {
        return { ok: false, error: 'Save some Test Dollars first, yield is earned on your savings balance.' };
      }
      const earn =
        bucket.balanceUsd * (SAVINGS_TEST_APY_PCT / 100) * ((safeDays * SAVINGS_DAY_MS) / SAVINGS_YEAR_MS);
      if (!(earn > 0)) {
        return { ok: false, error: 'Nothing to add yet.' };
      }
      const nextBucket: SavingsBucket = {
        ...bucket,
        balanceUsd: bucket.balanceUsd + earn,
        earnedUsd: bucket.earnedUsd + earn,
      };
      setData({
        ...current,
        savings: { ...current.savings, [scope]: nextBucket },
      });
      notify(`Test yield +${formatUsd(earn)} · ${safeDays} days simulated`);
      return { ok: true, earned: earn };
    },
    [accrueSavingsData, notify],
  );

  /* ---------- Kivo Shop (test shop with limits + helper key) ---------- */

  const openShop = useCallback(
    (input: {
      name: string;
      tagline?: string;
      perSaleLimitUsd?: number;
      dailyLimitUsd?: number;
    }): { ok: boolean; error?: string } => {
      if (activeProfileRef.current.role !== 'owner') {
        return { ok: false, error: 'Only the owner wallet can open a shop.' };
      }
      const current = dataRef.current;
      if (current.shop) return { ok: false, error: 'Your shop is already open.' };
      const name = input.name.trim().slice(0, 40);
      if (name.length < 2) {
        return { ok: false, error: 'Give your shop a name (at least 2 characters).' };
      }
      const tagline = (input.tagline ?? '').trim().slice(0, 80);
      const perSale = round2(input.perSaleLimitUsd ?? SHOP_DEFAULT_PER_SALE_USD);
      const daily = round2(input.dailyLimitUsd ?? SHOP_DEFAULT_DAILY_USD);
      if (!Number.isFinite(perSale) || perSale <= 0) {
        return { ok: false, error: 'Enter a per-sale limit greater than $0.00.' };
      }
      if (!Number.isFinite(daily) || daily <= 0) {
        return { ok: false, error: 'Enter a daily sales limit greater than $0.00.' };
      }
      if (daily < perSale) {
        return { ok: false, error: 'Daily sales limit must be at least the per-sale limit.' };
      }
      const shop: ShopState = {
        id: makeId('shop'),
        name,
        tagline,
        openedAt: new Date().toISOString(),
        paused: false,
        perSaleLimitUsd: Math.min(10000, perSale),
        dailyLimitUsd: Math.min(100000, daily),
        products: [],
        terminals: [],
        pendingPairing: null,
        stallOpen: false,
        balanceUsd: 0,
        address: generateFiberAddress(),
      };
      setData({ ...current, shop });
      notify(`${name} is open`);
      return { ok: true };
    },
    [notify],
  );

  const updateShopSettings = useCallback(
    (patch: {
      name?: string;
      tagline?: string;
      perSaleLimitUsd?: number;
      dailyLimitUsd?: number;
    }): { ok: boolean; error?: string } => {
      if (activeProfileRef.current.role !== 'owner') {
        return { ok: false, error: 'Only the shop owner can change shop settings.' };
      }
      const current = dataRef.current;
      if (!current.shop) return { ok: false, error: 'Open a shop first.' };
      const existing = current.shop;
      const name = patch.name !== undefined ? patch.name.trim().slice(0, 40) : existing.name;
      if (name.length < 2) {
        return { ok: false, error: 'Give your shop a name (at least 2 characters).' };
      }
      const tagline =
        patch.tagline !== undefined ? patch.tagline.trim().slice(0, 80) : existing.tagline;
      const perSale =
        patch.perSaleLimitUsd !== undefined
          ? round2(patch.perSaleLimitUsd)
          : existing.perSaleLimitUsd;
      const daily =
        patch.dailyLimitUsd !== undefined ? round2(patch.dailyLimitUsd) : existing.dailyLimitUsd;
      if (!Number.isFinite(perSale) || perSale <= 0) {
        return { ok: false, error: 'Enter a per-sale limit greater than $0.00.' };
      }
      if (!Number.isFinite(daily) || daily <= 0) {
        return { ok: false, error: 'Enter a daily sales limit greater than $0.00.' };
      }
      if (daily < perSale) {
        return { ok: false, error: 'Daily sales limit must be at least the per-sale limit.' };
      }
      setData({
        ...current,
        shop: {
          ...existing,
          name,
          tagline,
          perSaleLimitUsd: Math.min(10000, perSale),
          dailyLimitUsd: Math.min(100000, daily),
        },
      });
      notify('Shop settings saved');
      return { ok: true };
    },
    [notify],
  );

  const setShopPaused = useCallback(
    (paused: boolean) => {
      if (activeProfileRef.current.role !== 'owner') return;
      const current = dataRef.current;
      if (!current.shop) return;
      setData({ ...current, shop: { ...current.shop, paused } });
      notify(paused ? 'Shop paused, charging blocked' : 'Shop reopened, charging restored');
    },
    [notify],
  );

  const addShopProduct = useCallback(
    (input: { name: string; priceUsd: number }): { ok: boolean; error?: string } => {
      if (activeProfileRef.current.role !== 'owner') {
        return { ok: false, error: 'Only the shop owner can edit the menu.' };
      }
      const current = dataRef.current;
      if (!current.shop) return { ok: false, error: 'Open a shop first.' };
      const name = input.name.trim().slice(0, 40);
      if (name.length < 2) {
        return { ok: false, error: 'Give the item a name (at least 2 characters).' };
      }
      const price = round2(input.priceUsd);
      if (!Number.isFinite(price) || price <= 0) {
        return { ok: false, error: 'Enter a price greater than $0.00.' };
      }
      if (price > 10000) {
        return { ok: false, error: 'Keep the price at $10,000.00 or less.' };
      }
      if (current.shop.products.length >= SHOP_MAX_PRODUCTS) {
        return { ok: false, error: `Your menu is full (${SHOP_MAX_PRODUCTS} items max).` };
      }
      const product: ShopProduct = { id: makeId('item'), name, priceUsd: price };
      setData({
        ...current,
        shop: { ...current.shop, products: [...current.shop.products, product] },
      });
      notify('Product added to the stall');
      return { ok: true };
    },
    [notify],
  );

  const removeShopProduct = useCallback(
    (productId: string) => {
      if (activeProfileRef.current.role !== 'owner') return;
      const current = dataRef.current;
      if (!current.shop) return;
      setData({
        ...current,
        shop: {
          ...current.shop,
          products: current.shop.products.filter((p) => p.id !== productId),
        },
      });
      notify('Product removed');
    },
    [notify],
  );

  const openShopStall = useCallback(
    (input: { name?: string; tagline?: string }): { ok: boolean; error?: string } => {
      if (activeProfileRef.current.role !== 'owner') {
        return { ok: false, error: 'Only the shop owner can open the stall.' };
      }
      const current = dataRef.current;
      if (!current.shop) return { ok: false, error: 'Open a shop first.' };
      const existing = current.shop;
      const name =
        input.name !== undefined ? input.name.trim().slice(0, 40) : existing.name;
      if (name.length < 2) {
        return { ok: false, error: 'Give your stall a name (at least 2 characters).' };
      }
      const tagline =
        input.tagline !== undefined ? input.tagline.trim().slice(0, 80) : existing.tagline;
      setData({
        ...current,
        shop: { ...existing, name, tagline, stallOpen: true },
      });
      notify(`${name} stall is open`);
      return { ok: true };
    },
    [notify],
  );

  const createShopPairing = useCallback(
    (input: {
      keyId: string;
      name: string;
      perSaleLimitUsd: number;
      dailyLimitUsd: number;
    }): { ok: boolean; code?: string; expiresAt?: string; error?: string } => {
      if (activeProfileRef.current.role !== 'owner') {
        return { ok: false, error: 'Only the shop owner can pair a phone.' };
      }
      const current = dataRef.current;
      const shop = current.shop;
      if (!shop) return { ok: false, error: 'Open a shop first.' };
      const key = current.keys.find((k) => k.id === input.keyId && k.kind === 'allowance');
      if (!key) {
        return { ok: false, error: 'Pick a Family Allowance key for this phone.' };
      }
      if (shop.terminals.some((t) => t.keyId === key.id)) {
        return { ok: false, error: 'That phone/profile is already paired as a terminal.' };
      }
      if (shop.terminals.length >= SHOP_MAX_TERMINALS) {
        return { ok: false, error: `You can pair up to ${SHOP_MAX_TERMINALS} terminals.` };
      }
      const name = input.name.trim().slice(0, 40) || `${shortName(key.label)}’s phone`;
      if (name.length < 2) {
        return { ok: false, error: 'Give this phone a name (at least 2 characters).' };
      }
      const perSale = round2(input.perSaleLimitUsd);
      const daily = round2(input.dailyLimitUsd);
      if (!Number.isFinite(perSale) || perSale <= 0) {
        return { ok: false, error: 'Enter a per-sale limit greater than $0.00.' };
      }
      if (!Number.isFinite(daily) || daily <= 0) {
        return { ok: false, error: 'Enter a daily limit greater than $0.00.' };
      }
      if (daily < perSale) {
        return { ok: false, error: 'Daily limit must be at least the per-sale limit.' };
      }
      if (perSale > shop.perSaleLimitUsd) {
        return {
          ok: false,
          error: `Per-sale limit can’t exceed the shop limit (${formatUsd(shop.perSaleLimitUsd)}).`,
        };
      }
      if (daily > shop.dailyLimitUsd) {
        return {
          ok: false,
          error: `Daily limit can’t exceed the shop limit (${formatUsd(shop.dailyLimitUsd)}).`,
        };
      }
      const now = new Date();
      const code = generatePairingCode();
      const expiresAt = new Date(now.getTime() + SHOP_PAIRING_TTL_MS).toISOString();
      const pendingPairing: PendingPairing = {
        code,
        keyId: key.id,
        name,
        perSaleLimitUsd: perSale,
        dailyLimitUsd: daily,
        createdAt: now.toISOString(),
        expiresAt,
      };
      setData({
        ...current,
        shop: { ...shop, pendingPairing },
      });
      notify(`Pairing code ready for ${name}`);
      return { ok: true, code, expiresAt };
    },
    [notify],
  );

  const redeemShopPairing = useCallback(
    (rawCode: string): { ok: boolean; error?: string; terminalId?: string } => {
      const active = activeProfileRef.current;
      if (active.role !== 'dependent' || !active.keyId) {
        return {
          ok: false,
          error: 'Switch to the helper’s wallet profile and enter the code there.',
        };
      }
      const current = dataRef.current;
      const shop = current.shop;
      if (!shop) return { ok: false, error: 'No shop has been opened yet.' };
      const pending = shop.pendingPairing;
      const code = rawCode.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
      if (!pending || !code || code !== pending.code) {
        return { ok: false, error: 'That pairing code isn’t valid. Ask the owner for a fresh code.' };
      }
      if (Date.now() > new Date(pending.expiresAt).getTime()) {
        setData({ ...current, shop: { ...shop, pendingPairing: null } });
        return { ok: false, error: 'That code expired, ask the owner for a new code.' };
      }
      if (pending.keyId !== active.keyId) {
        return {
          ok: false,
          error: 'This pairing code is for a different family member’s phone.',
        };
      }
      if (shop.terminals.some((t) => t.keyId === active.keyId)) {
        return { ok: false, error: 'This phone is already paired.' };
      }
      if (shop.terminals.length >= SHOP_MAX_TERMINALS) {
        return { ok: false, error: `You can pair up to ${SHOP_MAX_TERMINALS} terminals.` };
      }
      const terminal: ShopTerminal = {
        id: makeId('term'),
        keyId: pending.keyId,
        name: pending.name,
        perSaleLimitUsd: pending.perSaleLimitUsd,
        dailyLimitUsd: pending.dailyLimitUsd,
        pairedAt: new Date().toISOString(),
      };
      setData({
        ...current,
        shop: {
          ...shop,
          terminals: [...shop.terminals, terminal],
          pendingPairing: null,
        },
      });
      notify(`${pending.name} paired, till ready`);
      return { ok: true, terminalId: terminal.id };
    },
    [notify],
  );

  const removeShopTerminal = useCallback(
    (terminalId: string) => {
      if (activeProfileRef.current.role !== 'owner') return;
      const current = dataRef.current;
      if (!current.shop) return;
      setData({
        ...current,
        shop: {
          ...current.shop,
          terminals: current.shop.terminals.filter((t) => t.id !== terminalId),
        },
      });
      notify('Terminal removed, access revoked instantly');
    },
    [notify],
  );

  const recordShopSale = useCallback(
    (input: { amountUsd: number; note?: string }): CardPayResult => {
      const current = dataRef.current;
      const shop = current.shop;
      if (!shop) return { ok: false, error: 'Open a shop first.' };
      const active = activeProfileRef.current;
      let sellerLabel: string | null = null;
      let terminal: ShopTerminal | null = null;
      if (active.role === 'dependent') {
        terminal = shop.terminals.find((t) => t.keyId === active.keyId) ?? null;
        if (!terminal) {
          return { ok: false, error: 'This profile isn’t a paired shop terminal.' };
        }
        sellerLabel = terminal.name;
      }
      const amount = round2(input.amountUsd);
      if (!Number.isFinite(amount) || amount <= 0) {
        return { ok: false, error: 'Enter an amount greater than $0.00.' };
      }
      const cleanNote = (input.note ?? '').trim().slice(0, 80);
      const now = new Date();
      const nowIso = now.toISOString();
      const title = `${shop.name} · Shop sale`;
      const memoBase = `Till sale${sellerLabel ? ` · by ${sellerLabel}` : ''}${
        cleanNote ? ` · ${cleanNote}` : ''
      }`;
      const spentToday = shopSalesToday(current.txs, now).totalUsd;

      let refusalReason: string | null = null;
      if (shop.paused) {
        refusalReason = `Blocked: ${shop.name} is paused, reopen the shop to take payments.`;
      } else if (amount > shop.perSaleLimitUsd) {
        refusalReason = `Blocked: Exceeds shop’s ${formatUsd(shop.perSaleLimitUsd)} per-sale limit.`;
      } else if (round2(spentToday + amount) > shop.dailyLimitUsd) {
        const left = Math.max(0, round2(shop.dailyLimitUsd - spentToday));
        refusalReason = `Blocked: Exceeds shop’s ${formatUsd(shop.dailyLimitUsd)} daily sales limit (${formatUsd(left)} left today).`;
      } else if (terminal && amount > terminal.perSaleLimitUsd) {
        refusalReason = `Blocked: Exceeds ${terminal.name}’s ${formatUsd(terminal.perSaleLimitUsd)} per-sale limit.`;
      } else if (terminal) {
        const terminalSpent = shopTerminalSalesToday(current.txs, terminal.keyId, now);
        if (round2(terminalSpent + amount) > terminal.dailyLimitUsd) {
          const left = Math.max(0, round2(terminal.dailyLimitUsd - terminalSpent));
          refusalReason = `Blocked: Exceeds ${terminal.name}’s ${formatUsd(terminal.dailyLimitUsd)} daily limit (${formatUsd(left)} left today).`;
        }
      }

      const sellerKeyId = active.role === 'dependent' ? active.keyId : undefined;

      if (refusalReason) {
        const tx: WalletTransaction = {
          id: makeId('tx'),
          status: 'refused',
          type: 'shop_sale',
          title,
          memo: memoBase,
          amountUsd: -amount,
          routingFeeUsd: 0,
          latencyMs: 0,
          timestamp: nowIso,
          refusalReason,
          sellerKeyId,
          mode: 'test',
        };
        setData((prev) => ({ ...prev, txs: [tx, ...prev.txs] }));
        return { ok: false, refused: true, reason: refusalReason, transaction: tx };
      }

      const tx: WalletTransaction = {
        id: makeId('tx'),
        status: 'settled',
        type: 'shop_sale',
        title,
        memo: memoBase,
        amountUsd: amount,
        routingFeeUsd: 0,
        latencyMs: 0,
        timestamp: nowIso,
        sellerKeyId,
        mode: 'test',
      };
      setData((prev) =>
        prev.shop
          ? {
              ...prev,
              shop: { ...prev.shop, balanceUsd: round2(prev.shop.balanceUsd + amount) },
              txs: [tx, ...prev.txs],
            }
          : prev,
      );
      setActiveReceipt(tx);
      notify(`Test sale +${formatUsd(amount)} → ${shop.name} balance`);
      return { ok: true, transaction: tx };
    },
    [notify],
  );

  const withdrawShopBalance = useCallback(
    (amountUsd: number): CardPayResult => {
      if (activeProfileRef.current.role !== 'owner') {
        return { ok: false, error: 'Only the shop owner can withdraw the shop balance.' };
      }
      const current = dataRef.current;
      const shop = current.shop;
      if (!shop) return { ok: false, error: 'Open a shop first.' };
      const cents = round2(amountUsd);
      if (!Number.isFinite(cents) || cents <= 0) {
        return { ok: false, error: 'Enter an amount greater than $0.00.' };
      }
      const available = round2(shop.balanceUsd);
      if (available <= 0) {
        return { ok: false, error: 'Shop balance is empty, take a payment first.' };
      }
      if (cents > available) {
        return { ok: false, error: `You can withdraw up to ${formatUsd(available)} from the shop balance.` };
      }
      const takeAll = cents >= available - 0.0001;
      const newShopBalance = takeAll ? 0 : Math.max(0, round2(shop.balanceUsd - cents));
      const tx: WalletTransaction = {
        id: makeId('tx'),
        status: 'settled',
        type: 'shop_withdraw',
        title: 'Shop balance → Kivo wallet',
        memo: 'Shop withdrawal · test',
        amountUsd: cents,
        routingFeeUsd: 0,
        latencyMs: 0,
        timestamp: new Date().toISOString(),
        mode: 'test',
      };
      setData({
        ...current,
        balanceUsd: round2(current.balanceUsd + cents),
        shop: { ...shop, balanceUsd: newShopBalance },
        txs: [tx, ...current.txs],
      });
      setActiveReceipt(tx);
      notify(`Withdrew ${formatUsd(cents)} from ${shop.name} to Kivo balance`);
      return { ok: true, transaction: tx };
    },
    [notify],
  );

  const resetDemo = useCallback(() => {
    if (activeProfileRef.current.role === 'dependent') return;
    if (dataRef.current.mode !== 'demo') return;
    setActiveReceipt(null);
    const fresh = createDemoData();
    setData(fresh);
    notify('Demo data reset');
  }, [notify]);

  /* ---------- Derived profile ---------- */
  const profile = useMemo<ProfileView>(() => {
    if (activeProfile.role === 'dependent' && activeProfile.keyId) {
      const key = data.keys.find((k) => k.id === activeProfile.keyId && k.kind === 'allowance');
      if (key) {
        return {
          role: 'dependent',
          name: shortName(key.label) || key.label,
          label: key.label,
          ownerName: data.ownerName,
          keyId: key.id,
          key,
        };
      }
    }
    return {
      role: 'owner',
      name: data.ownerName,
      label: data.ownerName,
      ownerName: data.ownerName,
    };
  }, [activeProfile, data.keys, data.ownerName]);

  const cardSpentTodayUsd = useMemo(() => spentOnCardToday(data.txs), [data.txs]);
  const cardRemainingTodayUsd = Math.max(
    0,
    round2((data.card?.dailyLimitUsd ?? CARD_DAILY_LIMIT_USD) - cardSpentTodayUsd),
  );
  const shopTotals = useMemo(() => shopSalesToday(data.txs), [data.txs]);
  const shopTerminal = useMemo<ShopTerminal | null>(() => {
    if (!data.shop || activeProfile.role !== 'dependent' || !activeProfile.keyId) return null;
    return data.shop.terminals.find((t) => t.keyId === activeProfile.keyId) ?? null;
  }, [data.shop, activeProfile]);
  const isShopHelper = Boolean(shopTerminal);

  const recoveryPhrase = data.mode === 'wallet' && data.recovery ? data.recovery.phrase : null;
  const recoveryInfo = data.mode === 'wallet' && data.recovery
    ? {
        createdAt: data.recovery.createdAt,
        ...(data.recovery.confirmedAt ? { confirmedAt: data.recovery.confirmedAt } : {}),
        ...(data.recovery.backupAt ? { backupAt: data.recovery.backupAt } : {}),
      }
    : null;
  const pendingRecoveryOnboarding =
    hydrated &&
    unlocked &&
    data.mode === 'wallet' &&
    !data.standalone &&
    !!data.recovery?.phrase &&
    !data.recovery.confirmedAt &&
    !recoverySkipped;

  const value = useMemo<WalletContextValue>(
    () => ({
      hydrated,
      unlocked,
      authMethod,
      passkeyInfo,
      backupPasskeyInfo,
      hasRealWallet,
      hasDemoWallet,
      walletMode: data.mode,
      isDemo: data.mode === 'demo',
      isStandalone: Boolean(data.standalone),
      ownerName: data.ownerName,
      sticker: data.sticker ?? null,
      setSticker,
      walletAddress: data.address,
      walletCreatedAt: data.createdAt,
      profile,
      peekInvite,

      unlockWithWebAuthn,
      unlockWithDemo,
      createWallet,
      completeWalletSetup,
      acceptInvite,
      openInviteFromLocal,
      addBackupPasskey,
      removeBackupPasskey,
      lock,
      recoveryPhrase,
      recoveryInfo,
      pendingRecoveryOnboarding,
      confirmRecoveryPhrase,
      skipRecoveryForNow,
      ensureRecoveryPhrase,
      downloadEncryptedBackup,
      restoreWalletFromBackup,

      openDependent,
      switchToOwner,

      balanceUsd: data.balanceUsd,
      currency: data.currency,
      setCurrency,
      card: data.card,
      subscriptions: data.subscriptions,
      cardSpentTodayUsd,
      cardRemainingTodayUsd,
      issueCard,
      topUpCard,
      setCardFrozen,
      paySubscription,
      removeSubscription,
      savings: data.savings,
      saveToSavings,
      withdrawFromSavings,
      setFamilyPayoutPlan,
      clearFamilyPayoutPlan,
      releaseFamilyPayoutNow,
      simulateSavingsYield,
      shop: data.shop,
      isShopHelper,
      shopTerminal,
      shopSalesTodayUsd: shopTotals.totalUsd,
      shopSalesTodayCount: shopTotals.count,
      shopSalesTodayAverageUsd: shopTotals.averageUsd,
      openShop,
      updateShopSettings,
      setShopPaused,
      addShopProduct,
      removeShopProduct,
      openShopStall,
      createShopPairing,
      redeemShopPairing,
      removeShopTerminal,
      recordShopSale,
      withdrawShopBalance,
      rules: data.rules,
      updateRules,
      resetRules,
      keys: data.keys,
      addKey,
      setKeyFrozen,
      txs: data.txs,
      busyKeyId,
      ownerBusy,
      spendWithKey,
      ownerSend,
      addTestDollars,
      contacts: data.contacts,
      addContact,
      updateContact,
      removeContact,
      creditFiberReceive,
      fiberStatus,
      fiberMode,
      fiberLoading,
      refreshFiberStatus,
      activeReceipt,
      openReceipt,
      closeReceipt,
      toast,
      notify,
      resetDemo,
    }),
    [
      hydrated,
      unlocked,
      authMethod,
      passkeyInfo,
      backupPasskeyInfo,
      hasRealWallet,
      hasDemoWallet,
      data,
      profile,
      peekInvite,
      unlockWithWebAuthn,
      unlockWithDemo,
      createWallet,
      completeWalletSetup,
      acceptInvite,
      openInviteFromLocal,
      addBackupPasskey,
      removeBackupPasskey,
      lock,
      recoveryPhrase,
      recoveryInfo,
      pendingRecoveryOnboarding,
      confirmRecoveryPhrase,
      skipRecoveryForNow,
      ensureRecoveryPhrase,
      downloadEncryptedBackup,
      restoreWalletFromBackup,
      openDependent,
      switchToOwner,
      setCurrency,
      cardSpentTodayUsd,
      cardRemainingTodayUsd,
      issueCard,
      topUpCard,
      setCardFrozen,
      paySubscription,
      removeSubscription,
      saveToSavings,
      withdrawFromSavings,
      setFamilyPayoutPlan,
      clearFamilyPayoutPlan,
      releaseFamilyPayoutNow,
      simulateSavingsYield,
      shopTotals,
      isShopHelper,
      shopTerminal,
      openShop,
      updateShopSettings,
      setShopPaused,
      addShopProduct,
      removeShopProduct,
      openShopStall,
      createShopPairing,
      redeemShopPairing,
      removeShopTerminal,
      recordShopSale,
      withdrawShopBalance,
      updateRules,
      resetRules,
      addKey,
      setKeyFrozen,
      busyKeyId,
      ownerBusy,
      spendWithKey,
      ownerSend,
      addTestDollars,
      addContact,
      updateContact,
      removeContact,
      setSticker,
      creditFiberReceive,
      fiberStatus,
      fiberMode,
      fiberLoading,
      refreshFiberStatus,
      activeReceipt,
      openReceipt,
      closeReceipt,
      toast,
      notify,
      resetDemo,
    ],
  );

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

export function useWallet(): WalletContextValue {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error('useWallet must be used within a WalletProvider');
  return ctx;
}
