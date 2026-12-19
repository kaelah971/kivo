/**
 * Kivo recovery phrase + encrypted backup.
 *
 * - 12-word BIP39 recovery phrase (official English wordlist, 128-bit entropy + checksum).
 * - The phrase never leaves this device: it is used as the passphrase for PBKDF2-SHA256
 *   (210,000 iterations, random 16-byte salt) which derives an AES-256-GCM key that encrypts
 *   the whole wallet ledger into a portable backup envelope.
 * - Restoring on a new device needs the phrase AND the encrypted backup file (or backup code).
 *   The phrase decrypts the file locally in the browser; neither the phrase nor the backup
 *   file is sent to Kivo. There is no backend database or account recovery.
 */
import { BIP39_WORDLIST, BIP39_WORD_INDEX } from './bip39-wordlist';

export const RECOVERY_WORD_COUNT = 12;
export const BACKUP_FORMAT = 'kivo-backup';
export const BACKUP_VERSION = 1;
export const BACKUP_CODE_PREFIX = 'KIVO-BACKUP-1.';
export const BACKUP_KDF_ITERATIONS = 210000;
export const BACKUP_FILE_EXTENSION = '.kivo.txt';
const BACKUP_AAD = 'kivo-backup-v1';

export interface KivoBackupEnvelope {
  format: typeof BACKUP_FORMAT;
  v: typeof BACKUP_VERSION;
  kdf: 'PBKDF2-SHA256';
  iterations: number;
  salt: string;
  iv: string;
  cipher: 'AES-256-GCM';
  createdAt: string;
  hint: {
    ownerName: string;
    address: string;
    createdAt: string;
  };
  ciphertext: string;
}

export interface BackupSummary {
  ownerName: string;
  address: string;
  balanceUsd: number;
  currency: string;
  keysCount: number;
  txsCount: number;
  createdAt: string;
  standalone: boolean;
}

export interface PhraseCheck {
  ok: boolean;
  words: string[];
  normalized: string;
  error?: string;
}

/* ------------------------------------------------------------------ */
/* Sync SHA-256 (only used for the BIP39 checksum)                     */
/* ------------------------------------------------------------------ */

const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function rotr(x: number, n: number): number {
  return (x >>> n) | (x << (32 - n));
}

function sha256(message: Uint8Array): Uint8Array {
  const h = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);
  const len = message.length;
  const bitLenHi = Math.floor((len * 8) / 0x100000000);
  const bitLenLo = (len * 8) >>> 0;
  const padded = new Uint8Array((((len + 9 + 63) >> 6) << 6));
  padded.set(message);
  padded[len] = 0x80;
  const dv = new DataView(padded.buffer);
  dv.setUint32(padded.length - 8, bitLenHi, false);
  dv.setUint32(padded.length - 4, bitLenLo, false);
  const w = new Uint32Array(64);
  for (let off = 0; off < padded.length; off += 64) {
    for (let i = 0; i < 16; i += 1) w[i] = dv.getUint32(off + i * 4, false);
    for (let i = 16; i < 64; i += 1) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 64; i += 1) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (hh + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) >>> 0;
      hh = g; g = f; f = e; e = (d + t1) >>> 0;
      d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    h[0] = (h[0] + a) >>> 0; h[1] = (h[1] + b) >>> 0; h[2] = (h[2] + c) >>> 0; h[3] = (h[3] + d) >>> 0;
    h[4] = (h[4] + e) >>> 0; h[5] = (h[5] + f) >>> 0; h[6] = (h[6] + g) >>> 0; h[7] = (h[7] + hh) >>> 0;
  }
  const out = new Uint8Array(32);
  const odv = new DataView(out.buffer);
  for (let i = 0; i < 8; i += 1) odv.setUint32(i * 4, h[i], false);
  return out;
}

/* ------------------------------------------------------------------ */
/* BIP39 recovery phrase                                               */
/* ------------------------------------------------------------------ */

