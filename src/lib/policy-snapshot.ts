import { randomBytes } from 'crypto';
import type { KeyKind, SpendingKey, WalletRules } from '@/lib/fiber/types';
import { SESSION_TTL_SECONDS, type PolicySession } from '@/lib/session';

/**
 * Boundary validation and sanitising for the Policy Layer API.
 *
 * - Payment requests carry intent only (amountUsd, payee, memo, keyId). Any
 *   policy-governing field in a payment body is rejected with 400.
 * - Wallet snapshots (owner-side edits synced after the UI changes a key, rule
 *   or balance) are validated and sanitised here before they are sealed into
 *   the session cookie. Spent totals recorded on the server are preserved for
 *   keys that already exist in the session.
 */

export const MAX_AMOUNT_USD = 100000;
export const MAX_BALANCE_USD = 1_000_000;
export const MAX_LIMIT_USD = 100000;
export const MAX_ALLOWLIST = 24;
export const MAX_KEYS = 50;
export const MAX_PAYEE_LENGTH = 120;
export const MAX_MEMO_LENGTH = 160;
export const MAX_LABEL_LENGTH = 60;
export const MAX_ID_LENGTH = 80;
/** Every settled live-mode payment in this build goes to the single configured recipient node. */
export const RECIPIENT_MODE = 'single_configured_demo_node' as const;

export type ValidationFailure = { ok: false; error: string; field?: string; code?: string };
export type ValidationResult<T> = { ok: true; value: T } | ValidationFailure;

/** Fields a payment request must never carry; policy state comes from the session cookie. */
export const FORBIDDEN_POLICY_FIELDS = [
  'key',
  'keys',
  'rules',
  'policy',
  'ownerBalanceUsd',
  'ownerBalance',
  'balanceUsd',
  'spentInPeriodUsd',
  'spent',
  'frozen',
  'maxPerTapUsd',
  'periodLimitUsd',
  'period',
  'kind',
  'allowedPayees',
  'allowlist',
  'expiresAt',
  'globalMaxPerTapUsd',
  'panicFreezeAll',
  'restrictToAllowlist',
  'liveAuthorized',
  'walletId',
  'keyFingerprint',
  'defaultWeeklyAllowanceUsd',
  'requirePasskeyAboveUsd',
  'ownerName',
  'label',
  'liveToken',
] as const;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function isMoney(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
}

export interface PaymentIntent {
  amountUsd: number;
  payee: string;
  memo?: string;
  keyId?: string;
}

/**
 * Validate a /api/fiber/pay body. Only intent fields are accepted; any policy
 * field (limits, expiry, rules, balance, kind, spent, frozen, ...) is a 400.
 */
export function sanitizePaymentIntent(input: unknown): ValidationResult<PaymentIntent> {
  if (!isPlainObject(input)) {
    return { ok: false, error: 'Invalid JSON body.', code: 'INVALID_BODY' };
  }
  for (const field of FORBIDDEN_POLICY_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(input, field)) {
      return {
        ok: false,
        error: 'Policy state is server-side. Send only intent fields: amountUsd, payee, memo and optional keyId.',
        field,
        code: 'POLICY_STATE_NOT_ACCEPTED',
      };
    }
  }
  const rawAmount = input.amountUsd;
  if (typeof rawAmount !== 'number' || !Number.isFinite(rawAmount)) {
    return { ok: false, error: 'amountUsd must be a finite number.', field: 'amountUsd', code: 'INVALID_AMOUNT' };
  }
  if (rawAmount <= 0) {
    return { ok: false, error: 'Enter an amount greater than $0.00.', field: 'amountUsd', code: 'INVALID_AMOUNT' };
  }
  if (rawAmount > MAX_AMOUNT_USD) {
    return { ok: false, error: 'Amount is too large for this demo.', field: 'amountUsd', code: 'INVALID_AMOUNT' };
  }
  const amountUsd = round2(rawAmount);
  if (!(amountUsd > 0)) {
    return { ok: false, error: 'Enter an amount greater than $0.00.', field: 'amountUsd', code: 'INVALID_AMOUNT' };
  }

  if (typeof input.payee !== 'string') {
    return { ok: false, error: 'payee is required.', field: 'payee', code: 'INVALID_PAYEE' };
  }
  const payee = input.payee.trim();
  if (!payee) {
    return { ok: false, error: 'Add a payee before sending.', field: 'payee', code: 'INVALID_PAYEE' };
  }
  if (payee.length > MAX_PAYEE_LENGTH) {
    return {
      ok: false,
      error: `payee must be ${MAX_PAYEE_LENGTH} characters or fewer.`,
      field: 'payee',
      code: 'INVALID_PAYEE',
    };
  }

  let memo: string | undefined;
  if (input.memo !== undefined && input.memo !== null) {
    if (typeof input.memo !== 'string') {
      return { ok: false, error: 'memo must be a string.', field: 'memo', code: 'INVALID_MEMO' };
    }
    const trimmed = input.memo.trim();
    if (trimmed.length > MAX_MEMO_LENGTH) {
      return {
        ok: false,
        error: `memo must be ${MAX_MEMO_LENGTH} characters or fewer.`,
        field: 'memo',
        code: 'INVALID_MEMO',
      };
    }
    if (trimmed) memo = trimmed;
  }

  let keyId: string | undefined;
  if (input.keyId !== undefined && input.keyId !== null) {
    if (typeof input.keyId !== 'string') {
      return { ok: false, error: 'keyId must be a string.', field: 'keyId', code: 'INVALID_KEY_ID' };
    }
    const trimmed = input.keyId.trim();
    if (trimmed.length > MAX_ID_LENGTH) {
      return {
        ok: false,
        error: `keyId must be ${MAX_ID_LENGTH} characters or fewer.`,
        field: 'keyId',
        code: 'INVALID_KEY_ID',
      };
    }
    if (trimmed) keyId = trimmed;
  }

  return {
    ok: true,
    value: { amountUsd, payee, ...(memo ? { memo } : {}), ...(keyId ? { keyId } : {}) },
  };
}

