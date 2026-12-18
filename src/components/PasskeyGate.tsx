'use client';

import { useState } from 'react';
import {
  ArrowRight,
  Fingerprint,
  KeyRound,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  Snowflake,
  Sparkles,
} from 'lucide-react';
import { useWallet } from '@/context/WalletContext';
import { avatarFor, initials } from '@/lib/format';
import KivoMark from './KivoMark';

export default function PasskeyGate() {
  const { unlockWithWebAuthn, unlockWithDemo, passkeyInfo, backupPasskeyInfo } = useWallet();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const hasPasskey = !!passkeyInfo;

  async function handlePasskey() {
    setError(null);
    setBusy(true);
    const result = await unlockWithWebAuthn();
    setBusy(false);
    if (!result.ok) setError(result.error ?? 'Could not unlock with a passkey.');
  }

  return (
    <div className="relative z-10 flex min-h-dvh flex-1 flex-col px-6 pb-[max(env(safe-area-inset-bottom),1.75rem)] pt-7">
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

      <div className="mt-8 animate-fade-up">
        <h1 className="text-[40px] font-extrabold leading-[1.03] tracking-[-0.045em] text-cream">
          Give out a key,
          <br />
          <span className="text-butter">not your wallet.</span>
        </h1>
        <p className="mt-4 max-w-[345px] text-[14.5px] leading-relaxed text-cream-dim">
          Weekly allowances for family and everyday spending on Fiber Network — with per-tap
          limits, a one-tap freeze, and a receipt for every payment.
        </p>
      </div>

      {/* Mini allowance key preview */}
      <div className="relative mt-7 animate-fade-up [animation-delay:90ms]">
        <div className="card relative overflow-hidden p-4 shadow-card">
          <div
            aria-hidden="true"
            className="absolute -right-10 -top-12 h-36 w-36 rounded-full bg-butter/20 blur-2xl"
          />
          <div className="relative flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-[13px] font-extrabold"
                style={{ backgroundColor: avatarFor('Sam').bg, color: avatarFor('Sam').fg }}
              >
                {initials('Sam')}
              </div>
              <div className="min-w-0">
                <p className="truncate text-[14px] font-bold text-cream">Sam (Uni Brother)</p>
                <p className="truncate text-[11px] text-cream-mute">
                  Allowance key · <span className="font-mono">kivo_key_9f2a…41d</span>
                </p>
              </div>
            </div>
            <span className="chip shrink-0 border-mint/25 bg-mint/10 text-mint">Active</span>
          </div>

          <div className="relative mt-4">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-[13px] font-semibold text-cream">
                $28.50 <span className="font-medium text-cream-dim">left of $30.00 this week</span>
              </p>
              <p className="shrink-0 text-[11px] font-semibold text-cream-mute">$10 max / tap</p>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/[0.07]">
              <div className="h-full w-[5%] rounded-full bg-gradient-to-r from-mint to-mint-400" />
            </div>
          </div>

          <div className="relative mt-4 grid grid-cols-3 gap-2">
            {[
              { icon: KeyRound, label: '$30 / week cap' },
              { icon: Snowflake, label: '1-tap freeze' },
              { icon: ShieldCheck, label: 'Policy-checked' },
            ].map(({ icon: Icon, label }) => (
              <div
                key={label}
                className="flex flex-col items-center gap-1.5 rounded-2xl border border-white/[0.05] bg-white/[0.03] px-1 py-2.5 text-center"
              >
                <Icon className="h-3.5 w-3.5 text-butter-300" />
                <span className="text-[10.5px] font-semibold leading-tight text-cream-dim">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-auto pt-8">
        {error ? (
          <div
            role="alert"
            className="mb-3 flex items-start gap-2.5 rounded-2xl border border-danger/30 bg-danger/10 px-3.5 py-3 text-[12.5px] leading-relaxed text-[#FFC7C7]"
          >
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}

        <button
          type="button"
          onClick={handlePasskey}
          disabled={busy}
          className="btn-primary h-14 w-full text-[15px]"
        >
          {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Fingerprint className="h-5 w-5" />}
          {busy ? 'Waiting for passkey…' : hasPasskey ? 'Unlock with Passkey' : 'Create Passkey & Enter'}
        </button>

        <button
          type="button"
          onClick={() => {
            setError(null);
            unlockWithDemo();
          }}
          disabled={busy}
          className="btn-secondary mt-2.5 h-12 w-full text-[13.5px]"
        >
          Continue with Demo Passkey
          <ArrowRight className="h-4 w-4" />
        </button>

        <p className="mt-3 text-center text-[11px] leading-relaxed text-cream-mute">
          Face ID · Touch ID · Windows Hello — no seed phrase, no password.
          <br />
          {backupPasskeyInfo
            ? 'Your primary or backup passkey both unlock Kivo here.'
            : 'Judges can use the Demo Passkey to explore instantly.'}
        </p>
      </div>
    </div>
  );
}
