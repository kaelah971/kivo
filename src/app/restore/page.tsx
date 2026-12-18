'use client';

import { useRef, useState, type ChangeEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  FileText,
  Fingerprint,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import KivoMark from '@/components/KivoMark';
import { useWallet } from '@/context/WalletContext';
import { memberSinceLabel, shortAddress } from '@/lib/address';
import { formatUsd } from '@/lib/currency';
import {
  decryptBackup,
  parseBackupText,
  summarizeBackupData,
  validateRecoveryPhrase,
  type BackupSummary,
  type KivoBackupEnvelope,
} from '@/lib/recovery';

export default function RestorePage() {
  const { hasRealWallet, restoreWalletFromBackup } = useWallet();
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);

  const [phraseInput, setPhraseInput] = useState('');
  const [codeInput, setCodeInput] = useState('');
  const [envelope, setEnvelope] = useState<KivoBackupEnvelope | null>(null);
  const [backupSource, setBackupSource] = useState<string | null>(null);
  const [backupError, setBackupError] = useState<string | null>(null);
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const [unlocking, setUnlocking] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const [decrypted, setDecrypted] = useState<{ data: unknown; summary: BackupSummary } | null>(null);

  const check = validateRecoveryPhrase(phraseInput);
  const wordCount = check.words.length;

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setBackupError(null);
    setUnlockError(null);
    try {
      const text = await file.text();
      const env = parseBackupText(text);
      setEnvelope(env);
      setBackupSource(file.name);
      setCodeInput('');
    } catch (error) {
      setEnvelope(null);
      setBackupSource(null);
      setBackupError(error instanceof Error ? error.message : 'Could not read that file.');
    }
  }

  function handleCodeChange(value: string) {
    setCodeInput(value);
    setBackupError(null);
    setUnlockError(null);
    const trimmed = value.trim();
    if (!trimmed) {
      if (backupSource === 'Backup code') {
        setEnvelope(null);
        setBackupSource(null);
      }
      return;
    }
    try {
      const env = parseBackupText(trimmed);
      setEnvelope(env);
      setBackupSource('Backup code');
      if (fileRef.current) fileRef.current.value = '';
    } catch (error) {
      if (backupSource === 'Backup code' || !backupSource) {
        setEnvelope(null);
        setBackupSource(null);
      }
      if (trimmed.length >= 20 && error instanceof Error) setBackupError(error.message);
    }
  }

  async function handleUnlock() {
    if (!check.ok || !envelope) return;
    setUnlockError(null);
    setUnlocking(true);
    try {
      const data = await decryptBackup(envelope, check.normalized);
      const summary = summarizeBackupData(data);
      if (!summary) throw new Error('That backup opened, but it doesn’t contain a Kivo wallet.');
      setDecrypted({ data, summary });
    } catch (error) {
      setUnlockError(error instanceof Error ? error.message : 'Could not open the backup.');
    } finally {
      setUnlocking(false);
    }
  }

  async function handleRestore() {
    if (!decrypted) return;
    setRestoreError(null);
    setRestoring(true);
    const res = await restoreWalletFromBackup({ data: decrypted.data, phrase: check.normalized });
    setRestoring(false);
    if (!res.ok) {
      setRestoreError(res.error ?? 'Could not restore the wallet.');
      return;
    }
    router.push('/');
  }

  function handleStartOver() {
    setDecrypted(null);
    setRestoreError(null);
  }

  return (
    <div className="animate-fade-up">
      <header className="mb-5 flex items-center justify-between gap-2">
        <Link
          href="/"
          aria-label="Kivo home"
          className="flex items-center gap-2.5 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/70"
        >
          <KivoMark className="h-9 w-9" />
          <span className="text-[22px] font-extrabold tracking-[-0.04em] text-cream">kivo</span>
        </Link>
        <span className="chip">
          <ShieldCheck className="h-3 w-3 text-butter-300" />
          Restore wallet
        </span>
      </header>

      <h1 className="text-[34px] font-extrabold leading-[1.03] tracking-[-0.045em] text-cream">
        Lose your phone,
        <br />
        <span className="text-butter-300">keep your wallet.</span>
      </h1>
      <p className="mt-3 text-[13px] leading-relaxed text-cream-dim">
        Enter the 12-word recovery phrase you wrote down, and load the encrypted backup file you
        saved from that wallet. Everything is unlocked right here on this device; nothing is sent
        anywhere.
      </p>

      {!decrypted ? (
        <>
          {/* 1. Recovery phrase */}
          <section className="card mt-5 p-4">
            <label htmlFor="restore-phrase" className="block text-[11px] font-bold uppercase tracking-[0.14em] text-cream-mute">
              1 · Recovery phrase
            </label>
            <textarea
              id="restore-phrase"
              value={phraseInput}
              onChange={(event) => {
                setPhraseInput(event.target.value);
                setUnlockError(null);
              }}
              rows={3}
              spellCheck={false}
              autoCapitalize="none"
              autoCorrect="off"
              placeholder="word1 word2 word3 … word12"
              aria-describedby="restore-phrase-hint"
              className="field mt-2 resize-none font-mono text-[13.5px] leading-relaxed"
            />
            <p
              id="restore-phrase-hint"
              className={
                wordCount === 0
                  ? 'mt-2 text-[11px] font-medium text-cream-mute'
                  : check.ok
                    ? 'mt-2 flex items-center gap-1.5 text-[11.5px] font-bold text-mint'
                    : wordCount === 12
                      ? 'mt-2 text-[11.5px] font-semibold leading-relaxed text-[#B91C1C]'
                      : 'mt-2 text-[11px] font-semibold text-cream-dim'
              }
            >
              {wordCount === 0 ? (
                '12 words, in order. Spaces or new lines are both fine.'
              ) : check.ok ? (
                <>
                  <Check className="h-3.5 w-3.5" /> Recovery phrase looks good.
                </>
              ) : wordCount === 12 ? (
                check.error
              ) : (
                `${wordCount} of 12 words`
              )}
            </p>
          </section>

          {/* 2. Encrypted backup */}
          <section className="card mt-4 p-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-cream-mute">
              2 · Encrypted backup
            </p>
            <label
              htmlFor="restore-file"
              className="mt-2 flex cursor-pointer items-center gap-3 rounded-2xl border border-dashed border-black/[0.16] bg-black/[0.025] px-3.5 py-3.5 transition-colors hover:bg-black/[0.045] focus-within:ring-2 focus-within:ring-butter/60"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-butter text-[#211905]">
                <FileText className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-extrabold text-cream">
                  {envelope && backupSource && backupSource !== 'Backup code'
                    ? 'Backup file loaded'
                    : 'Choose backup file'}
                </span>
                <span className="mt-0.5 block truncate text-[11px] text-cream-dim">
                  {envelope && backupSource && backupSource !== 'Backup code'
                    ? backupSource
                    : 'kivo-backup-name.kivo.txt from your old phone'}
                </span>
              </span>
              <span className="shrink-0 rounded-full bg-white px-3 py-1.5 text-[11px] font-extrabold text-cream shadow-sm">
                Browse
              </span>
              <input
                ref={fileRef}
                id="restore-file"
                type="file"
                accept=".txt,.json,.kivo,application/json,text/plain"
                onChange={(event) => void handleFile(event)}
                className="sr-only"
              />
            </label>

            <div className="my-3 flex items-center gap-3" aria-hidden="true">
              <span className="h-px flex-1 bg-black/[0.065]" />
              <span className="text-[11px] font-semibold text-cream-mute">or paste a backup code</span>
              <span className="h-px flex-1 bg-black/[0.065]" />
            </div>

            <label htmlFor="restore-code" className="sr-only">
              Backup code
            </label>
            <textarea
              id="restore-code"
              value={codeInput}
              onChange={(event) => handleCodeChange(event.target.value)}
              rows={2}
              spellCheck={false}
              autoCapitalize="none"
              autoCorrect="off"
              placeholder="KIVO-BACKUP-1.…"
              className="field resize-none break-all font-mono text-[11.5px] leading-relaxed"
            />

            {backupError ? (
              <p
                role="alert"
                className="mt-2 rounded-xl border border-danger/25 bg-danger/10 px-3 py-2.5 text-[11.5px] font-semibold leading-snug text-[#B91C1C]"
              >
                {backupError}
              </p>
            ) : null}

            {envelope ? (
              <div className="mt-3 flex items-start gap-2.5 rounded-2xl border border-mint/25 bg-mint/[0.07] px-3.5 py-3">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-mint text-white">
                  <Check className="h-3 w-3" strokeWidth={3} />
                </span>
                <div className="min-w-0">
                  <p className="text-[12px] font-extrabold text-cream">
                    Backup for {envelope.hint.ownerName || 'a Kivo wallet'}
                    {envelope.hint.address ? (
                      <span className="ml-1.5 font-mono text-[10.5px] font-semibold text-cream-dim">
                        {shortAddress(envelope.hint.address)}
                      </span>
                    ) : null}
                  </p>
                  <p className="mt-0.5 text-[10.5px] leading-relaxed text-cream-dim">
                    Encrypted file
                    {envelope.hint.createdAt ? ` · wallet started ${memberSinceLabel(envelope.hint.createdAt)}` : ''}. It needs the recovery phrase to open.
                  </p>
                </div>
              </div>
            ) : null}
          </section>

          {unlockError ? (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2.5 rounded-2xl border border-danger/30 bg-danger/10 px-3.5 py-3 text-[12.5px] leading-relaxed text-[#B91C1C]"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{unlockError}</span>
            </div>
          ) : null}

          <button
            type="button"
            onClick={() => void handleUnlock()}
            disabled={!check.ok || !envelope || unlocking}
            className="btn-primary mt-4 h-[52px] w-full text-[14.5px]"
          >
            {unlocking ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-[18px] w-[18px]" />}
            {unlocking ? 'Unlocking your backup…' : 'Unlock my backup'}
          </button>

          <p className="mt-4 px-2 text-[11px] leading-relaxed text-cream-mute">
            Kivo has no servers and can’t recover wallets for you. Your phrase and backup file stay
            in this browser tab while you restore.
          </p>
        </>
      ) : (
        <>
          <section className="card mt-5 animate-fade-up p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-cream-mute">
                Backup unlocked
              </p>
              <span className="chip border-mint/25 bg-mint/10 text-mint">
                <Check className="h-3 w-3" /> Ready to restore
              </span>
            </div>
            <h2 className="mt-2.5 text-[26px] font-extrabold leading-tight tracking-[-0.035em] text-cream">
              {decrypted.summary.ownerName}
            </h2>
            <p className="mt-1 font-mono text-[11px] text-cream-mute">
              {shortAddress(decrypted.summary.address)} · same address
            </p>

            <div className="mt-4 grid grid-cols-3 gap-2">
              <div className="rounded-2xl border border-black/[0.06] bg-black/[0.03] px-2 py-2.5 text-center">
                <p className="tabular truncate text-[14px] font-extrabold leading-none text-cream">
                  {formatUsd(decrypted.summary.balanceUsd)}
                </p>
                <p className="mt-1 text-[9.5px] font-bold uppercase tracking-[0.1em] text-cream-mute">
                  Balance
                </p>
              </div>
              <div className="rounded-2xl border border-black/[0.06] bg-black/[0.03] px-2 py-2.5 text-center">
                <p className="tabular text-[14px] font-extrabold leading-none text-cream">
                  {decrypted.summary.keysCount}
                </p>
                <p className="mt-1 text-[9.5px] font-bold uppercase tracking-[0.1em] text-cream-mute">
                  Keys
                </p>
              </div>
              <div className="rounded-2xl border border-black/[0.06] bg-black/[0.03] px-2 py-2.5 text-center">
                <p className="tabular text-[14px] font-extrabold leading-none text-cream">
                  {decrypted.summary.txsCount}
                </p>
                <p className="mt-1 text-[9.5px] font-bold uppercase tracking-[0.1em] text-cream-mute">
                  Receipts
                </p>
              </div>
            </div>
            <p className="mt-3 text-[11.5px] leading-relaxed text-cream-dim">
              {decrypted.summary.standalone
                ? 'This is a scoped allowance wallet restored from an invite. It comes back with its key, rules and receipts.'
                : `Everything in ${decrypted.summary.ownerName}’s wallet comes back: balance in Test Dollars, keys, receipts, contacts, savings, card and shop.`}
              {decrypted.summary.createdAt
                ? ` Member since ${memberSinceLabel(decrypted.summary.createdAt)}.`
                : ''}
            </p>

            {hasRealWallet ? (
              <div className="mt-3 flex items-start gap-2.5 rounded-2xl border border-warn/30 bg-warn/10 px-3.5 py-3 text-[11.5px] font-semibold leading-relaxed text-warn">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  This browser already has a Kivo wallet. Restoring replaces the wallet on this
                  device with {decrypted.summary.ownerName}’s. The old wallet’s phrase and backup
                  still open it on another device.
                </span>
              </div>
            ) : null}
          </section>

          {restoreError ? (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2.5 rounded-2xl border border-danger/30 bg-danger/10 px-3.5 py-3 text-[12.5px] leading-relaxed text-[#B91C1C]"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{restoreError}</span>
            </div>
          ) : null}

          <button
            type="button"
            onClick={() => void handleRestore()}
            disabled={restoring}
            className="btn-primary mt-4 h-[52px] w-full text-[14.5px]"
          >
            {restoring ? <Loader2 className="h-4 w-4 animate-spin" /> : <Fingerprint className="h-[18px] w-[18px]" />}
            {restoring ? 'Waiting for your passkey…' : 'Create my passkey & restore wallet'}
          </button>
          <p className="mt-2 px-2 text-center text-[11px] leading-relaxed text-cream-mute">
            This device gets its own new passkey. Your old passkey stays on your old phone.
          </p>

          <button
            type="button"
            onClick={handleStartOver}
            disabled={restoring}
            className="btn-ghost mt-2 h-11 w-full text-[12.5px]"
          >
            <ArrowLeft className="h-4 w-4" /> Use a different phrase or backup
          </button>
        </>
      )}

      <Link
        href="/"
        className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-full py-2 text-[12.5px] font-bold text-cream-dim transition-colors hover:text-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/70"
      >
        Back to Kivo <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}
