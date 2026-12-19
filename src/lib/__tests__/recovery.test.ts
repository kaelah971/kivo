import { describe, expect, it } from 'vitest';
import {
  backupCode,
  backupFileText,
  backupFilename,
  createEncryptedBackup,
  decryptBackup,
  entropyToMnemonic,
  generateRecoveryPhrase,
  isValidRecoveryPhrase,
  parseBackupText,
  summarizeBackupData,
  validateRecoveryPhrase,
  BACKUP_CODE_PREFIX,
  BACKUP_KDF_ITERATIONS,
  RECOVERY_WORD_COUNT,
} from '@/lib/recovery';

/** Official BIP39 test vector: 16 bytes of zero entropy. */
const VECTOR_ZERO = 'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about';
/** Another valid BIP39 vector (entropy 7f7f...7f). */
const VECTOR_OTHER = 'legal winner thank year wave sausage worth useful legal winner thank yellow';

const WALLET = {
  balanceUsd: 25,
  currency: 'USD',
  ownerName: 'Amara',
  address: '0x' + 'ab'.repeat(32),
  createdAt: '2026-12-18T00:00:00.000Z',
  mode: 'wallet',
  keys: [{ id: 'key_sam' }],
  txs: [{ id: 'tx_1' }],
  rules: { globalMaxPerTapUsd: 50 },
};

describe('BIP39 recovery phrase', () => {
  it('derives the official zero-entropy vector', () => {
    const phrase = entropyToMnemonic(new Uint8Array(16));
    expect(phrase).toBe(VECTOR_ZERO);
    expect(isValidRecoveryPhrase(phrase)).toBe(true);
  });

  it('generates 12-word valid phrases that differ between calls', () => {
    const a = generateRecoveryPhrase();
    const b = generateRecoveryPhrase();
    expect(a.split(' ')).toHaveLength(RECOVERY_WORD_COUNT);
    expect(isValidRecoveryPhrase(a)).toBe(true);
    expect(isValidRecoveryPhrase(b)).toBe(true);
    expect(a).not.toBe(b);
  });

  it('normalizes whitespace and case before validating', () => {
    const check = validateRecoveryPhrase(`  ${VECTOR_ZERO.toUpperCase().replace(/ /g, '   ')}  `);
    expect(check.ok).toBe(true);
    expect(check.words).toHaveLength(12);
    expect(check.normalized).toBe(VECTOR_ZERO);
  });

  it('rejects a wrong checksum, an unknown word and a wrong word count', () => {
    const badChecksum = VECTOR_ZERO.replace(/about$/, 'abandon');
    expect(validateRecoveryPhrase(badChecksum).ok).toBe(false);
    expect(isValidRecoveryPhrase(badChecksum)).toBe(false);
    expect(validateRecoveryPhrase(VECTOR_ZERO.replace(/about$/, 'notaword')).ok).toBe(false);
    expect(validateRecoveryPhrase('abandon abandon abandon').ok).toBe(false);
    expect(validateRecoveryPhrase('').ok).toBe(false);
  });
});

describe('encrypted backup envelope', () => {
  it('round-trips wallet data through createEncryptedBackup and decryptBackup', async () => {
    const envelope = await createEncryptedBackup(VECTOR_ZERO, WALLET);
    expect(envelope.format).toBe('kivo-backup');
    expect(envelope.v).toBe(1);
    expect(envelope.kdf).toBe('PBKDF2-SHA256');
    expect(envelope.iterations).toBe(BACKUP_KDF_ITERATIONS);
    expect(envelope.cipher).toBe('AES-256-GCM');
    expect(envelope.hint).toMatchObject({ ownerName: 'Amara', address: WALLET.address });
    expect(envelope.ciphertext).not.toContain('Amara');
    const plain = await decryptBackup(envelope, VECTOR_ZERO);
    expect(plain).toEqual(WALLET);
  });

  it('decrypts a backup parsed from its file text and from its backup code', async () => {
    const envelope = await createEncryptedBackup(VECTOR_ZERO, WALLET);
    const fromFile = parseBackupText(backupFileText(envelope));
    const fromCode = parseBackupText(backupCode(envelope));
    expect(fromCode).toEqual(fromFile);
    expect(await decryptBackup(fromCode, VECTOR_ZERO)).toEqual(WALLET);
    expect(backupCode(envelope).startsWith(BACKUP_CODE_PREFIX)).toBe(true);
  });

  it('rejects a different valid recovery phrase', async () => {
    const envelope = await createEncryptedBackup(VECTOR_ZERO, WALLET);
    await expect(decryptBackup(envelope, VECTOR_OTHER)).rejects.toThrow(/open this backup/i);
  });

  it('rejects a tampered ciphertext or tampered salt', async () => {
    const envelope = await createEncryptedBackup(VECTOR_ZERO, WALLET);
    const tamperedCipher = { ...envelope, ciphertext: (envelope.ciphertext[0] === 'A' ? 'B' : 'A') + envelope.ciphertext.slice(1) };
    await expect(decryptBackup(tamperedCipher, VECTOR_ZERO)).rejects.toThrow(/open this backup/i);
    const tamperedSalt = { ...envelope, salt: Buffer.from('different-salt-bytes').toString('base64') };
    await expect(decryptBackup(tamperedSalt, VECTOR_ZERO)).rejects.toThrow(/open this backup/i);
  });

  it('rejects an invalid phrase before attempting decryption', async () => {
    const envelope = await createEncryptedBackup(VECTOR_ZERO, WALLET);
    await expect(decryptBackup(envelope, 'not a valid phrase')).rejects.toThrow(/12 words|not valid/i);
    await expect(createEncryptedBackup('not a valid phrase', WALLET)).rejects.toThrow(/12 words|not valid/i);
  });

  it('builds a safe backup filename from the owner name', () => {
    expect(backupFilename('Amara')).toBe('kivo-backup-amara.kivo.txt');
    expect(backupFilename('  Tolu  O.  ')).toBe('kivo-backup-tolu-o.kivo.txt');
    expect(backupFilename('!!!')).toBe('kivo-backup-wallet.kivo.txt');
  });

  it('summarizes decrypted wallet data for the restore preview', async () => {
    const envelope = await createEncryptedBackup(VECTOR_ZERO, WALLET);
    const plain = await decryptBackup(envelope, VECTOR_ZERO);
    expect(summarizeBackupData(plain)).toEqual({
      ownerName: 'Amara',
      address: WALLET.address,
      balanceUsd: 25,
      currency: 'USD',
      keysCount: 1,
      txsCount: 1,
      createdAt: '2026-12-18T00:00:00.000Z',
      standalone: false,
    });
    expect(summarizeBackupData({ balanceUsd: 'x' })).toBeNull();
    expect(summarizeBackupData(null)).toBeNull();
  });
});
