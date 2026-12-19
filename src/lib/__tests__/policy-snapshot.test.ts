import { describe, expect, it } from 'vitest';
import {
  applySettledSpend,
  FORBIDDEN_POLICY_FIELDS,
  MAX_ALLOWLIST,
  MAX_KEYS,
  publicSession,
  RECIPIENT_MODE,
  sanitizePaymentIntent,
  sanitizePolicySnapshot,
} from '@/lib/policy-snapshot';
import { agentKey, DEFAULT_RULES, samKey, sessionFixture, snapshotFor } from '@/tests/helpers';

function snapshot(overrides: Record<string, unknown> = {}) {
  return { ...snapshotFor(sessionFixture()), ...overrides };
}

function keyInput(overrides: Record<string, unknown> = {}) {
  return { ...samKey({ id: 'key_new' }), ...overrides } as Record<string, unknown>;
}

describe('sanitizePaymentIntent: intent-only boundary', () => {
  it('accepts a minimal valid intent and rounds the amount to cents', () => {
    const res = sanitizePaymentIntent({ amountUsd: 1.505, payee: 'Campus Cafe' });
    expect(res).toEqual({ ok: true, value: { amountUsd: 1.51, payee: 'Campus Cafe' } });
  });

  it('trims payee and memo, keeps optional keyId', () => {
    const res = sanitizePaymentIntent({
      amountUsd: 2,
      payee: '  Campus Cafe  ',
      memo: '  Lunch  ',
      keyId: '  key_sam  ',
    });
    expect(res).toEqual({
      ok: true,
      value: { amountUsd: 2, payee: 'Campus Cafe', memo: 'Lunch', keyId: 'key_sam' },
    });
  });

  it('treats an empty keyId as an owner send and drops empty memo', () => {
    const res = sanitizePaymentIntent({ amountUsd: 2, payee: 'Ada', memo: '   ', keyId: '' });
    expect(res).toEqual({ ok: true, value: { amountUsd: 2, payee: 'Ada' } });
  });

  it.each([null, undefined, 'string', 42, [], [1, 2]])('rejects non-object bodies: %j', (body) => {
    const res = sanitizePaymentIntent(body);
    expect(res.ok).toBe(false);
  });

  it.each([...FORBIDDEN_POLICY_FIELDS])(
    'rejects a payment body that carries policy field %j with POLICY_STATE_NOT_ACCEPTED',
    (field) => {
      const res = sanitizePaymentIntent({ amountUsd: 1, payee: 'Campus Cafe', [field]: 'attacker' });
      expect(res).toMatchObject({ ok: false, code: 'POLICY_STATE_NOT_ACCEPTED', field });
    },
  );

  it.each([Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, -1, 0, 100000.01, '5', null, undefined])(
    'rejects invalid amount %s',
    (amountUsd) => {
      const res = sanitizePaymentIntent({ amountUsd, payee: 'Campus Cafe' });
      expect(res).toMatchObject({ ok: false, code: 'INVALID_AMOUNT' });
    },
  );

  it('accepts the maximum amount of 100000, rounds to cents, and refuses sub-cent dust', () => {
    expect(sanitizePaymentIntent({ amountUsd: 100000, payee: 'Ada' }).ok).toBe(true);
    expect(sanitizePaymentIntent({ amountUsd: 0.005, payee: 'Ada' })).toMatchObject({
      ok: true,
      value: { amountUsd: 0.01, payee: 'Ada' },
    });
    expect(sanitizePaymentIntent({ amountUsd: 0.001, payee: 'Ada' })).toMatchObject({
      ok: false,
      code: 'INVALID_AMOUNT',
    });
  });

  it.each([undefined, null, 42, '', '   ', 'x'.repeat(121)])('rejects invalid payee %j', (payee) => {
    const res = sanitizePaymentIntent({ amountUsd: 1, payee });
    expect(res).toMatchObject({ ok: false, code: 'INVALID_PAYEE' });
  });

  it.each([42, 'x'.repeat(161)])('rejects invalid memo %j', (memo) => {
    const res = sanitizePaymentIntent({ amountUsd: 1, payee: 'Campus Cafe', memo });
    expect(res).toMatchObject({ ok: false, code: 'INVALID_MEMO' });
  });

  it.each([42, 'k'.repeat(81)])('rejects invalid keyId %j', (keyId) => {
    const res = sanitizePaymentIntent({ amountUsd: 1, payee: 'Campus Cafe', keyId });
    expect(res).toMatchObject({ ok: false, code: 'INVALID_KEY_ID' });
  });
});

