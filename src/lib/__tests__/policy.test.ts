import { describe, expect, it } from 'vitest';
import { evaluateKeySpendPolicy, RULE_LABELS } from '@/lib/policy';
import { agentKey, DEFAULT_RULES, samKey } from '@/tests/helpers';

const NOW = new Date('2026-12-19T12:00:00.000Z');

function check(overrides: Partial<Parameters<typeof evaluateKeySpendPolicy>[0]> = {}) {
  return evaluateKeySpendPolicy({
    amountUsd: 1.5,
    payee: 'Campus Cafe',
    key: samKey(),
    rules: { ...DEFAULT_RULES, allowedPayees: [...DEFAULT_RULES.allowedPayees] },
    ownerBalanceUsd: 45,
    now: NOW,
    ...overrides,
  });
}

describe('evaluateKeySpendPolicy: allowed spends and exact boundaries', () => {
  it('allows a normal in-cap spend on Sam key', () => {
    expect(check()).toEqual({ allowed: true });
  });

  it('allows an amount exactly at the key max per tap', () => {
    expect(check({ amountUsd: 10 }).allowed).toBe(true);
    expect(check({ amountUsd: 10.01 })).toMatchObject({ allowed: false, ruleTriggered: 'KEY_TAP_LIMIT' });
  });

  it('allows an amount exactly at the period cap remaining and refuses above it', () => {
    const key = samKey({ periodLimitUsd: 30, spentInPeriodUsd: 29 });
    expect(check({ key, amountUsd: 1 }).allowed).toBe(true);
    const denied = check({ key, amountUsd: 1.01 });
    expect(denied).toMatchObject({ allowed: false, ruleTriggered: 'PERIOD_LIMIT' });
    expect(denied.reason).toContain('weekly cap');
    expect(denied.reason).toContain('$1.00 remaining');
  });

  it('allows an amount exactly at the global per-tap ceiling and refuses above it', () => {
    const rules = { ...DEFAULT_RULES, globalMaxPerTapUsd: 2 };
    expect(check({ rules, amountUsd: 2 }).allowed).toBe(true);
    expect(check({ rules, amountUsd: 2.01 })).toMatchObject({
      allowed: false,
      ruleTriggered: 'GLOBAL_TAP_LIMIT',
    });
  });

  it('allows an amount exactly at the owner balance and refuses above it', () => {
    expect(check({ ownerBalanceUsd: 1.5, amountUsd: 1.5 }).allowed).toBe(true);
    expect(check({ ownerBalanceUsd: 1.5, amountUsd: 1.51 })).toMatchObject({
      allowed: false,
      ruleTriggered: 'INSUFFICIENT_CHANNEL_BALANCE',
    });
  });

  it('explains a key per-tap refusal with the label and cap', () => {
    const denied = check({ amountUsd: 12, payee: 'Sneaker Store' });
    expect(denied.allowed).toBe(false);
    expect(denied.ruleTriggered).toBe('KEY_TAP_LIMIT');
    expect(denied.reason).toBe("Blocked: Exceeds Sam (Uni Brother)'s $10.00 max per tap.");
  });
});

describe('evaluateKeySpendPolicy: freeze and expiry', () => {
  it('blocks every key when Panic Freeze is active', () => {
    const rules = { ...DEFAULT_RULES, panicFreezeAll: true };
    expect(check({ rules })).toMatchObject({ allowed: false, ruleTriggered: 'PANIC_FREEZE' });
  });

  it('blocks a frozen key before checking amounts', () => {
    expect(check({ key: samKey({ frozen: true }) })).toMatchObject({
      allowed: false,
      ruleTriggered: 'KEY_FROZEN',
    });
  });

  it('blocks an expired key', () => {
    const expired = samKey({ expiresAt: '2026-01-01T00:00:00.000Z' });
    const denied = check({ key: expired });
    expect(denied).toMatchObject({ allowed: false, ruleTriggered: 'KEY_EXPIRED' });
    expect(denied.reason).toContain('Key expired on 2026-01-01T00:00:00.000Z');
  });

  it('allows a key whose end date is in the future and rejects one expiring exactly now', () => {
    expect(check({ key: samKey({ expiresAt: '2027-01-01T00:00:00.000Z' }) }).allowed).toBe(true);
    expect(check({ key: samKey({ expiresAt: NOW.toISOString() }) })).toMatchObject({
      allowed: false,
      ruleTriggered: 'KEY_EXPIRED',
    });
  });

  it.each(['not-a-date', '', '   ', '2026-13-45', 'tomorrow', '31/12/2027'])(
    'refuses an unparseable expiresAt value: %j',
    (bad) => {
      const denied = check({ key: samKey({ expiresAt: bad }) });
      expect(denied).toMatchObject({ allowed: false, ruleTriggered: 'INVALID_KEY_EXPIRY' });
    },
  );

  it('refuses a non-string expiresAt', () => {
    const key = samKey({ expiresAt: 12345 as unknown as string });
    expect(check({ key })).toMatchObject({ allowed: false, ruleTriggered: 'INVALID_KEY_EXPIRY' });
  });
});