function fail(error: string, field?: string): ValidationFailure {
  return { ok: false, error, field, code: 'INVALID_POLICY_SNAPSHOT' };
}

function moneyField(
  value: unknown,
  field: string,
  min: number,
  max: number,
): { ok: true; value: number } | ValidationFailure {
  if (!isMoney(value, min, max)) {
    return fail(`${field} must be a finite number between ${min} and ${max}.`, field);
  }
  return { ok: true, value: round2(value) };
}

function payeeList(raw: unknown, field: string): { ok: true; value: string[] } | ValidationFailure {
  if (!Array.isArray(raw)) return fail(`${field} must be an array of payee names.`, field);
  if (raw.length > MAX_ALLOWLIST * 4) return fail(`${field} can list at most ${MAX_ALLOWLIST} payees.`, field);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') return fail(`${field} entries must be strings.`, field);
    const trimmed = item.trim();
    if (!trimmed) return fail(`${field} entries must be non-empty.`, field);
    if (trimmed.length > MAX_PAYEE_LENGTH) {
      return fail(`${field} entries must be ${MAX_PAYEE_LENGTH} characters or fewer.`, field);
    }
    const dedupe = trimmed.toLowerCase();
    if (!seen.has(dedupe)) {
      seen.add(dedupe);
      out.push(trimmed);
    }
  }
  if (out.length > MAX_ALLOWLIST) return fail(`${field} can list at most ${MAX_ALLOWLIST} payees.`, field);
  return { ok: true, value: out };
}

export interface SanitizedPolicySnapshot {
  walletId: string;
  ownerName: string;
  balanceUsd: number;
  rules: WalletRules;
  keys: SpendingKey[];
}

/**
 * Validate a wallet snapshot sent by the owner UI.
 *
 * Trust boundary in this hackathon build: there are no accounts, so the owner's
 * browser syncs its key/rule edits here and the server seals the sanitised
 * snapshot into an HttpOnly AEAD cookie. Spent totals already recorded on the
 * server are kept for existing keys, and the cookie is the only thing
 * /api/fiber/pay reads policy state from.
 */