describe('sanitizePolicySnapshot: wallet snapshot validation', () => {
  it('accepts a valid snapshot and keeps its policy fields', () => {
    const res = sanitizePolicySnapshot(snapshot(), null);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value.walletId).toBe('wallet_test_0001');
      expect(res.value.ownerName).toBe('Test Owner');
      expect(res.value.balanceUsd).toBe(45);
      expect(res.value.rules).toEqual(DEFAULT_RULES);
      expect(res.value.keys).toHaveLength(1);
      expect(res.value.keys[0]).toMatchObject({ id: 'key_sam', spentInPeriodUsd: 1.5, maxPerTapUsd: 10 });
    }
  });

  it('rejects non-object snapshots', () => {
    expect(sanitizePolicySnapshot(null, null).ok).toBe(false);
    expect(sanitizePolicySnapshot([], null).ok).toBe(false);
    expect(sanitizePolicySnapshot('x', null).ok).toBe(false);
  });

  it('generates a walletId when none is supplied', () => {
    const res = sanitizePolicySnapshot({ ...snapshot(), walletId: undefined }, null);
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.value.walletId).toMatch(/^wallet_[0-9a-f]{16}$/);
  });

  it(`accepts ${MAX_ALLOWLIST} payees, dedupes them, and rejects ${MAX_ALLOWLIST + 1}`, () => {
    const payees = Array.from({ length: MAX_ALLOWLIST }, (_, i) => `Shop ${i + 1}`);
    const ok = sanitizePolicySnapshot(snapshot({ rules: { ...DEFAULT_RULES, allowedPayees: [...payees, 'shop 1', 'SHOP 2'] } }), null);
    expect(ok.ok).toBe(true);
    if (ok.ok) expect(ok.value.rules.allowedPayees).toHaveLength(MAX_ALLOWLIST);
    const tooMany = sanitizePolicySnapshot(
      snapshot({ rules: { ...DEFAULT_RULES, allowedPayees: [...payees, 'Shop 25'] } }),
      null,
    );
    expect(tooMany).toMatchObject({ ok: false, code: 'INVALID_POLICY_SNAPSHOT', field: 'rules.allowedPayees' });
  });

  it.each([42, 'Campus Cafe', [42], ['  '], ['x'.repeat(121)]])(
    'rejects invalid allowlist content %j',
    (allowedPayees) => {
      const res = sanitizePolicySnapshot(snapshot({ rules: { ...DEFAULT_RULES, allowedPayees } }), null);
      expect(res).toMatchObject({ ok: false, field: 'rules.allowedPayees' });
    },
  );

  it('rejects invalid or missing expiresAt with a field path', () => {
    for (const bad of ['not-a-date', '', 12345, undefined, '2026-13-45']) {
      const res = sanitizePolicySnapshot(snapshot({ keys: [keyInput({ expiresAt: bad })] }), null);
      expect(res).toMatchObject({ ok: false, field: 'keys[0].expiresAt' });
    }
  });

  it('rejects non-finite, negative or oversized balance', () => {
    for (const balanceUsd of [Number.NaN, -1, 2_000_000, '45', undefined]) {
      const res = sanitizePolicySnapshot(snapshot({ balanceUsd }), null);
      expect(res).toMatchObject({ ok: false, field: 'balanceUsd' });
    }
  });

  it('rejects bad rules: NaN limits, negative limits, wrong booleans', () => {
    expect(sanitizePolicySnapshot(snapshot({ rules: { ...DEFAULT_RULES, globalMaxPerTapUsd: Number.NaN } }), null))
      .toMatchObject({ ok: false, field: 'rules.globalMaxPerTapUsd' });
    expect(sanitizePolicySnapshot(snapshot({ rules: { ...DEFAULT_RULES, defaultWeeklyAllowanceUsd: -1 } }), null))
      .toMatchObject({ ok: false, field: 'rules.defaultWeeklyAllowanceUsd' });
    expect(sanitizePolicySnapshot(snapshot({ rules: { ...DEFAULT_RULES, requirePasskeyAboveUsd: Number.POSITIVE_INFINITY } }), null))
      .toMatchObject({ ok: false, field: 'rules.requirePasskeyAboveUsd' });
    expect(sanitizePolicySnapshot(snapshot({ rules: { ...DEFAULT_RULES, panicFreezeAll: 'yes' } }), null))
      .toMatchObject({ ok: false, field: 'rules.panicFreezeAll' });
    expect(sanitizePolicySnapshot(snapshot({ rules: { ...DEFAULT_RULES, restrictToAllowlist: 1 } }), null))
      .toMatchObject({ ok: false, field: 'rules.restrictToAllowlist' });
  });

  it('rejects bad key fields: kind, period, label, limit, frozen, spent, duplicates', () => {
    expect(sanitizePolicySnapshot(snapshot({ keys: [keyInput({ kind: 'admin' })] }), null))
      .toMatchObject({ ok: false, field: 'keys[0].kind' });
    expect(sanitizePolicySnapshot(snapshot({ keys: [keyInput({ period: 'monthly' })] }), null))
      .toMatchObject({ ok: false, field: 'keys[0].period' });
    expect(sanitizePolicySnapshot(snapshot({ keys: [keyInput({ label: '  ' })] }), null))
      .toMatchObject({ ok: false, field: 'keys[0].label' });
    expect(sanitizePolicySnapshot(snapshot({ keys: [keyInput({ periodLimitUsd: Number.NaN })] }), null))
      .toMatchObject({ ok: false, field: 'keys[0].periodLimitUsd' });
    expect(sanitizePolicySnapshot(snapshot({ keys: [keyInput({ maxPerTapUsd: -5 })] }), null))
      .toMatchObject({ ok: false, field: 'keys[0].maxPerTapUsd' });
    expect(sanitizePolicySnapshot(snapshot({ keys: [keyInput({ frozen: 'no' })] }), null))
      .toMatchObject({ ok: false, field: 'keys[0].frozen' });
    expect(sanitizePolicySnapshot(snapshot({ keys: [keyInput({ spentInPeriodUsd: -1 })] }), null))
      .toMatchObject({ ok: false, field: 'keys[0].spentInPeriodUsd' });
    expect(sanitizePolicySnapshot(snapshot({ keys: [samKey(), keyInput({ id: 'key_sam' })] }), null))
      .toMatchObject({ ok: false, field: 'keys[1].id' });
  });

  it(`rejects more than ${MAX_KEYS} keys`, () => {
    const keys = Array.from({ length: MAX_KEYS + 1 }, (_, i) => keyInput({ id: `key_${i}`, spentInPeriodUsd: undefined }));
    expect(sanitizePolicySnapshot(snapshot({ keys }), null)).toMatchObject({ ok: false, field: 'keys' });
  });

  it('preserves server-recorded spent totals for existing keys even when the client sends 0', () => {
    const existing = sessionFixture({ keys: [samKey({ spentInPeriodUsd: 1.5 })] });
    const res = sanitizePolicySnapshot(snapshot({ keys: [keyInput({ id: 'key_sam', spentInPeriodUsd: 0 })] }), existing);
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.value.keys[0].spentInPeriodUsd).toBe(1.5);
  });

  it('keeps client-provided spent for a brand-new key when it is valid', () => {
    const existing = sessionFixture();
    const res = sanitizePolicySnapshot(
      snapshot({ keys: [samKey(), keyInput({ id: 'key_new', spentInPeriodUsd: 7 })] }),
      existing,
    );
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.value.keys.find((k) => k.id === 'key_new')?.spentInPeriodUsd).toBe(7);
  });

  it('does not reuse spent totals or live authorization data from a different walletId', () => {
    const existing = sessionFixture({
      walletId: 'wallet_other',
      keys: [samKey({ spentInPeriodUsd: 1.5 })],
    });
    const res = sanitizePolicySnapshot(
      snapshot({ walletId: 'wallet_test_0001', keys: [keyInput({ id: 'key_sam', spentInPeriodUsd: 0 })] }),
      existing,
    );
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value.walletId).toBe('wallet_test_0001');
      expect(res.value.keys[0].spentInPeriodUsd).toBe(0);
    }
  });

  it('strips unknown extra fields from rules and keys', () => {
    const res = sanitizePolicySnapshot(
      snapshot({
        injected: 'ignored',
        rules: { ...DEFAULT_RULES, injected: true },
        keys: [{ ...keyInput(), injected: 'ignored', allowedPayees: ['Campus Cafe'] }],
      }),
      null,
    );
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value).not.toHaveProperty('injected');
      expect(res.value.rules).toHaveProperty('allowedPayees');
      expect(JSON.stringify(res.value)).not.toContain('injected');
      expect(res.value.keys[0].allowedPayees).toEqual(['Campus Cafe']);
    }
  });
});

