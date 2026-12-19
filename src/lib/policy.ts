import { SpendingKey, WalletRules } from './fiber/types';

export type PolicyRuleCode =
  | 'INVALID_AMOUNT'
  | 'INVALID_POLICY_INPUT'
  | 'PANIC_FREEZE'
  | 'KEY_FROZEN'
  | 'INVALID_KEY_EXPIRY'
  | 'KEY_EXPIRED'
  | 'GLOBAL_TAP_LIMIT'
  | 'KEY_TAP_LIMIT'
  | 'PERIOD_LIMIT'
  | 'PAYEE_NOT_ALLOWED'
  | 'INSUFFICIENT_CHANNEL_BALANCE';

export interface PolicyCheckResult {
  allowed: boolean;
  reason?: string;
  ruleTriggered?: PolicyRuleCode;
}

function finiteNonNegative(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

/**
 * Kivo Policy Enforcement Engine (pure).
 *
 * Runs on the server in /api/fiber/pay BEFORE any Fiber payment is dispatched,
 * using policy state loaded from the encrypted session cookie (never from the
 * request body). A Fiber channel bounds total locked exposure on Nervos CKB; it
 * does NOT enforce weekly caps, per-tap limits, expiry, allowlists or freeze
 * status. Kivo's Policy Layer enforces those rules before dispatching a
 * payment, and refuses without moving any funds.
 *
 * Agent keys (kind === 'agent', a field only server-side session state can set)
 * use the same caps, expiry, freeze and balance checks as Family Allowance
 * keys, but skip the payee allowlist: an AI agent pays API or tool providers
 * rather than the family's local merchants.
 */
export function evaluateKeySpendPolicy(params: {
  amountUsd: number;
  payee: string;
  key: SpendingKey;
  rules: WalletRules;
  ownerBalanceUsd: number;
  now?: Date;
}): PolicyCheckResult {
  const { amountUsd, payee, key, rules, ownerBalanceUsd, now = new Date() } = params;

  if (typeof amountUsd !== 'number' || !Number.isFinite(amountUsd) || amountUsd <= 0) {
    return {
      allowed: false,
      ruleTriggered: 'INVALID_AMOUNT',
      reason: 'Blocked: Enter an amount greater than $0.00.',
    };
  }

  if (
    !finiteNonNegative(ownerBalanceUsd) ||
    !finiteNonNegative(rules.globalMaxPerTapUsd) ||
    !finiteNonNegative(key.maxPerTapUsd) ||
    !finiteNonNegative(key.periodLimitUsd) ||
    !finiteNonNegative(key.spentInPeriodUsd)
  ) {
    return {
      allowed: false,
      ruleTriggered: 'INVALID_POLICY_INPUT',
      reason: 'Blocked: Policy values must be finite, non-negative numbers.',
    };
  }

  if (rules.panicFreezeAll) {
    return { allowed: false, ruleTriggered: 'PANIC_FREEZE', reason: 'Blocked: Panic Freeze is active in Wallet Rules.' };
  }
  if (key.frozen) {
    return { allowed: false, ruleTriggered: 'KEY_FROZEN', reason: `Blocked: ${key.label}'s key is frozen.` };
  }

  const expiresMs = typeof key.expiresAt === 'string' ? Date.parse(key.expiresAt) : Number.NaN;
  if (!Number.isFinite(expiresMs)) {
    return { allowed: false, ruleTriggered: 'INVALID_KEY_EXPIRY', reason: 'Blocked: Key has an invalid end date.' };
  }
  if (expiresMs <= now.getTime()) {
    return { allowed: false, ruleTriggered: 'KEY_EXPIRED', reason: `Blocked: Key expired on ${key.expiresAt}.` };
  }
  if (amountUsd > rules.globalMaxPerTapUsd) {
    return { allowed: false, ruleTriggered: 'GLOBAL_TAP_LIMIT', reason: `Blocked: Exceeds your global $${rules.globalMaxPerTapUsd.toFixed(2)} per-tap rule.` };
  }
  if (amountUsd > key.maxPerTapUsd) {
    return { allowed: false, ruleTriggered: 'KEY_TAP_LIMIT', reason: `Blocked: Exceeds ${key.label}'s $${key.maxPerTapUsd.toFixed(2)} max per tap.` };
  }
  if (key.spentInPeriodUsd + amountUsd > key.periodLimitUsd) {
    const left = Math.max(0, key.periodLimitUsd - key.spentInPeriodUsd);
    return { allowed: false, ruleTriggered: 'PERIOD_LIMIT', reason: `Blocked: Exceeds ${key.period} cap ($${left.toFixed(2)} remaining).` };
  }
  const allowlistActive =
    rules.restrictToAllowlist && Array.isArray(rules.allowedPayees) && rules.allowedPayees.length > 0;
  if (allowlistActive && key.kind !== 'agent') {
    const wanted = typeof payee === 'string' ? payee.trim().toLowerCase() : '';
    const match = rules.allowedPayees.some((p) => typeof p === 'string' && p.trim().toLowerCase() === wanted);
    if (!match) {
      return { allowed: false, ruleTriggered: 'PAYEE_NOT_ALLOWED', reason: `Blocked: "${payee}" is not on your allowed payees list.` };
    }
  }
  if (amountUsd > ownerBalanceUsd) {
    return { allowed: false, ruleTriggered: 'INSUFFICIENT_CHANNEL_BALANCE', reason: 'Blocked: Insufficient Fiber channel balance.' };
  }
  return { allowed: true };
}

export const RULE_LABELS: Record<string, string> = {
  INVALID_AMOUNT: 'Invalid amount',
  INVALID_POLICY_INPUT: 'Invalid policy values',
  PANIC_FREEZE: 'Panic Freeze',
  KEY_FROZEN: 'Key frozen',
  INVALID_KEY_EXPIRY: 'Invalid key end date',
  KEY_EXPIRED: 'Key expired',
  GLOBAL_TAP_LIMIT: 'Global per-tap limit',
  KEY_TAP_LIMIT: 'Key per-tap limit',
  PERIOD_LIMIT: 'Period cap',
  PAYEE_NOT_ALLOWED: 'Payee not on allowlist',
  INSUFFICIENT_CHANNEL_BALANCE: 'Insufficient balance',
};