export function sanitizePolicySnapshot(
  input: unknown,
  existing: PolicySession | null,
  now: Date = new Date(),
): ValidationResult<SanitizedPolicySnapshot> {
  if (!isPlainObject(input)) return fail('Wallet session body must be a JSON object.');

  let incomingWalletId = '';
  if (input.walletId !== undefined && input.walletId !== null) {
    if (typeof input.walletId !== 'string') return fail('walletId must be a string.', 'walletId');
    incomingWalletId = input.walletId.trim();
    if (incomingWalletId.length > MAX_ID_LENGTH) {
      return fail(`walletId must be ${MAX_ID_LENGTH} characters or fewer.`, 'walletId');
    }
  }
  const sameWallet = !incomingWalletId || !existing || existing.walletId === incomingWalletId;
  const base = sameWallet ? existing : null;
  const walletId = incomingWalletId || existing?.walletId || `wallet_${randomBytes(8).toString('hex')}`;

  let ownerName = base?.ownerName ?? 'Kivo wallet';
  if (input.ownerName !== undefined && input.ownerName !== null) {
    if (typeof input.ownerName !== 'string') return fail('ownerName must be a string.', 'ownerName');
    const trimmed = input.ownerName.trim();
    if (trimmed.length > MAX_LABEL_LENGTH) {
      return fail(`ownerName must be ${MAX_LABEL_LENGTH} characters or fewer.`, 'ownerName');
    }
    if (trimmed) ownerName = trimmed;
  }

  const balance = moneyField(input.balanceUsd, 'balanceUsd', 0, MAX_BALANCE_USD);
  if (!balance.ok) return balance;

  if (!isPlainObject(input.rules)) return fail('rules must be an object.', 'rules');
  const rawRules = input.rules;
  const globalMax = moneyField(rawRules.globalMaxPerTapUsd, 'rules.globalMaxPerTapUsd', 0, MAX_LIMIT_USD);
  if (!globalMax.ok) return globalMax;
  const weeklyDefault = moneyField(
    rawRules.defaultWeeklyAllowanceUsd,
    'rules.defaultWeeklyAllowanceUsd',
    0,
    MAX_LIMIT_USD,
  );
  if (!weeklyDefault.ok) return weeklyDefault;
  const passkeyThreshold = moneyField(
    rawRules.requirePasskeyAboveUsd,
    'rules.requirePasskeyAboveUsd',
    0,
    MAX_LIMIT_USD,
  );
  if (!passkeyThreshold.ok) return passkeyThreshold;
  if (typeof rawRules.panicFreezeAll !== 'boolean') {
    return fail('rules.panicFreezeAll must be true or false.', 'rules.panicFreezeAll');
  }
  if (typeof rawRules.restrictToAllowlist !== 'boolean') {
    return fail('rules.restrictToAllowlist must be true or false.', 'rules.restrictToAllowlist');
  }
  const rulePayees = payeeList(rawRules.allowedPayees, 'rules.allowedPayees');
  if (!rulePayees.ok) return rulePayees;
  const rules: WalletRules = {
    globalMaxPerTapUsd: globalMax.value,
    defaultWeeklyAllowanceUsd: weeklyDefault.value,
    requirePasskeyAboveUsd: passkeyThreshold.value,
    panicFreezeAll: rawRules.panicFreezeAll,
    restrictToAllowlist: rawRules.restrictToAllowlist,
    allowedPayees: rulePayees.value,
  };

  if (!Array.isArray(input.keys)) return fail('keys must be an array.', 'keys');
  if (input.keys.length > MAX_KEYS) return fail(`keys can hold at most ${MAX_KEYS} keys.`, 'keys');
  const nowIso = now.toISOString();
  const seenIds = new Set<string>();
  const keys: SpendingKey[] = [];

  for (let i = 0; i < input.keys.length; i += 1) {
    const prefix = `keys[${i}]`;
    const raw = input.keys[i];
    if (!isPlainObject(raw)) return fail(`${prefix} must be an object.`, prefix);

    if (typeof raw.id !== 'string') return fail(`${prefix}.id must be a string.`, `${prefix}.id`);
    const id = raw.id.trim();
    if (!id || id.length > MAX_ID_LENGTH) {
      return fail(`${prefix}.id must be 1 to ${MAX_ID_LENGTH} characters.`, `${prefix}.id`);
    }
    if (seenIds.has(id)) return fail(`Duplicate key id "${id}".`, `${prefix}.id`);
    seenIds.add(id);

    if (raw.kind !== 'allowance' && raw.kind !== 'agent') {
      return fail(`${prefix}.kind must be "allowance" or "agent".`, `${prefix}.kind`);
    }
    const kind: KeyKind = raw.kind;

    if (typeof raw.label !== 'string') return fail(`${prefix}.label must be a string.`, `${prefix}.label`);
    const label = raw.label.trim();
    if (!label || label.length > MAX_LABEL_LENGTH) {
      return fail(`${prefix}.label must be 1 to ${MAX_LABEL_LENGTH} characters.`, `${prefix}.label`);
    }

    if (raw.period !== 'daily' && raw.period !== 'weekly') {
      return fail(`${prefix}.period must be "daily" or "weekly".`, `${prefix}.period`);
    }
    const period: 'daily' | 'weekly' = raw.period;

    const periodLimit = moneyField(raw.periodLimitUsd, `${prefix}.periodLimitUsd`, 0, MAX_LIMIT_USD);
    if (!periodLimit.ok) return periodLimit;
    const maxTap = moneyField(raw.maxPerTapUsd, `${prefix}.maxPerTapUsd`, 0, MAX_LIMIT_USD);
    if (!maxTap.ok) return maxTap;

    if (typeof raw.expiresAt !== 'string' || !raw.expiresAt.trim()) {
      return fail(`${prefix}.expiresAt must be a valid ISO date.`, `${prefix}.expiresAt`);
    }
    const expiresAt = raw.expiresAt.trim();
    if (!Number.isFinite(Date.parse(expiresAt))) {
      return fail(
        `${prefix}.expiresAt must be a valid date, for example 2027-12-31T23:59:59.000Z.`,
        `${prefix}.expiresAt`,
      );
    }

    if (typeof raw.frozen !== 'boolean') {
      return fail(`${prefix}.frozen must be true or false.`, `${prefix}.frozen`);
    }

    let allowedPayees: string[] | undefined;
    if (raw.allowedPayees !== undefined && raw.allowedPayees !== null) {
      const list = payeeList(raw.allowedPayees, `${prefix}.allowedPayees`);
      if (!list.ok) return list;
      allowedPayees = list.value;
    }

    const previous = base?.keys.find((k) => k.id === id);
    let spentInPeriodUsd = 0;
    if (previous) {
      // Server-recorded spend wins over whatever the client sent for this key.
      spentInPeriodUsd =
        Number.isFinite(previous.spentInPeriodUsd) && previous.spentInPeriodUsd >= 0
          ? round2(previous.spentInPeriodUsd)
          : 0;
    } else if (raw.spentInPeriodUsd !== undefined && raw.spentInPeriodUsd !== null) {
      if (!isMoney(raw.spentInPeriodUsd, 0, MAX_LIMIT_USD)) {
        return fail(
          `${prefix}.spentInPeriodUsd must be a finite number between 0 and ${MAX_LIMIT_USD}.`,
          `${prefix}.spentInPeriodUsd`,
        );
      }
      spentInPeriodUsd = round2(raw.spentInPeriodUsd);
    }

    const keyFingerprint =
      typeof raw.keyFingerprint === 'string' && raw.keyFingerprint.trim()
        ? raw.keyFingerprint.trim().slice(0, MAX_ID_LENGTH)
        : previous?.keyFingerprint || `kivo_key_${randomBytes(9).toString('hex')}`;
    const createdAt =
      typeof raw.createdAt === 'string' && Number.isFinite(Date.parse(raw.createdAt))
        ? raw.createdAt
        : previous?.createdAt || nowIso;

    keys.push({
      id,
      kind,
      label,
      period,
      periodLimitUsd: periodLimit.value,
      spentInPeriodUsd,
      maxPerTapUsd: maxTap.value,
      expiresAt,
      frozen: raw.frozen,
      ...(allowedPayees ? { allowedPayees } : {}),
      keyFingerprint,
      createdAt,
    });
  }

  return { ok: true, value: { walletId, ownerName, balanceUsd: balance.value, rules, keys } };
}