describe('evaluateKeySpendPolicy: payee allowlist and key kind', () => {
  it('matches allowlisted payees case-insensitively and trims the payee', () => {
    expect(check({ payee: '  campus cafe  ' }).allowed).toBe(true);
    expect(check({ payee: "MIA'S BAKERY" }).allowed).toBe(true);
  });

  it('refuses a payee that is not on the allowlist for an allowance key', () => {
    const denied = check({ payee: 'Quick Mart' });
    expect(denied).toMatchObject({ allowed: false, ruleTriggered: 'PAYEE_NOT_ALLOWED' });
    expect(denied.reason).toContain('"Quick Mart"');
  });

  it('skips the allowlist when restrictToAllowlist is off or the list is empty', () => {
    expect(check({ rules: { ...DEFAULT_RULES, restrictToAllowlist: false }, payee: 'Quick Mart' }).allowed).toBe(true);
    expect(check({ rules: { ...DEFAULT_RULES, allowedPayees: [] }, payee: 'Quick Mart' }).allowed).toBe(true);
  });

  it('lets an agent key (server-side kind) pay a non-allowlisted provider but keeps its caps', () => {
    expect(check({ key: agentKey(), amountUsd: 1, payee: 'Research API' }).allowed).toBe(true);
    expect(check({ key: agentKey(), amountUsd: 5, payee: 'Research API' })).toMatchObject({
      allowed: false,
      ruleTriggered: 'KEY_TAP_LIMIT',
    });
    expect(check({ key: agentKey({ frozen: true }), amountUsd: 1, payee: 'Research API' })).toMatchObject({
      allowed: false,
      ruleTriggered: 'KEY_FROZEN',
    });
  });
});

describe('evaluateKeySpendPolicy: invalid input is refused, never allowed', () => {
  it.each([Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, -5, 0])(
    'refuses an invalid amount: %s',
    (amountUsd) => {
      expect(check({ amountUsd })).toMatchObject({ allowed: false, ruleTriggered: 'INVALID_AMOUNT' });
    },
  );

  it.each([Number.NaN, Number.POSITIVE_INFINITY, -1])(
    'refuses an invalid global cap: %s',
    (value) => {
      expect(
        check({ rules: { ...DEFAULT_RULES, globalMaxPerTapUsd: value } }),
      ).toMatchObject({ allowed: false, ruleTriggered: 'INVALID_POLICY_INPUT' });
    },
  );

  it.each([Number.NaN, Number.NEGATIVE_INFINITY, -0.5, Number.POSITIVE_INFINITY])(
    'refuses an invalid key numeric field: %s',
    (value) => {
      expect(check({ key: samKey({ maxPerTapUsd: value }) })).toMatchObject({
        allowed: false,
        ruleTriggered: 'INVALID_POLICY_INPUT',
      });
      expect(check({ key: samKey({ spentInPeriodUsd: value }) })).toMatchObject({
        allowed: false,
        ruleTriggered: 'INVALID_POLICY_INPUT',
      });
      expect(check({ key: samKey({ periodLimitUsd: value }) })).toMatchObject({
        allowed: false,
        ruleTriggered: 'INVALID_POLICY_INPUT',
      });
    },
  );

  it('treats a NaN or negative owner balance as not allowed', () => {
    for (const value of [Number.NaN, Number.NEGATIVE_INFINITY, -1, Number.POSITIVE_INFINITY]) {
      expect(check({ ownerBalanceUsd: value }).allowed).toBe(false);
    }
  });

  it('has a human label for every rule code used above', () => {
    for (const code of [
      'INVALID_AMOUNT',
      'INVALID_POLICY_INPUT',
      'PANIC_FREEZE',
      'KEY_FROZEN',
      'INVALID_KEY_EXPIRY',
      'KEY_EXPIRED',
      'GLOBAL_TAP_LIMIT',
      'KEY_TAP_LIMIT',
      'PERIOD_LIMIT',
      'PAYEE_NOT_ALLOWED',
      'INSUFFICIENT_CHANNEL_BALANCE',
    ]) {
      expect(RULE_LABELS[code]).toBeTruthy();
    }
  });
});
