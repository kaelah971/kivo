import { createCipheriv, createDecipheriv, createHash, randomBytes, timingSafeEqual } from 'crypto';
import type { SpendingKey, WalletRules } from '@/lib/fiber/types';

/**
 * Server-side policy session.
 *
 * The Policy Layer must never trust limits, expiry, freeze state, allowlist,
 * spent totals, balance or key kind from a payment request. Those live in an
 * opaque, AEAD-encrypted HttpOnly cookie issued by /api/wallet/session and
 * re-issued after every settled payment. The client can read none of it and
 * cannot edit it without the server secret.
 */

export const SESSION_COOKIE = 'kivo_session';
export const SESSION_TTL_SECONDS = 12 * 60 * 60;
const SESSION_AAD = Buffer.from('kivo-session-v1', 'utf8');
/** Development-only fallback. Production refuses to issue or read sessions without KIVO_SESSION_SECRET. */
const DEV_FALLBACK_SECRET = 'kivo-local-dev-session-secret-not-for-production-0001';

export interface PolicySession {
  v: 1;
  walletId: string;
  ownerName: string;
  balanceUsd: number;
  rules: WalletRules;
  keys: SpendingKey[];
  /** True only when the session was opened or refreshed with the owner live token. */
  liveAuthorized: boolean;
  iat: number;
  exp: number;
}

export type SessionLoadResult =
  | { ok: true; session: PolicySession; secret: string }
  | { ok: false; code: 'SESSION_SECRET_MISSING' | 'SESSION_REQUIRED' };

/**
 * KIVO_SESSION_SECRET (32+ chars) is required in production. Without it the
 * session routes fail closed with 503 instead of using a hardcoded fallback.
 */
export function resolveSessionSecret(): string | null {
  const raw = process.env.KIVO_SESSION_SECRET?.trim() ?? '';
  if (raw.length >= 32) return raw;
  if (process.env.NODE_ENV === 'production') return null;
  return DEV_FALLBACK_SECRET;
}

function deriveKey(secret: string): Buffer {
  return createHash('sha256').update(`kivo-session-key-v1|${secret}`).digest();
}

export function sealSession(session: PolicySession, secret: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', deriveKey(secret), iv);
  cipher.setAAD(SESSION_AAD);
  const plaintext = Buffer.from(JSON.stringify(session), 'utf8');
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();
  return ['v1', iv.toString('base64url'), ciphertext.toString('base64url'), tag.toString('base64url')].join('.');
}

export function unsealSession(
  token: string,
  secret: string,
  nowSeconds = Math.floor(Date.now() / 1000),
): PolicySession | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 4 || parts[0] !== 'v1') return null;
    const iv = Buffer.from(parts[1], 'base64url');
    const ciphertext = Buffer.from(parts[2], 'base64url');
    const tag = Buffer.from(parts[3], 'base64url');
    if (iv.length !== 12 || tag.length !== 16) return null;
    const decipher = createDecipheriv('aes-256-gcm', deriveKey(secret), iv);
    decipher.setAAD(SESSION_AAD);
    decipher.setAuthTag(tag);
    const plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
    const parsed = JSON.parse(plaintext) as Partial<PolicySession>;
    if (!isPolicySession(parsed)) return null;
    if (parsed.exp <= nowSeconds) return null;
    return parsed;
  } catch {
    return null;
  }
}

function isPolicySession(value: unknown): value is PolicySession {
  if (!value || typeof value !== 'object') return false;
  const s = value as Partial<PolicySession>;
  return (
    s.v === 1 &&
    typeof s.walletId === 'string' &&
    typeof s.ownerName === 'string' &&
    typeof s.balanceUsd === 'number' &&
    Number.isFinite(s.balanceUsd) &&
    typeof s.liveAuthorized === 'boolean' &&
    typeof s.iat === 'number' &&
    Number.isFinite(s.iat) &&
    typeof s.exp === 'number' &&
    Number.isFinite(s.exp) &&
    !!s.rules &&
    typeof s.rules === 'object' &&
    Array.isArray(s.keys)
  );
}

export function readSessionToken(request: Request): string | null {
  const header = request.headers.get('cookie') ?? '';
  for (const part of header.split(';')) {
    const eq = part.indexOf('=');
    if (eq === -1) continue;
    if (part.slice(0, eq).trim() === SESSION_COOKIE) {
      const raw = part.slice(eq + 1).trim();
      try {
        return decodeURIComponent(raw);
      } catch {
        return raw;
      }
    }
  }
  return null;
}

export function buildSessionCookieHeader(
  token: string,
  options: { secure?: boolean; maxAge?: number } = {},
): string {
  const secure = options.secure ?? process.env.NODE_ENV === 'production';
  const maxAge = options.maxAge ?? SESSION_TTL_SECONDS;
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${
    secure ? '; Secure' : ''
  }`;
}

export function loadSessionFromRequest(
  request: Request,
  nowSeconds = Math.floor(Date.now() / 1000),
): SessionLoadResult {
  const secret = resolveSessionSecret();
  if (!secret) return { ok: false, code: 'SESSION_SECRET_MISSING' };
  const token = readSessionToken(request);
  if (!token) return { ok: false, code: 'SESSION_REQUIRED' };
  const session = unsealSession(token, secret, nowSeconds);
  if (!session) return { ok: false, code: 'SESSION_REQUIRED' };
  return { ok: true, session, secret };
}

export function clientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0]?.trim().slice(0, 64) || 'local';
  return request.headers.get('x-real-ip')?.trim().slice(0, 64) || 'local';
}

export function isLiveAuthConfigured(): boolean {
  return (process.env.KIVO_LIVE_API_TOKEN?.trim() ?? '').length > 0;
}

/** Constant-time comparison of a presented live token against KIVO_LIVE_API_TOKEN. */
export function isValidLiveToken(candidate: string | null | undefined): boolean {
  const expected = process.env.KIVO_LIVE_API_TOKEN?.trim() ?? '';
  if (!expected || !candidate) return false;
  const a = createHash('sha256').update(candidate).digest();
  const b = createHash('sha256').update(expected).digest();
  return timingSafeEqual(a, b);
}

export function liveTokenFromRequest(request: Request): string | null {
  return request.headers.get('x-kivo-live-token');
}