/**
 * Apply a settled spend to the server session: increment the key's recorded
 * spend, decrement the sandbox balance and refresh the expiry. Refusals and
 * failed live payments never call this.
 */
export function applySettledSpend(
  session: PolicySession,
  params: { keyId?: string; amountUsd: number; now?: Date },
): PolicySession {
  const nowSec = Math.floor((params.now ?? new Date()).getTime() / 1000);
  const amount = Number.isFinite(params.amountUsd) && params.amountUsd > 0 ? round2(params.amountUsd) : 0;
  const nextBalance = round2(Math.max(0, session.balanceUsd - amount));
  const keys = session.keys.map((key) => {
    if (!params.keyId || key.id !== params.keyId) return key;
    const prior = Number.isFinite(key.spentInPeriodUsd) && key.spentInPeriodUsd > 0 ? key.spentInPeriodUsd : 0;
    return { ...key, spentInPeriodUsd: round2(prior + amount) };
  });
  return {
    ...session,
    balanceUsd: Number.isFinite(nextBalance) ? nextBalance : 0,
    keys,
    iat: nowSec,
    exp: nowSec + SESSION_TTL_SECONDS,
  };
}

export interface PublicPolicySession {
  walletId: string;
  ownerName: string;
  balanceUsd: number;
  rules: WalletRules;
  keys: SpendingKey[];
  liveAuthorized: boolean;
  expiresAt: string;
}

/** Safe view of the session returned by /api/wallet/session. */
export function publicSession(session: PolicySession): PublicPolicySession {
  return {
    walletId: session.walletId,
    ownerName: session.ownerName,
    balanceUsd: session.balanceUsd,
    rules: session.rules,
    keys: session.keys,
    liveAuthorized: session.liveAuthorized,
    expiresAt: new Date(session.exp * 1000).toISOString(),
  };
}
