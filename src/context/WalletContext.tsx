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
import { round2 } from '@/lib/currency';
import {
  createPasskey,
  describePasskeyError,
  verifyAnyPasskey,
  webAuthnSupported,
  type StoredPasskey,
} from '@/lib/webauthn';
import type {
  CurrencyCode,
  FiberMode,
  FiberStatusResponse,
  KeyKind,
  PayApiResponse,
  SpendingKey,
  WalletRules,
  WalletTransaction,
} from '@/lib/fiber/types';

const STORAGE_KEY = 'kivo.wallet.v2';
const STORAGE_VERSION = 2;
const PASSKEY_KEY = 'kivo.passkey.v2';
const BACKUP_PASSKEY_KEY = 'kivo.passkey.backup.v2';
const SESSION_KEY = 'kivo.session.v2';

export type AuthMethod = 'webauthn' | 'demo';

export const DEFAULT_RULES: WalletRules = {
  globalMaxPerTapUsd: 50,
  defaultWeeklyAllowanceUsd: 30,
  requirePasskeyAboveUsd: 25,
  panicFreezeAll: false,
  restrictToAllowlist: true,
  allowedPayees: ['Campus Cafe', "Mia's Bakery", 'Transit', 'Bookshop'],
};

const CURRENCY_CODES: CurrencyCode[] = ['USD', 'NGN', 'KES', 'IDR', 'EUR', 'GBP'];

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

interface WalletData {
  balanceUsd: number;
  currency: CurrencyCode;
  rules: WalletRules;
  keys: SpendingKey[];
  txs: WalletTransaction[];
}

export interface WalletContextValue {
  hydrated: boolean;
  unlocked: boolean;
  authMethod: AuthMethod | null;
  passkeyInfo: StoredPasskey | null;
  backupPasskeyInfo: StoredPasskey | null;
  unlockWithWebAuthn: () => Promise<{ ok: boolean; error?: string }>;
  unlockWithDemo: () => void;
  addBackupPasskey: () => Promise<{ ok: boolean; error?: string }>;
  removeBackupPasskey: () => void;
  lock: () => void;

  balanceUsd: number;
  currency: CurrencyCode;
  setCurrency: (code: CurrencyCode) => void;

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
  ) => Promise<SpendResult>;
  ownerSend: (amountUsd: number, payee: string, memo?: string) => Promise<SpendResult>;
  addTestDollars: (amountUsd: number) => WalletTransaction;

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
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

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

