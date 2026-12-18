import type { SpendingKey, WalletRules } from './fiber/types';

/**
 * Household invites — share an allowance key with a family member.
 *
 * The invite token carries only the public key configuration (caps, expiry,
 * allowlist) and the owner's display name — never a private key or the
 * owner's balance. On the same browser it opens the shared-ledger dependent
 * profile; on another device it boots a scoped allowance wallet.
 */

export interface InviteRulesSnapshot {
  globalMaxPerTapUsd: number;
  defaultWeeklyAllowanceUsd: number;
  requirePasskeyAboveUsd: number;
  panicFreezeAll: boolean;
  restrictToAllowlist: boolean;
  allowedPayees: string[];
}

export interface InvitePayload {
  v: 1;
  ownerName: string;
  key: SpendingKey;
  rules: InviteRulesSnapshot;
  issuedAt: string;
}

function b64urlEncode(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  bytes.forEach((b) => {
    bin += String.fromCharCode(b);
  });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function b64urlDecode(token: string): string {
  const padded = token.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((token.length + 3) % 4);
  const bin = atob(padded);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export function buildInvitePayload(params: {
  ownerName: string;
  key: SpendingKey;
  rules: WalletRules;
}): InvitePayload {
  const { ownerName, key, rules } = params;
  return {
    v: 1,
    ownerName: ownerName.trim() || 'Kivo Owner',
    key: {
      ...key,
      kind: 'allowance',
      spentInPeriodUsd: 0,
      frozen: false,
    },
    rules: {
      globalMaxPerTapUsd: rules.globalMaxPerTapUsd,
      defaultWeeklyAllowanceUsd: rules.defaultWeeklyAllowanceUsd,
      requirePasskeyAboveUsd: rules.requirePasskeyAboveUsd,
      panicFreezeAll: false,
      restrictToAllowlist: rules.restrictToAllowlist,
      allowedPayees: [...rules.allowedPayees],
    },
    issuedAt: new Date().toISOString(),
  };
}

export function encodeInvite(payload: InvitePayload): string {
  return b64urlEncode(JSON.stringify(payload));
}

export function buildInviteLink(payload: InvitePayload, origin?: string): string {
  const base = (
    origin ??
    (typeof window !== 'undefined' ? window.location.origin : 'https://kivo-ashen.vercel.app')
  ).replace(/\/+$/, '');
  return `${base}/join?i=${encodeInvite(payload)}`;
}

export function decodeInviteToken(token: string): InvitePayload | null {
  try {
    const raw = b64urlDecode(token.trim());
    const obj = JSON.parse(raw) as Partial<InvitePayload> | null;
    if (!obj || obj.v !== 1 || typeof obj.ownerName !== 'string' || !obj.key || !obj.rules) {
      return null;
    }
    const k = obj.key as Partial<SpendingKey>;
    if (
      typeof k.id !== 'string' ||
      typeof k.label !== 'string' ||
      typeof k.keyFingerprint !== 'string' ||
      typeof k.periodLimitUsd !== 'number' ||
      typeof k.maxPerTapUsd !== 'number' ||
      typeof k.expiresAt !== 'string' ||
      k.kind !== 'allowance' ||
      (k.period !== 'daily' && k.period !== 'weekly')
    ) {
      return null;
    }
    const r = obj.rules as Partial<InviteRulesSnapshot>;
    if (
      typeof r.globalMaxPerTapUsd !== 'number' ||
      typeof r.restrictToAllowlist !== 'boolean' ||
      !Array.isArray(r.allowedPayees)
    ) {
      return null;
    }
    const rules: InviteRulesSnapshot = {
      globalMaxPerTapUsd: Number.isFinite(r.globalMaxPerTapUsd) ? r.globalMaxPerTapUsd : 50,
      defaultWeeklyAllowanceUsd:
        typeof r.defaultWeeklyAllowanceUsd === 'number' && Number.isFinite(r.defaultWeeklyAllowanceUsd)
          ? r.defaultWeeklyAllowanceUsd
          : 30,
      requirePasskeyAboveUsd:
        typeof r.requirePasskeyAboveUsd === 'number' && Number.isFinite(r.requirePasskeyAboveUsd)
          ? r.requirePasskeyAboveUsd
          : 25,
      panicFreezeAll: false,
      restrictToAllowlist: Boolean(r.restrictToAllowlist),
      allowedPayees: r.allowedPayees
        .filter((p): p is string => typeof p === 'string')
        .map((p) => p.trim().slice(0, 40))
        .filter(Boolean)
        .slice(0, 24),
    };
    const key: SpendingKey = {
      id: k.id,
      kind: 'allowance',
      label: k.label.slice(0, 60),
      period: k.period,
      periodLimitUsd: Math.min(500, Math.max(0.5, k.periodLimitUsd)),
      spentInPeriodUsd: 0,
      maxPerTapUsd: Math.min(500, Math.max(0.25, k.maxPerTapUsd)),
      expiresAt: k.expiresAt,
      frozen: false,
      keyFingerprint: k.keyFingerprint,
      createdAt: typeof k.createdAt === 'string' ? k.createdAt : new Date().toISOString(),
    };
    return {
      v: 1,
      ownerName: obj.ownerName.slice(0, 60),
      key,
      rules,
      issuedAt: typeof obj.issuedAt === 'string' ? obj.issuedAt : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}