export function normalizePhrase(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .join(' ');
}

export function phraseWords(input: string): string[] {
  const norm = normalizePhrase(input);
  return norm ? norm.split(' ') : [];
}

/** 128-bit entropy → 12-word BIP39 mnemonic (entropy + 4-bit SHA-256 checksum). */
export function entropyToMnemonic(entropy: Uint8Array): string {
  if (entropy.length !== 16) throw new Error('Recovery phrases use 16 bytes of entropy.');
  const hash = sha256(entropy);
  let bits = '';
  for (const byte of entropy) bits += byte.toString(2).padStart(8, '0');
  bits += (hash[0] >> 4).toString(2).padStart(4, '0');
  const words: string[] = [];
  for (let i = 0; i < RECOVERY_WORD_COUNT; i += 1) {
    const index = parseInt(bits.slice(i * 11, i * 11 + 11), 2);
    words.push(BIP39_WORDLIST[index]);
  }
  return words.join(' ');
}

export function generateRecoveryPhrase(): string {
  const entropy = new Uint8Array(16);
  crypto.getRandomValues(entropy);
  const phrase = entropyToMnemonic(entropy);
  // Guard against an impossible (but catastrophic) RNG failure.
  if (!validateRecoveryPhrase(phrase).ok) throw new Error('Could not generate a recovery phrase.');
  return phrase;
}

/** Validate word count, wordlist membership and the BIP39 checksum. Synchronous. */
export function validateRecoveryPhrase(input: string): PhraseCheck {
  const words = phraseWords(input);
  const normalized = words.join(' ');
  if (words.length === 0) {
    return { ok: false, words, normalized, error: 'Enter your 12-word recovery phrase.' };
  }
  if (words.length !== RECOVERY_WORD_COUNT) {
    return {
      ok: false,
      words,
      normalized,
      error: `A recovery phrase has 12 words. You entered ${words.length}.`,
    };
  }
  const indices: number[] = [];
  for (let i = 0; i < words.length; i += 1) {
    const idx = BIP39_WORD_INDEX.get(words[i]);
    if (idx === undefined) {
      return {
        ok: false,
        words,
        normalized,
        error: `Word ${i + 1} (“${words[i].slice(0, 24)}”) isn’t in the recovery word list. Check the spelling.`,
      };
    }
    indices.push(idx);
  }
  let bits = '';
  for (const idx of indices) bits += idx.toString(2).padStart(11, '0');
  const entropy = new Uint8Array(16);
  for (let i = 0; i < 16; i += 1) entropy[i] = parseInt(bits.slice(i * 8, i * 8 + 8), 2);
  const expected = sha256(entropy)[0] >> 4;
  const actual = parseInt(bits.slice(128, 132), 2);
  if (expected !== actual) {
    return {
      ok: false,
      words,
      normalized,
      error: 'That phrase doesn’t pass its checksum. Check the word order and spelling.',
    };
  }
  return { ok: true, words, normalized };
}

export function isValidRecoveryPhrase(input: string): boolean {
  return validateRecoveryPhrase(input).ok;
}

/** Quick structural check for stored phrases (12 real BIP39 words, valid checksum). */
export function sanitizeStoredPhrase(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const check = validateRecoveryPhrase(raw);
  return check.ok ? check.normalized : null;
}

/* ------------------------------------------------------------------ */
/* AES-256-GCM encrypted backup                                        */
/* ------------------------------------------------------------------ */

const ENC = new TextEncoder();
const DEC = new TextDecoder();

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

function toB64(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i += 1) s += String.fromCharCode(bytes[i]);
  return btoa(s);
}

function fromB64(value: string): Uint8Array {
  const s = atob(value);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i += 1) out[i] = s.charCodeAt(i);
  return out;
}

