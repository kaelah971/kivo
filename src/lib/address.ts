/**
 * Fiber wallet addresses (test format).
 *
 * Format: a 33-byte compressed secp256k1-style public key as hex — `0x02…` or
 * `0x03…` (66 hex chars), shown short like `0x9C71…525c`. Fiber nodes are
 * identified by such public keys (and settle on CKB), so this is the native
 * Fiber-style account format.
 *
 * HONEST STATUS: these are generated test addresses for each Kivo wallet /
 * shop. They are not yet backed by per-user Fiber nodes/channels or spendable
 * private keys in this hackathon build; live payments route through Kivo's
 * local Fiber nodes. Real per-user Fiber nodes/channels are coming soon.
 */

export function generateFiberAddress(): string {
  const bytes = new Uint8Array(33);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  }
  // Compressed public key prefix: 0x02 (even y) or 0x03 (odd y).
  bytes[0] = (bytes[0] & 1) === 0 ? 0x02 : 0x03;
  let hex = '0x';
  for (let i = 0; i < bytes.length; i += 1) hex += bytes[i].toString(16).padStart(2, '0');
  return hex;
}

export function isValidFiberAddress(value: unknown): value is string {
  return typeof value === 'string' && /^0x0[23][0-9a-fA-F]{64}$/.test(value);
}

/** `0x9C71…525c` style short address (first 6 chars + last 4). */
export function shortAddress(address: string): string {
  if (!address) return '';
  if (address.length <= 12) return address;
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

export function memberSinceLabel(createdAt: string): string {
  const d = new Date(createdAt);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}