describe('applySettledSpend and publicSession', () => {
  it('increments the key spent total and decrements the session balance on a settled spend', () => {
    const before = sessionFixture();
    const after = applySettledSpend(before, { keyId: 'key_sam', amountUsd: 1.5, now: new Date('2026-12-19T12:00:00Z') });
    expect(after.keys[0].spentInPeriodUsd).toBe(3);
    expect(after.balanceUsd).toBe(43.5);
    expect(after.exp).toBe(Math.floor(Date.parse('2026-12-19T12:00:00Z') / 1000) + 12 * 60 * 60);
    expect(before.keys[0].spentInPeriodUsd).toBe(1.5);
    expect(before.balanceUsd).toBe(45);
  });

  it('decrements only the balance for an owner send without keyId', () => {
    const after = applySettledSpend(sessionFixture(), { amountUsd: 2 });
    expect(after.balanceUsd).toBe(43);
    expect(after.keys[0].spentInPeriodUsd).toBe(1.5);
  });

  it('never lets a settled amount push balance or spend negative or NaN', () => {
    const under = applySettledSpend(sessionFixture({ balanceUsd: 1 }), { keyId: 'key_sam', amountUsd: 5 });
    expect(under.balanceUsd).toBe(0);
    expect(under.keys[0].spentInPeriodUsd).toBe(6.5);
    for (const amountUsd of [Number.NaN, Number.POSITIVE_INFINITY, -5]) {
      const after = applySettledSpend(sessionFixture(), { keyId: 'key_sam', amountUsd });
      expect(after.balanceUsd).toBe(45);
      expect(after.keys[0].spentInPeriodUsd).toBe(1.5);
    }
  });

  it('publicSession exposes the safe view without internal timestamps', () => {
    const pub = publicSession(sessionFixture({ liveAuthorized: true }));
    expect(Object.keys(pub).sort()).toEqual(
      ['balanceUsd', 'expiresAt', 'keys', 'liveAuthorized', 'ownerName', 'rules', 'walletId'].sort(),
    );
    expect(pub.liveAuthorized).toBe(true);
    expect(Number.isFinite(Date.parse(pub.expiresAt))).toBe(true);
  });

  it('names the single-configured-recipient routing mode', () => {
    expect(RECIPIENT_MODE).toBe('single_configured_demo_node');
  });

  it('accepts an agent key snapshot (kind comes from the validated session, not a pay request)', () => {
    const res = sanitizePolicySnapshot(snapshot({ keys: [samKey(), agentKey()] }), null);
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.value.keys.find((k) => k.id === 'key_agent')?.kind).toBe('agent');
  });
});
