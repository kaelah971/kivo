'use client';

import { Suspense, useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Fingerprint,
  KeyRound,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import KivoMark from '@/components/KivoMark';
import { useWallet } from '@/context/WalletContext';
import { CURRENCIES, formatUsd, type CurrencyInfo } from '@/lib/currency';
import { avatarFor, cn, formatDateOnly, initials, shortName } from '@/lib/format';
import { decodeInviteToken, type InvitePayload } from '@/lib/invite';

function InviteSummary({ invite }: { invite: InvitePayload }) {
  const key = invite.key;
  const palette = avatarFor(key.label);
  const familyName = shortName(key.label) || key.label;
  const allowlist =
    invite.rules.restrictToAllowlist && invite.rules.allowedPayees.length > 0
      ? invite.rules.allowedPayees.slice(0, 5).join(', ') +
        (invite.rules.allowedPayees.length > 5 ? ` +${invite.rules.allowedPayees.length - 5} more` : '')
      : null;

  return (
    <section className="card relative overflow-hidden p-4" aria-label="Invite summary">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full bg-butter/[0.18] blur-[50px]"
      />
      <div className="relative flex items-center gap-3">
        <span
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-[14px] font-extrabold"
          style={{ backgroundColor: palette.bg, color: palette.fg }}
        >
          {initials(key.label)}
        </span>
        <div className="min-w-0">
          <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-butter-300">
            Household invite
          </p>
          <h1 className="mt-0.5 text-[20px] font-extrabold leading-tight tracking-[-0.03em] text-cream">
            {invite.ownerName} invited {familyName}
          </h1>
        </div>
      </div>

      <div className="relative mt-4 grid grid-cols-2 gap-2">
        <div className="rounded-2xl border border-black/[0.06] bg-black/[0.035] px-3 py-2.5">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-cream-mute">
            Allowance
          </p>
          <p className="tabular mt-1 text-[15px] font-bold text-cream">
            {formatUsd(key.periodLimitUsd)} / {key.period === 'weekly' ? 'week' : 'day'}
          </p>
        </div>
        <div className="rounded-2xl border border-black/[0.06] bg-black/[0.035] px-3 py-2.5">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-cream-mute">
            Max per tap
          </p>
          <p className="tabular mt-1 text-[15px] font-bold text-cream">
            {formatUsd(key.maxPerTapUsd)}
          </p>
        </div>
      </div>

      <p className="relative mt-2.5 flex items-center gap-1.5 text-[11.5px] font-semibold text-cream-dim">
        <KeyRound className="h-3.5 w-3.5 text-butter-300" />
        Key {key.keyFingerprint} · ends {formatDateOnly(key.expiresAt)}
      </p>
      <p className="relative mt-1.5 text-[11px] leading-relaxed text-cream-mute">
        {allowlist
          ? `Can pay: ${allowlist}. Anything else is refused before a Fiber payment is sent.`
          : 'No payee allowlist is set, spending is bounded by the cap, max per tap, expiry and freeze status.'}
      </p>
    </section>
  );
}

function JoinContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const {
    unlocked,
    profile,
    hasRealWallet,
    hasDemoWallet,
    peekInvite,
    openInviteFromLocal,
    openDependent,
    acceptInvite,
    unlockWithWebAuthn,
  } = useWallet();

  const token = searchParams.get('i') ?? '';
  const invite = useMemo(() => decodeInviteToken(token), [token]);

  const suggestedName = invite ? shortName(invite.key.label) || invite.key.label : '';
  const [name, setName] = useState(suggestedName);
  const [currency, setCurrency] = useState<CurrencyInfo['code']>('USD');
  const [busy, setBusy] = useState<'join' | 'passkey' | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!invite) {
    return (
      <div className="animate-fade-up pt-3">
        <div className="flex items-center gap-2.5">
          <KivoMark className="h-9 w-9" />
          <span className="text-[22px] font-extrabold tracking-[-0.04em] text-cream">kivo</span>
        </div>
        <div className="card mt-8 p-5 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-danger/30 bg-danger/10 text-danger">
            <ShieldAlert className="h-5 w-5" />
          </span>
          <h1 className="mt-3 text-[20px] font-bold tracking-[-0.02em] text-cream">
            This invite link isn’t valid
          </h1>
          <p className="mx-auto mt-1.5 max-w-[300px] text-[12.5px] leading-relaxed text-cream-dim">
            The link may be incomplete or from an older version. Ask the person who invited you to
            share a fresh Kivo invite link.
          </p>
          <Link href="/" className="btn-primary mt-4 h-12 w-full text-[13.5px]">
            <ArrowLeft className="h-4 w-4" /> Go to Kivo
          </Link>
        </div>
      </div>
    );
  }

  const keyId = invite.key.id;
  const familyName = shortName(invite.key.label) || invite.key.label;
  const peek = peekInvite(keyId);
  const localLedgerMatch = peek && !peek.standalone;
  const localStandaloneMatch = peek && peek.standalone;
  const activeMatch = unlocked && profile.role === 'dependent' && profile.keyId === keyId;
  const hasAnyLocalWallet = hasRealWallet || hasDemoWallet || unlocked;

  function openFromLocalLedger() {
    if (!peek) return;
    setError(null);
    const res = openInviteFromLocal(peek.mode, keyId);
    if (res.ok) {
      router.push('/');
      return;
    }
    if (unlocked && openDependent(keyId)) {
      router.push('/');
      return;
    }
    setError(res.error ?? 'Could not open that allowance wallet.');
  }

  async function handlePasskeyOpen() {
    setError(null);
    setBusy('passkey');
    const res = await unlockWithWebAuthn();
    setBusy(null);
    if (res.ok) {
      router.push('/');
      return;
    }
    setError(res.error ?? 'Could not verify your passkey.');
  }

  async function handleJoin(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const clean = name.trim() || suggestedName;
    if (!clean) {
      setError('Tell us what people should call you.');
      return;
    }
    setBusy('join');
    const res = await acceptInvite({ name: clean, currency, invite: invite! });
    setBusy(null);
    if (res.ok) {
      router.push('/');
      return;
    }
    setError(res.error ?? 'Could not create your allowance wallet.');
  }

  return (
    <div className="animate-fade-up">
      {/* Brand row */}
      <header className="mb-5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <KivoMark className="h-9 w-9" />
          <span className="text-[22px] font-extrabold tracking-[-0.04em] text-cream">kivo</span>
        </div>
        <span className="chip">
          <UserRound className="h-3 w-3 text-butter-300" />
          Invited to Kivo
        </span>
      </header>

      <InviteSummary invite={invite} />

      {error ? (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-2xl border border-danger/30 bg-danger/10 px-3.5 py-3 text-[12.5px] leading-relaxed text-[#B91C1C]"
        >
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      {activeMatch ? (
        <section className="card mt-4 p-4">
          <p className="flex items-start gap-2 text-[12.5px] leading-relaxed text-cream-dim">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-mint" />
            <span>
              You’re already in {familyName}’s allowance wallet. Open it to scan a Kivo Code or see
              your remaining allowance.
            </span>
          </p>
          <button
            type="button"
            onClick={() => router.push('/')}
            className="btn-primary mt-3 h-12 w-full text-[13.5px]"
          >
            Open {familyName}’s wallet <ArrowRight className="h-4 w-4" />
          </button>
        </section>
      ) : localLedgerMatch ? (
        <section className="card mt-4 p-4">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-mint" />
            <div className="min-w-0">
              <h2 className="text-[13.5px] font-bold text-cream">
                {invite.ownerName}’s wallet is on this browser
              </h2>
              <p className="mt-1 text-[11.5px] leading-relaxed text-cream-dim">
                Open {familyName}’s allowance wallet from the shared household ledger. You’ll only
                be able to scan and pay inside this key’s caps, allowlist and expiry, the owner
                balance stays in the owner wallet.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={openFromLocalLedger}
            disabled={busy !== null}
            className="btn-primary mt-3 h-12 w-full text-[13.5px]"
          >
            <UserRound className="h-4 w-4" /> Open {familyName}’s wallet
          </button>
          <p className="mt-2.5 text-[10.5px] leading-relaxed text-cream-mute">
            Same-browser household profiles are a shared-device convenience. The owner can switch
            back at any time; on a new device this invite creates a scoped wallet instead.
          </p>
        </section>
      ) : localStandaloneMatch ? (
        <section className="card mt-4 p-4">
          <div className="flex items-start gap-2.5">
            <Fingerprint className="mt-0.5 h-4 w-4 shrink-0 text-butter-300" />
            <div className="min-w-0">
              <h2 className="text-[13.5px] font-bold text-cream">
                This device already has {familyName}’s wallet
              </h2>
              <p className="mt-1 text-[11.5px] leading-relaxed text-cream-dim">
                Unlock it with your passkey to keep spending your allowance. Nothing is
                overwritten.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handlePasskeyOpen()}
            disabled={busy !== null}
            className="btn-primary mt-3 h-12 w-full text-[13.5px]"
          >
            {busy === 'passkey' ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Fingerprint className="h-4 w-4" />
            )}
            {busy === 'passkey' ? 'Waiting for your passkey…' : 'Open with my passkey'}
          </button>
        </section>
      ) : hasAnyLocalWallet ? (
        <section className="card mt-4 p-4">
          <div className="flex items-start gap-2.5">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-warn" />
            <div className="min-w-0">
              <h2 className="text-[13.5px] font-bold text-cream">
                This browser already has a Kivo wallet
              </h2>
              <p className="mt-1 text-[11.5px] leading-relaxed text-cream-dim">
                This invite isn’t part of the wallet saved here, so it can’t be added to this
                browser. Open the link on a device without a Kivo wallet to create {familyName}’s
                own scoped allowance wallet, or open it from {invite.ownerName}’s browser.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => router.push('/')}
            className="btn-secondary mt-3 h-12 w-full text-[13px]"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Kivo
          </button>
        </section>
      ) : (
        <form onSubmit={handleJoin} className="card mt-4 p-4" noValidate>
          <h2 className="text-[15px] font-bold tracking-[-0.01em] text-cream">
            Create your allowance wallet
          </h2>
          <p className="mt-1 text-[11.5px] leading-relaxed text-cream-dim">
            {familyName}, set up your own Kivo wallet with a passkey. It starts with{' '}
            {formatUsd(invite.key.periodLimitUsd)} / {invite.key.period === 'weekly' ? 'week' : 'day'}{' '}
            from {invite.ownerName} and never holds their balance.
          </p>

          <div className="mt-4 flex items-center gap-3 rounded-2xl border border-black/[0.08] bg-black/[0.035] px-3.5 py-2.5">
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[12px] font-extrabold"
              style={{
                backgroundColor: avatarFor(name.trim() || familyName).bg,
                color: avatarFor(name.trim() || familyName).fg,
              }}
              aria-hidden="true"
            >
              {initials(name.trim() || familyName)}
            </span>
            <label htmlFor="join-name" className="sr-only">
              Your name
            </label>
            <input
              id="join-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="What should people call you?"
              autoComplete="given-name"
              maxLength={40}
              className="min-w-0 flex-1 bg-transparent py-1.5 text-[15px] font-semibold text-cream outline-none placeholder:text-[13px] placeholder:font-medium placeholder:text-cream-mute"
            />
          </div>

          <div className="mt-3.5">
            <p className="text-[11.5px] font-semibold text-cream-dim">Show my money in</p>
            <div className="mt-2 grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="Display currency">
              {CURRENCIES.map((c) => {
                const active = c.code === currency;
                return (
                  <button
                    key={c.code}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setCurrency(c.code)}
                    className={cn(
                      'inline-flex items-center justify-center gap-1.5 rounded-full border px-2 py-2 text-[12px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/60',
                      active
                        ? 'border-butter bg-butter text-[#211905]'
                        : 'border-black/[0.08] bg-black/[0.045] text-cream-dim hover:bg-black/[0.065] hover:text-cream',
                    )}
                  >
                    <span className="tabular">{c.symbol}</span>
                    {c.code}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={busy !== null}
            className="btn-primary mt-4 h-[52px] w-full text-[14px]"
          >
            {busy === 'join' ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Fingerprint className="h-[18px] w-[18px]" />
            )}
            {busy === 'join' ? 'Waiting for your passkey…' : 'Create my passkey & join'}
          </button>

          <p className="mt-3 text-[10.5px] leading-relaxed text-cream-mute">
            Your passkey stays on this device or password manager. Kivo enforces your allowance
            caps, expiry and allowlist on this device before every Fiber payment, refusing
            anything outside them.
          </p>
        </form>
      )}

      <p className="mt-4 flex items-start gap-2 px-1 text-[10.5px] leading-relaxed text-cream-mute">
        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-mint" />
        <span>
          The invite carries only this key’s public rules, never {invite.ownerName}’s balance,
          other keys or passkey. Test Dollars are demo USD units.
        </span>
      </p>
    </div>
  );
}

export default function JoinPage() {
  return (
    <Suspense
      fallback={<div className="card p-6 text-center text-[12.5px] text-cream-mute">Opening invite…</div>}
    >
      <JoinContent />
    </Suspense>
  );
}