function createSeedData(): WalletData {
  const now = Date.now();
  const hoursAgo = (hours: number) => new Date(now - hours * 3600 * 1000).toISOString();

  return {
    balanceUsd: 45,
    currency: 'USD',
    rules: sanitizeRules(DEFAULT_RULES),
    keys: [
      {
        id: 'key_sam_seed',
        kind: 'allowance',
        label: 'Sam (Uni Brother)',
        period: 'weekly',
        periodLimitUsd: 30,
        spentInPeriodUsd: 1.5,
        maxPerTapUsd: 10,
        expiresAt: '2026-12-31T23:59:59.000Z',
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

function normalizeData(raw: unknown): WalletData | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<WalletData>;
  if (typeof r.balanceUsd !== 'number' || !Number.isFinite(r.balanceUsd)) return null;
  if (!Array.isArray(r.keys) || !Array.isArray(r.txs)) return null;
  const currency = CURRENCY_CODES.includes(r.currency as CurrencyCode)
    ? (r.currency as CurrencyCode)
    : 'USD';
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
  };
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
  const [data, setData] = useState<WalletData>(() => createSeedData());
  const dataRef = useRef(data);
  dataRef.current = data;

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
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as { version?: number; data?: unknown };
        const normalized = parsed?.version === STORAGE_VERSION ? normalizeData(parsed.data) : null;
        setData(normalized ?? createSeedData());
      } else {
        setData(createSeedData());
      }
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
      const session = sessionStorage.getItem(SESSION_KEY);
      if (session === 'webauthn' || session === 'demo') {
        setAuthMethod(session);
        setUnlocked(true);
      }
    } catch {
      setData(createSeedData());
    }
    setHydrated(true);
  }, []);

  /* ---------- Persist wallet data ---------- */
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ version: STORAGE_VERSION, data }),
      );
    } catch {
      /* storage full / unavailable — keep in-memory state */
    }
  }, [data, hydrated]);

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

  /* ---------- Auth ---------- */
  const unlockWithWebAuthn = useCallback(async (): Promise<{ ok: boolean; error?: string }> => {
    if (!webAuthnSupported()) {
      return { ok: false, error: 'Passkeys are not available in this browser. Use the Demo Passkey to continue.' };
    }
    try {
      const credentialIds = [passkeyInfo?.credentialId, backupPasskeyInfo?.credentialId].filter(
        (id): id is string => typeof id === 'string' && id.length > 0,
      );
      if (credentialIds.length === 0) {
        const info = await createPasskey();
        localStorage.setItem(PASSKEY_KEY, JSON.stringify(info));
        setPasskeyInfo(info);
      } else {
        const ok = await verifyAnyPasskey(credentialIds);
        if (!ok) {
          return { ok: false, error: 'Passkey verification failed. Try again, or use the Demo Passkey.' };
        }
      }
      sessionStorage.setItem(SESSION_KEY, 'webauthn');
      setAuthMethod('webauthn');
      setUnlocked(true);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: describePasskeyError(error) };
    }
  }, [passkeyInfo, backupPasskeyInfo]);

  const unlockWithDemo = useCallback(() => {
    try {
      sessionStorage.setItem(SESSION_KEY, 'demo');
    } catch {
      /* ignore */
    }
    setAuthMethod('demo');
    setUnlocked(true);
  }, []);

  const lock = useCallback(() => {
    try {
      sessionStorage.removeItem(SESSION_KEY);
    } catch {
      /* ignore */
    }
    setUnlocked(false);
    setAuthMethod(null);
    setActiveReceipt(null);
  }, []);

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

  /* ---------- Wallet actions ---------- */
  const setCurrency = useCallback((code: CurrencyCode) => {
    if (!CURRENCY_CODES.includes(code)) return;
    setData((prev) => ({ ...prev, currency: code }));
  }, []);

  const updateRules = useCallback((patch: Partial<WalletRules>) => {
    setData((prev) => {
      const nextRules = sanitizeRules({ ...prev.rules, ...patch });
      return { ...prev, rules: nextRules };
    });
  }, []);

  const resetRules = useCallback(() => {
    setData((prev) => ({ ...prev, rules: sanitizeRules(DEFAULT_RULES) }));
  }, []);

  const addKey = useCallback(
    (input: NewKeyInput): SpendingKey | null => {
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
      setData((prev) => ({
        ...prev,
        keys: prev.keys.map((k) => (k.id === keyId ? { ...k, frozen } : k)),
      }));
      notify(frozen ? 'Key frozen — spending blocked' : 'Key unfrozen — spending restored');
    },
    [notify],
  );

  const openReceipt = useCallback((tx: WalletTransaction) => setActiveReceipt(tx), []);
  const closeReceipt = useCallback(() => setActiveReceipt(null), []);

  const spendWithKey = useCallback(
    async (keyId: string, amountUsd: number, payee: string, memo?: string): Promise<SpendResult> => {
      const current = dataRef.current;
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
        const res = await fetch('/api/fiber/pay', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            amountUsd: cents,
            payee: cleanPayee,
            memo: cleanMemo,
            keyId,
            key,
            rules: current.rules,
            ownerBalanceUsd: current.balanceUsd,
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
    async (amountUsd: number, payee: string, memo?: string): Promise<SpendResult> => {
      const current = dataRef.current;
      const cents = round2(amountUsd);
      const cleanPayee = payee.trim().slice(0, 120);
      const cleanMemo = memo?.trim().slice(0, 160) || undefined;
      if (!Number.isFinite(cents) || cents <= 0) {
        return { ok: false, error: 'Enter an amount greater than $0.00.' };
      }
      if (!cleanPayee) return { ok: false, error: 'Add a payee before sending.' };

      setOwnerBusy(true);
      const startedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const title = `You → ${cleanPayee}`;

      try {
        const res = await fetch('/api/fiber/pay', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            amountUsd: cents,
            payee: cleanPayee,
            memo: cleanMemo,
            ownerBalanceUsd: current.balanceUsd,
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
    (amountUsd: number): WalletTransaction => {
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

  const resetDemo = useCallback(() => {
    setActiveReceipt(null);
    setData(createSeedData());
    notify('Demo data reset');
  }, [notify]);

  const value = useMemo<WalletContextValue>(
    () => ({
      hydrated,
      unlocked,
      authMethod,
      passkeyInfo,
      backupPasskeyInfo,
      unlockWithWebAuthn,
      unlockWithDemo,
      addBackupPasskey,
      removeBackupPasskey,
      lock,
      balanceUsd: data.balanceUsd,
      currency: data.currency,
      setCurrency,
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
      unlockWithWebAuthn,
      unlockWithDemo,
      addBackupPasskey,
      removeBackupPasskey,
      lock,
      data,
      setCurrency,
      updateRules,
      resetRules,
      addKey,
      setKeyFrozen,
      busyKeyId,
      ownerBusy,
      spendWithKey,
      ownerSend,
      addTestDollars,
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
