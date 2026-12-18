'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import ModeBadge from '@/components/ModeBadge';
import PageHeader from '@/components/PageHeader';
import { RecoveryKitActions, RecoveryWordGrid } from '@/components/RecoveryKit';
import { useWallet } from '@/context/WalletContext';
import { formatDateTime } from '@/lib/format';

export default function RecoveryPage() {
  const {
    profile,
    isDemo,
    isStandalone,
    ownerName,
    recoveryPhrase,
    recoveryInfo,
    ensureRecoveryPhrase,
    confirmRecoveryPhrase,
    switchToOwner,
  } = useWallet();
  const router = useRouter();
  const [revealed, setRevealed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (profile.role === 'dependent' && !isStandalone) {
    return (
      <div className="animate-fade-up">
        <PageHeader
          title="Recovery phrase"
          subtitle="Back up the owner wallet so it can come back on a new phone."
          backHref="/me"
          right={<ModeBadge />}
        />
        <section className="card p-5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-butter/25 bg-butter/10 text-butter-300">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-[22px] font-bold leading-tight tracking-[-0.03em] text-cream">
            Recovery phrase is managed by {ownerName}
          </h2>
          <p className="mt-2 text-[12.5px] leading-relaxed text-cream-dim">
            The 12-word recovery phrase and encrypted backup belong to the owner wallet. Switch back
            to {ownerName}’s wallet to view or back it up. Your allowance key keeps working for Scan
            to pay.
          </p>
          <button
            type="button"
            onClick={() => {
              switchToOwner();
              router.push('/me');
            }}
            className="btn-secondary mt-4 h-11 w-full text-[13px]"
          >
            <ArrowLeft className="h-4 w-4" /> Back to {ownerName}’s wallet
          </button>
        </section>
      </div>
    );
  }

  if (isDemo) {
    return (
      <div className="animate-fade-up">
        <PageHeader
          title="Recovery phrase"
          subtitle="Lose your phone, keep your wallet."
          backHref="/me"
          right={<ModeBadge />}
        />
        <section className="card p-5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-butter/25 bg-butter/10 text-butter-300">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-[22px] font-bold leading-tight tracking-[-0.03em] text-cream">
            Demo wallets don’t need a backup
          </h2>
          <p className="mt-2 text-[12.5px] leading-relaxed text-cream-dim">
            This is the sample wallet. Every real wallet gets its own 12-word recovery phrase and
            encrypted backup file so it can be restored on a new phone. Lock Kivo and choose
            “Create my wallet” to start a real one.
          </p>
          <Link href="/" className="btn-secondary mt-4 h-11 w-full text-[13px]">
            <ArrowLeft className="h-4 w-4" /> Back to Home
          </Link>
        </section>
      </div>
    );
  }

  const words = (recoveryPhrase ?? '').split(' ').filter(Boolean);
  const hasPhrase = words.length === 12;
  const confirmed = Boolean(recoveryInfo?.confirmedAt);
  const backedUp = Boolean(recoveryInfo?.backupAt);

  function handleCreate() {
    setError(null);
    setBusy(true);
    const res = ensureRecoveryPhrase();
    setBusy(false);
    if (!res.ok) {
      setError(res.error ?? 'Could not create a recovery phrase.');
      return;
    }
    setRevealed(true);
  }

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Recovery phrase"
        subtitle="Lose your phone, keep your wallet."
        backHref="/me"
        right={<ModeBadge />}
      />

      {!hasPhrase ? (
        <section className="card p-5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-butter/25 bg-butter/10 text-butter-300">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-[24px] font-extrabold leading-tight tracking-[-0.035em] text-cream">
            Add a recovery phrase
          </h2>
          <p className="mt-2 text-[12.5px] leading-relaxed text-cream-dim">
            This wallet was made before recovery phrases existed. Create a 12-word phrase now: it
            encrypts a backup file you keep, and together they bring this wallet back on a new phone
            at the same address, with your balance, keys and receipts.
          </p>
          <ul className="mt-4 space-y-2.5">
            {[
              'Write the 12 words down in order and keep them offline.',
              'Download the encrypted backup file after big changes.',
              'On a new phone, open Restore, enter the phrase, and add the file.',
            ].map((line) => (
              <li key={line} className="flex items-start gap-2.5 text-[12px] font-semibold leading-relaxed text-cream-dim">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-butter text-[#211905]">
                  <Check className="h-3 w-3" strokeWidth={3} />
                </span>
                {line}
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={handleCreate}
            disabled={busy}
            className="btn-primary mt-5 h-[52px] w-full text-[14.5px]"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-[18px] w-[18px]" />}
            {busy ? 'Creating your phrase…' : 'Create recovery phrase'}
          </button>
          {error ? (
            <p
              role="alert"
              className="mt-3 rounded-xl border border-danger/25 bg-danger/10 px-3 py-2.5 text-[12px] font-semibold text-[#B91C1C]"
            >
              {error}
            </p>
          ) : null}
        </section>
      ) : (
        <>
          <section className="card p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[13px] font-bold text-cream">Your 12-word recovery phrase</p>
              <span
                className={
                  confirmed && backedUp
                    ? 'chip shrink-0 border-mint/25 bg-mint/10 text-mint'
                    : 'chip shrink-0 border-butter/30 bg-butter/15 text-butter-300'
                }
              >
                {confirmed && backedUp ? (
                  <>
                    <Check className="h-3 w-3" /> Backed up
                  </>
                ) : (
                  'Back up'
                )}
              </span>
            </div>
            <p className="mt-1 text-[11.5px] leading-relaxed text-cream-dim">
              {isStandalone
                ? 'Recovery for this scoped allowance wallet. Restoring brings back only this wallet’s key and receipts.'
                : 'This phrase stays on this device so you can view it again. Never share it: anyone with these words and your backup file can open the wallet.'}
            </p>

            {revealed ? (
              <>
                <RecoveryWordGrid words={words} className="mt-3" />
                <RecoveryKitActions className="mt-4" />
                {!confirmed ? (
                  <button
                    type="button"
                    onClick={confirmRecoveryPhrase}
                    className="btn-primary mt-3 h-11 w-full text-[13px]"
                  >
                    <Check className="h-4 w-4" /> I’ve saved my recovery phrase
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => setRevealed(false)}
                  className="btn-ghost mt-2 h-10 w-full text-[12px]"
                >
                  <EyeOff className="h-4 w-4" /> Hide phrase
                </button>
              </>
            ) : (
              <>
                <RecoveryWordGrid words={words} hidden className="mt-3" />
                <button
                  type="button"
                  onClick={() => setRevealed(true)}
                  className="btn-secondary mt-4 h-11 w-full text-[13px]"
                >
                  <Eye className="h-4 w-4" /> Reveal recovery phrase
                </button>
                <p className="mt-2 flex items-center justify-center gap-1.5 text-[10.5px] text-cream-mute">
                  <Lock className="h-3 w-3" /> Make sure nobody is looking over your shoulder.
                </p>
              </>
            )}
          </section>

          <section className="card mt-4 p-4">
            <h2 className="text-[13px] font-bold text-cream">How recovery works</h2>
            <div className="mt-3 space-y-3">
              <div className="flex items-start gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-butter text-[12px] font-extrabold text-[#211905]">1</span>
                <p className="text-[12px] leading-relaxed text-cream-dim">
                  <b className="font-bold text-cream">Keep the words offline.</b> Paper or a password
                  manager entry, away from this phone.
                </p>
              </div>
              <div className="flex items-start gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-butter text-[12px] font-extrabold text-[#211905]">2</span>
                <p className="text-[12px] leading-relaxed text-cream-dim">
                  <b className="font-bold text-cream">Save the encrypted backup file.</b> It holds
                  your wallet locked under this phrase. Download a fresh one whenever the wallet
                  changes a lot.
                </p>
              </div>
              <div className="flex items-start gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-butter text-[12px] font-extrabold text-[#211905]">3</span>
                <p className="text-[12px] leading-relaxed text-cream-dim">
                  <b className="font-bold text-cream">Restore on a new phone.</b> Enter the phrase,
                  load the backup file, and add a new passkey for that device. The wallet returns at
                  the same address.
                </p>
              </div>
            </div>

            <div className="mt-4 rounded-2xl border border-black/[0.06] bg-black/[0.035] px-3.5 py-3">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-cream-mute">
                Saved phrase
              </p>
              <p className="mt-1 text-[12px] font-semibold text-cream-dim">
                {recoveryInfo?.createdAt ? `Created ${formatDateTime(recoveryInfo.createdAt)}` : 'Created'}
              </p>
              <p className="mt-0.5 text-[12px] font-semibold text-cream-dim">
                {backedUp && recoveryInfo?.backupAt
                  ? `Last backup file ${formatDateTime(recoveryInfo.backupAt)}`
                  : 'No backup file downloaded yet'}
              </p>
            </div>

            <Link
              href="/restore"
              className="mt-3 flex items-center justify-between gap-2 rounded-2xl border border-black/[0.06] bg-white px-3.5 py-3 text-[12.5px] font-bold text-cream transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/70"
            >
              <span className="min-w-0">
                <span className="block">Open the restore page</span>
                <span className="mt-0.5 block text-[10.5px] font-medium text-cream-mute">
                  Use this on a new phone with your phrase and backup file
                </span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-cream-mute" />
            </Link>
          </section>

          <p className="mt-4 px-2 text-[11px] leading-relaxed text-cream-mute">
            Kivo has no servers and can’t recover the wallet for you: without the phrase and backup
            file it can’t be opened on another device. Live cross-device sync of changes is on the
            roadmap.
          </p>
        </>
      )}
    </div>
  );
}
