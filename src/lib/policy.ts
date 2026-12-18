import { SpendingKey, WalletRules } from './fiber/types';

export interface PolicyCheckResult {
  allowed: boolean;
  reason?: string;
  ruleTriggered?:
    | 'PANIC_FREEZE'
    | 'KEY_FROZEN'
    | 'KEY_EXPIRED'
    | 'GLOBAL_TAP_LIMIT'
    | 'KEY_TAP_LIMIT'
    | 'PERIOD_LIMIT'
    | 'PAYEE_NOT_ALLOWED'
    | 'INSUFFICIENT_CHANNEL_BALANCE';
}

/**
 * Kivo Policy Enforcement Engine (pure).
 *
 * Runs in BOTH the UI (for instant explanation) and /api/fiber/pay (before any
 * Fiber payment is dispatched). A Fiber channel bounds total locked exposure on
 * Nervos CKB — it does NOT enforce weekly caps, per-tap limits, expiry, or
 * freeze status. Kivo's Policy Layer enforces those rules before dispatching a
 * payment, and refuses without moving any funds.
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

  if (rules.panicFreezeAll) {
    return { allowed: false, ruleTriggered: 'PANIC_FREEZE', reason: 'Blocked: Panic Freeze is active in Wallet Rules.' };
  }
  if (key.frozen) {
    return { allowed: false, ruleTriggered: 'KEY_FROZEN', reason: `Blocked: ${key.label}'s key is frozen.` };
  }
  if (new Date(key.expiresAt) < now) {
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
  if (rules.restrictToAllowlist && rules.allowedPayees.length > 0) {
    const match = rules.allowedPayees.some((p) => p.toLowerCase() === payee.toLowerCase());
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
  PANIC_FREEZE: 'Panic Freeze',
  KEY_FROZEN: 'Key frozen',
  KEY_EXPIRED: 'Key expired',
  GLOBAL_TAP_LIMIT: 'Global per-tap limit',
  KEY_TAP_LIMIT: 'Key per-tap limit',
  PERIOD_LIMIT: 'Period cap',
  PAYEE_NOT_ALLOWED: 'Payee not on allowlist',
  INSUFFICIENT_CHANNEL_BALANCE: 'Insufficient balance',
};
