'use client';

import { useState } from 'react';
import { Check, Copy, Download, Loader2 } from 'lucide-react';
import { useWallet } from '@/context/WalletContext';
import { cn } from '@/lib/format';

/** Numbered 12-word grid. Words can be masked for a reveal-first view. */
export function RecoveryWordGrid({
  words,
  hidden = false,
  className,
}: {
  words: string[];
  hidden?: boolean;
  className?: string;
}) {
  return (
    <ol className={cn('grid grid-cols-3 gap-2', className)} aria-label="12-word recovery phrase">
      {words.map((word, index) => (
        <li
          key={`${index}-${hidden ? 'hidden' : word}`}
          className="flex items-center gap-2 rounded-2xl border border-black/[0.07] bg-white px-2.5 py-2.5 shadow-[0_8px_18px_-14px_rgba(70,45,10,0.45)]"
        >
          <span className="w-[18px] shrink-0 font-mono text-[10px] font-semibold text-cream-mute">
            {String(index + 1).padStart(2, '0')}
          </span>
          <span
            className={cn(
              'truncate text-[14px] font-extrabold tracking-[-0.01em]',
              hidden ? 'select-none text-cream-mute' : 'text-cream',
            )}
          >
            {hidden ? '•••••' : word}
          </span>
        </li>
      ))}
    </ol>
  );
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const el = document.createElement('textarea');
      el.value = text;
      el.setAttribute('readonly', 'true');
      el.style.position = 'fixed';
      el.style.opacity = '0';
      document.body.appendChild(el);
      el.select();
      const ok = document.execCommand('copy');
      el.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

/**
 * Copy phrase + download the encrypted backup file + copy backup code.
 * Uses the recovery phrase and current wallet ledger from WalletContext.
 */
export function RecoveryKitActions({ className }: { className?: string }) {
  const { recoveryPhrase, downloadEncryptedBackup, recoveryInfo } = useWallet();
  const [busy, setBusy] = useState<'download' | 'code' | null>(null);
  const [done, setDone] = useState<'copied' | 'downloaded' | 'code' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const hasPhrase = Boolean(recoveryPhrase);

  async function handleCopyPhrase() {
    if (!recoveryPhrase) return;
    setError(null);
    const ok = await copyText(recoveryPhrase);
    if (!ok) {
      setError('Couldn’t copy automatically. Select the words and copy them by hand.');
      return;
    }
    setDone('copied');
  }

  async function handleDownload() {
    setError(null);
    setBusy('download');
    const res = await downloadEncryptedBackup();
    setBusy(null);
    if (!res.ok || !res.text || !res.filename) {
      setError(res.error ?? 'Could not create the encrypted backup.');
      return;
    }
    const blob = new Blob([res.text], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = res.filename;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 5000);
    setDone('downloaded');
  }

  async function handleCopyCode() {
    setError(null);
    setBusy('code');
    const res = await downloadEncryptedBackup();
    setBusy(null);
    if (!res.ok || !res.code) {
      setError(res.error ?? 'Could not create the backup code.');
      return;
    }
    const ok = await copyText(res.code);
    if (!ok) {
      setError('Couldn’t copy automatically. Use Download backup file instead.');
      return;
    }
    setDone('code');
  }

  return (
    <div className={className}>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => void handleCopyPhrase()}
          disabled={!hasPhrase}
          className="btn-secondary h-11 rounded-2xl px-3 text-[12.5px]"
        >
          {done === 'copied' ? (
            <Check className="h-4 w-4 text-mint" />
          ) : (
            <Copy className="h-4 w-4" />
          )}
          {done === 'copied' ? 'Phrase copied' : 'Copy phrase'}
        </button>
        <button
          type="button"
          onClick={() => void handleDownload()}
          disabled={!hasPhrase || busy !== null}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-butter/50 bg-butter/20 px-3 text-[12.5px] font-bold text-butter-300 transition-colors hover:bg-butter/30 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/70"
        >
          {busy === 'download' ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : done === 'downloaded' ? (
            <Check className="h-4 w-4" />
          ) : (
            <Download className="h-4 w-4" />
          )}
          {busy === 'download'
            ? 'Encrypting…'
            : done === 'downloaded'
              ? 'Downloaded'
              : 'Download backup'}
        </button>
      </div>

      <button
        type="button"
        onClick={() => void handleCopyCode()}
        disabled={!hasPhrase || busy !== null}
        className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-full py-2 text-[11.5px] font-bold text-cream-dim transition-colors hover:bg-black/[0.04] hover:text-cream disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/70"
      >
        {busy === 'code' ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : done === 'code' ? (
          <Check className="h-3.5 w-3.5 text-mint" />
        ) : (
          <Copy className="h-3.5 w-3.5" />
        )}
        {done === 'code' ? 'Backup code copied' : 'Copy backup code instead'}
      </button>

      {done === 'downloaded' || recoveryInfo?.backupAt ? (
        <p className="mt-1 text-center text-[10.5px] leading-relaxed text-cream-mute">
          {done === 'downloaded'
            ? 'Encrypted with your phrase. Keep the file somewhere safe.'
            : 'A backup was made from this wallet. Download a fresh one after big changes.'}
        </p>
      ) : null}

      {error ? (
        <p
          role="alert"
          className="mt-2 rounded-xl border border-danger/25 bg-danger/10 px-3 py-2 text-[11.5px] font-semibold leading-snug text-[#B91C1C]"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
