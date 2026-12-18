'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Fingerprint,
  KeyRound,
  Loader2,
  Plus,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { useWallet } from '@/context/WalletContext';
import { CURRENCIES, type CurrencyInfo } from '@/lib/currency';
import { avatarFor, cn, initials } from '@/lib/format';
import KivoMark from './KivoMark';

type Step = 'welcome' | 'onboard';
type Busy = 'passkey' | 'create' | 'demo' | null;

export default function PasskeyGate({
  startStep = 'welcome',
  startIntent = 'create',
  onBackToWelcome,
}: {
  startStep?: Step;
  startIntent?: 'create' | 'legacy';
  onBackToWelcome?: () => void;
} = {}) {
  const {
    unlockWithWebAuthn,
    unlockWithDemo,
    createWallet,
    completeWalletSetup,
    passkeyInfo,
    backupPasskeyInfo,
    hasRealWallet,
  } = useWallet();

  const [step, setStep] = useState<Step>(startStep);
  const [intent, setIntent] = useState<'create' | 'legacy'>(startIntent);
  const [name, setName] = useState('');
  const [currency, setCurrency] = useState<CurrencyInfo['code']>('USD');
  const [busy, setBusy] = useState<Busy>(null);
  const [error, setError] = useState<string | null>(null);

  const hasPasskey = !!passkeyInfo || !!backupPasskeyInfo;

  async function handleOpenWallet() {
    setError(null);
    // A passkey exists from an earlier build but there is no wallet data yet:
    // finish onboarding with the same passkey instead of creating a new one.
    if (!hasRealWallet) {
      setIntent('legacy');
      setStep('onboard');
      setError(null);
      return;
    }
    setBusy('passkey');
    const res = await unlockWithWebAuthn();
    setBusy(null);
    if (!res.ok) setError(res.error ?? 'Could not open your wallet.');
  }

  function handleStartCreate() {
    setIntent('create');
    setName('');
    setCurrency('USD');
    setError(null);
    setStep('onboard');
  }

  function handleDemo() {
    setError(null);
    setBusy('demo');
    unlockWithDemo();
  }

  async function handleOnboardSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const clean = name.trim();
    if (clean.length < 2) {
      setError('Tell us what people should call you (at least 2 characters).');
      return;
    }
    setBusy(intent === 'legacy' ? 'passkey' : 'create');
    const res =
      intent === 'legacy'
        ? await completeWalletSetup({ name: clean, currency })
        : await createWallet({ name: clean, currency });
    setBusy(null);
    if (!res.ok) setError(res.error ?? 'Could not finish setting up your wallet.');
  }

  const avatar = avatarFor(name.trim() || 'Kivo');

  return (
    <div className="relative z-10 flex min-h-dvh flex-1 flex-col px-6 pb-[max(env(safe-area-inset-bottom),1.5rem)] pt-7">
      {/* Brand row */}
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <KivoMark className="h-9 w-9" />
          <span className="text-[22px] font-extrabold tracking-[-0.04em] text-cream">kivo</span>
        </div>
        <span className="chip">
          <Sparkles className="h-3 w-3 text-butter-300" />
          Fiber Network wallet
        </span>
      </header>

      {step === 'welcome' ? (
        <>
          <div className="mt-9 animate-fade-up">
            <h1 className="text-[40px] font-extrabold leading-[1.03] tracking-[-0.045em] text-cream">
              Give out a key,
              <br />
              <span className="text-butter-300">not your wallet.</span>
            </h1>
            <p className="mt-4 max-w-[340px] text-[14.5px] leading-relaxed text-cream-dim">
              Tap. Paid. Anywhere. Your Kivo wallet opens with a passkey, and a 12-word recovery
              phrase brings it back on a new phone.
            </p>
          </div>

          <div className="mt-8 space-y-3">
            {hasPasskey ? (
              <button
                type="button"
                onClick={handleOpenWallet}
                disabled={busy !== null}
                className="group flex w-full items-center gap-3.5 rounded-[24px] border border-butter/40 bg-butter/[0.08] p-4 text-left transition-all hover:bg-butter/[0.12] active:scale-[0.99] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/60"
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-butter text-[#211905] shadow-glowButter">
                  {busy === 'passkey' ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <Fingerprint className="h-5 w-5" strokeWidth={2.2} />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-bold text-cream">Open my wallet</span>
                  <span className="mt-0.5 block text-[12px] leading-relaxed text-cream-dim">
                    {busy === 'passkey'
                      ? 'Waiting for your passkey…'
                      : hasRealWallet
                        ? 'With your passkey on this device.'
                        : 'Finish setting up your wallet with your passkey.'}
                  </span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-cream-dim transition-transform group-hover:translate-x-0.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleStartCreate}
                disabled={busy !== null}
                className="group flex w-full items-center gap-3.5 rounded-[24px] border border-butter/40 bg-butter/[0.08] p-4 text-left transition-all hover:bg-butter/[0.12] active:scale-[0.99] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/60"
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-butter text-[#211905] shadow-glowButter">
                  <Plus className="h-6 w-6" strokeWidth={2.6} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-bold text-cream">Create my wallet</span>
                  <span className="mt-0.5 block text-[12px] leading-relaxed text-cream-dim">
                    Protected by your passkey · 12-word backup phrase · nothing to install.
                  </span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-cream-dim transition-transform group-hover:translate-x-0.5" />
              </button>
            )}

            <div className="flex items-center gap-3 py-0.5" aria-hidden="true">
              <span className="h-px flex-1 bg-black/[0.065]" />
              <span className="text-[11px] font-semibold text-cream-mute">or</span>
              <span className="h-px flex-1 bg-black/[0.065]" />
            </div>

            <button
              type="button"
              onClick={handleDemo}
              disabled={busy !== null}
              className="group flex w-full items-center gap-3.5 rounded-[24px] border border-black/[0.08] bg-surface p-4 text-left transition-all hover:bg-surface-2 active:scale-[0.99] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/60"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-black/[0.08] bg-black/[0.045] text-butter-300">
                {busy === 'demo' ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <Sparkles className="h-5 w-5" />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-bold text-cream">Try the demo</span>
                <span className="mt-0.5 block text-[12px] leading-relaxed text-cream-dim">
                  Explore Kivo with sample data, no passkey needed. Clearly labelled as a demo.
                </span>
              </span>
              <ArrowRight className="h-4 w-4 shrink-0 text-cream-dim transition-transform group-hover:translate-x-0.5" />
            </button>

            <Link
              href="/restore"
              className="flex items-center justify-center gap-1.5 rounded-full py-2 text-[12.5px] font-bold text-cream-dim underline decoration-black/20 underline-offset-4 transition-colors hover:text-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/60"
            >
              <KeyRound className="h-3.5 w-3.5" /> Restore a wallet with a recovery phrase
            </Link>
          </div>

          {error ? (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2.5 rounded-2xl border border-danger/30 bg-danger/10 px-3.5 py-3 text-[12.5px] leading-relaxed text-[#B91C1C]"
            >
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          ) : null}

          <div className="mt-auto pt-8">
            <p className="text-center text-[11px] leading-relaxed text-cream-mute">
              {backupPasskeyInfo
                ? 'Your primary or backup passkey can open this wallet here.'
                : 'Your passkey stays on your device or password manager. Kivo never sees it.'}
              <br />
              Lost your phone? Use your recovery phrase and backup file to restore the wallet.
            </p>
          </div>
        </>
      ) : (
        <form
          onSubmit={handleOnboardSubmit}
          className="mt-6 flex flex-1 animate-fade-up flex-col"
          noValidate
        >
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-butter-300">
              {intent === 'legacy' ? 'One last step' : 'New wallet'}
            </p>
            <h1 className="mt-1.5 text-[32px] font-extrabold leading-[1.08] tracking-[-0.04em] text-cream">
              What should people call you?
            </h1>
            <p className="mt-2 text-[13px] leading-relaxed text-cream-dim">
              This name is shown when you request money or invite family to Kivo.
            </p>
          </div>

          <div className="card mt-5 p-4">
            {/* Name */}
            <div className="flex items-center gap-3 border-b border-dashed border-black/[0.12] pb-3">
              <span
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[13px] font-extrabold"
                style={{ backgroundColor: avatar.bg, color: avatar.fg }}
                aria-hidden="true"
              >
                {initials(name.trim() || 'Kivo')}
              </span>
              <label htmlFor="onboard-name" className="sr-only">
                Your name
              </label>
              <input
                id="onboard-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name, e.g. Amara"
                autoComplete="given-name"
                autoFocus
                maxLength={40}
                className="min-w-0 flex-1 bg-transparent py-1 text-[18px] font-semibold text-cream outline-none placeholder:text-[15px] placeholder:font-medium placeholder:text-cream-mute"
              />
            </div>

            {/* Currency */}
            <div className="mt-4">
              <p className="text-[12px] font-semibold text-cream-dim">Show my money in</p>
              <div
                className="mt-2.5 grid grid-cols-3 gap-1.5"
                role="radiogroup"
                aria-label="Display currency"
              >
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
              <p className="mt-2 text-[10.5px] leading-relaxed text-cream-mute">
                {CURRENCIES.find((c) => c.code === currency)?.label} · reference display rate,
                switchable anytime in Me.
              </p>
            </div>

            <button
              type="submit"
              disabled={busy !== null}
              className="btn-primary mt-4 h-[52px] w-full text-[14.5px]"
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Fingerprint className="h-[18px] w-[18px]" />
              )}
              {busy
                ? 'Waiting for your passkey…'
                : intent === 'legacy'
                  ? 'Continue with my passkey'
                  : 'Create with my passkey'}
            </button>
          </div>

          {error ? (
            <div
              role="alert"
              className="mt-3 flex items-start gap-2.5 rounded-2xl border border-danger/30 bg-danger/10 px-3.5 py-3 text-[12.5px] leading-relaxed text-[#B91C1C]"
            >
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          ) : null}

          <p className="mt-4 px-2 text-[11px] leading-relaxed text-cream-mute">
            Your passkey protects this wallet, and your phone or computer keeps it, Kivo never
            sees it. Next you’ll get a 12-word recovery phrase to back it up.
          </p>

          <button
            type="button"
            onClick={() => {
              if (onBackToWelcome) {
                onBackToWelcome();
                return;
              }
              setStep('welcome');
              setError(null);
              setBusy(null);
            }}
            disabled={busy !== null}
            className="btn-ghost mt-5 h-11 w-full justify-start px-2 text-[13px]"
          >
            <ArrowLeft className="h-4 w-4" /> Back
          </button>
        </form>
      )}
    </div>
  );
}