function toB64Url(bytes: Uint8Array): string {
  return toB64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromB64Url(value: string): Uint8Array {
  const s = value.replace(/-/g, '+').replace(/_/g, '/');
  return fromB64(s + '='.repeat((4 - (s.length % 4)) % 4));
}

function webCrypto(): Crypto {
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    throw new Error('This browser can’t encrypt backups (Web Crypto is unavailable). Use a secure https or localhost page.');
  }
  return crypto;
}

async function deriveBackupKey(
  phrase: string,
  salt: Uint8Array,
  iterations: number,
): Promise<CryptoKey> {
  const subtle = webCrypto().subtle;
  const base = await subtle.importKey(
    'raw',
    toArrayBuffer(ENC.encode(normalizePhrase(phrase))),
    'PBKDF2',
    false,
    ['deriveKey'],
  );
  return subtle.deriveKey(
    { name: 'PBKDF2', salt: toArrayBuffer(salt), iterations, hash: 'SHA-256' },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

export async function createEncryptedBackup(
  phrase: string,
  walletData: unknown,
): Promise<KivoBackupEnvelope> {
  if (!isValidRecoveryPhrase(phrase)) throw new Error('The recovery phrase is not valid.');
  const subtle = webCrypto().subtle;
  const salt = new Uint8Array(16);
  const iv = new Uint8Array(12);
  crypto.getRandomValues(salt);
  crypto.getRandomValues(iv);
  const key = await deriveBackupKey(phrase, salt, BACKUP_KDF_ITERATIONS);
  const plaintext = ENC.encode(JSON.stringify(walletData));
  const cipher = await subtle.encrypt(
    { name: 'AES-GCM', iv: toArrayBuffer(iv), additionalData: toArrayBuffer(ENC.encode(BACKUP_AAD)) },
    key,
    toArrayBuffer(plaintext),
  );
  const data = walletData as { ownerName?: unknown; address?: unknown; createdAt?: unknown };
  return {
    format: BACKUP_FORMAT,
    v: BACKUP_VERSION,
    kdf: 'PBKDF2-SHA256',
    iterations: BACKUP_KDF_ITERATIONS,
    salt: toB64(salt),
    iv: toB64(iv),
    cipher: 'AES-256-GCM',
    createdAt: new Date().toISOString(),
    hint: {
      ownerName: typeof data?.ownerName === 'string' ? data.ownerName : 'Kivo wallet',
      address: typeof data?.address === 'string' ? data.address : '',
      createdAt: typeof data?.createdAt === 'string' ? data.createdAt : '',
    },
    ciphertext: toB64(new Uint8Array(cipher)),
  };
}

/** Human-downloadable backup file text (pretty JSON envelope). */
export function backupFileText(envelope: KivoBackupEnvelope): string {
  return JSON.stringify(envelope, null, 2) + '\n';
}

/** Compact single-line backup code that can be pasted instead of a file. */
export function backupCode(envelope: KivoBackupEnvelope): string {
  return BACKUP_CODE_PREFIX + toB64Url(ENC.encode(JSON.stringify(envelope)));
}

export function backupFilename(ownerName: string): string {
  const slug = ownerName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 24);
  return `kivo-backup-${slug || 'wallet'}${BACKUP_FILE_EXTENSION}`;
}

/** Parse a backup file's text or a backup code into a validated envelope. */
export function parseBackupText(input: string): KivoBackupEnvelope {
  const raw = input.trim();
  if (!raw) throw new Error('Add your backup file or backup code first.');
  let json: unknown;
  try {
    if (raw.startsWith(BACKUP_CODE_PREFIX)) {
      json = JSON.parse(DEC.decode(fromB64Url(raw.slice(BACKUP_CODE_PREFIX.length))));
    } else {
      const brace = raw.indexOf('{');
      if (brace < 0) throw new Error('format');
      json = JSON.parse(raw.slice(brace));
    }
  } catch {
    throw new Error('That’s not a Kivo backup file or backup code.');
  }
  if (!json || typeof json !== 'object') throw new Error('That’s not a Kivo backup file or backup code.');
  const env = json as Partial<KivoBackupEnvelope>;
  if (env.format !== BACKUP_FORMAT || env.v !== BACKUP_VERSION) {
    throw new Error('This backup was made by a different Kivo version.');
  }
  if (env.kdf !== 'PBKDF2-SHA256' || env.cipher !== 'AES-256-GCM') {
    throw new Error('This backup uses an unsupported format.');
  }
  if (
    typeof env.iterations !== 'number' ||
    !Number.isFinite(env.iterations) ||
    env.iterations < 10000 ||
    env.iterations > 2000000 ||
    typeof env.salt !== 'string' ||
    !env.salt ||
    typeof env.iv !== 'string' ||
    !env.iv ||
    typeof env.ciphertext !== 'string' ||
    !env.ciphertext
  ) {
    throw new Error('This backup file is incomplete or damaged.');
  }
  const hint = (env.hint && typeof env.hint === 'object' ? env.hint : {}) as Partial<KivoBackupEnvelope['hint']>;
  return {
    format: BACKUP_FORMAT,
    v: BACKUP_VERSION,
    kdf: 'PBKDF2-SHA256',
    iterations: env.iterations,
    salt: env.salt,
    iv: env.iv,
    cipher: 'AES-256-GCM',
    createdAt: typeof env.createdAt === 'string' ? env.createdAt : '',
    hint: {
      ownerName: typeof hint.ownerName === 'string' ? hint.ownerName.slice(0, 40) : 'Kivo wallet',
      address: typeof hint.address === 'string' ? hint.address : '',
      createdAt: typeof hint.createdAt === 'string' ? hint.createdAt : '',
    },
    ciphertext: env.ciphertext,
  };
}

/** Decrypt a backup envelope with the recovery phrase. Throws a friendly error on mismatch. */
export async function decryptBackup(envelope: KivoBackupEnvelope, phrase: string): Promise<unknown> {
  const check = validateRecoveryPhrase(phrase);
  if (!check.ok) throw new Error(check.error ?? 'That recovery phrase is not valid.');
  let key: CryptoKey;
  try {
    key = await deriveBackupKey(check.normalized, fromB64(envelope.salt), envelope.iterations);
  } catch {
    throw new Error('This browser couldn’t prepare the decryption key.');
  }
  try {
    const plain = await webCrypto().subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: toArrayBuffer(fromB64(envelope.iv)),
        additionalData: toArrayBuffer(ENC.encode(BACKUP_AAD)),
      },
      key,
      toArrayBuffer(fromB64(envelope.ciphertext)),
    );
    return JSON.parse(DEC.decode(new Uint8Array(plain)));
  } catch {
    throw new Error('That recovery phrase doesn’t open this backup. Check you’re using the phrase from when you saved the file.');
  }
}

/** Loose structural check of decrypted wallet data for the restore preview. */
export function summarizeBackupData(raw: unknown): BackupSummary | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.balanceUsd !== 'number' || !Number.isFinite(r.balanceUsd)) return null;
  if (!Array.isArray(r.keys) || !Array.isArray(r.txs)) return null;
  if (typeof r.address !== 'string' || r.address.length < 20) return null;
  if (r.mode !== undefined && r.mode !== 'wallet') return null;
  return {
    ownerName: typeof r.ownerName === 'string' && r.ownerName.trim() ? r.ownerName.trim().slice(0, 40) : 'Kivo Owner',
    address: r.address,
    balanceUsd: Math.max(0, Math.round(r.balanceUsd * 100) / 100),
    currency: typeof r.currency === 'string' ? r.currency : 'USD',
    keysCount: r.keys.length,
    txsCount: r.txs.length,
    createdAt: typeof r.createdAt === 'string' ? r.createdAt : '',
    standalone: Boolean(r.standalone),
  };
}
