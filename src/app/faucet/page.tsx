'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Coins, Info, Plus, ShieldCheck } from 'lucide-react';
import ModeBadge from '@/components/ModeBadge';
import PageHeader from '@/components/PageHeader';
import { useWallet } from '@/context/WalletContext';
import { formatMoney } from '@/lib/currency';
import { cn } from '@/lib/format';

const AMOUNTS = [10, 25, 50, 100];

export default function FaucetPage() {
  const { addTestDollars, balanceUsd, currency, fiberMode, profile, ownerName, isStandalone } =
    useWallet();
  const [selected, setSelected] = useState(25);

  if (profile.role === 'dependent') {
    return (
      <div className="animate-fade-up">
        <PageHeader
          title="Add Test Dollars"
          subtitle="Top-ups belong to the owner wallet."
          backHref="/"
          right={<ModeBadge />}
        />
        <section className="card p-5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-butter/25 bg-butter/10 text-butter-300">
            <Coins className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-[22px] font-bold leading-tight tracking-[-0.03em] text-cream">
            {isStandalone ? 'Your allowance is already funded' : `Only ${ownerName} can add Test Dollars`}
          </h2>
          <p className="mt-2 text-[12.5px] leading-relaxed text-cream-dim">
            {isStandalone
              ? 'This wallet holds only your allowance key. Spending is bounded by its caps, expiry and allowlist, there is no balance to top up here.'
              : 'Allowance wallets spend inside the cap and rules set by the owner; there is no separate balance to top up. Switch back to the owner wallet to add Test Dollars.'}
          </p>
        </section>
        <Link href="/" className="btn-secondary mt-4 h-12 w-full text-[13.5px]">
          <ArrowLeft className="h-4 w-4" /> Back to Home
        </Link>
      </div>
    );
  }

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Add Test Dollars"
        subtitle="One tap to fund your demo Fiber channel."
        backHref="/"
        right={<ModeBadge />}
      />

      <section className="card relative overflow-hidden p-5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-butter/[0.24] blur-[55px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-14 h-52 w-52 rounded-full bg-mint/[0.12] blur-[55px]"
        />

        <div className="relative flex items-center justify-between gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-butter/25 bg-butter/10 text-butter-300">
            <Coins className="h-6 w-6" />
          </div>
          <span className="chip">
            Balance
            <span className="tabular font-bold text-cream">{formatMoney(balanceUsd, currency)}</span>
          </span>
        </div>

        <h2 className="relative mt-4 text-[26px] font-bold leading-tight tracking-[-0.03em] text-cream">
          Top up with <span className="text-butter-300">Test Dollars</span>
        </h2>
        <p className="relative mt-2 text-[12.5px] leading-relaxed text-cream-dim">
          Test Dollars are demo USD units for your Kivo wallet. They are not real money and cannot
          be withdrawn.
        </p>

        <div className="relative mt-4 grid grid-cols-4 gap-2" role="group" aria-label="Top-up amount">
          {AMOUNTS.map((value) => {
            const active = selected === value;
            return (
              <button
                key={value}
                type="button"
                aria-pressed={active}
                onClick={() => setSelected(value)}
                className={cn(
                  'tabular rounded-2xl border py-3 text-[13.5px] font-bold transition-all active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/60',
                  active
                    ? 'border-butter/60 bg-butter/15 text-butter-300'
                    : 'border-black/[0.08] bg-black/[0.035] text-cream-dim hover:bg-black/[0.065]',
                )}
              >
                ${value}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => addTestDollars(selected)}
          className="btn-primary relative mt-4 h-[52px] w-full text-[14.5px]"
        >
          <Plus className="h-5 w-5" strokeWidth={2.6} />
          Add ${selected}.00 Test Dollars
        </button>
        <p className="relative mt-2.5 text-center text-[10.5px] text-cream-mute">
          Logs a receipt you can open in Activity.
        </p>
      </section>

      <div className="mt-4 space-y-3">
        <div className="card-soft p-4 text-[11.5px] leading-relaxed text-cream-dim">
          <p className="flex items-center gap-2 text-[12px] font-bold text-cream">
            <ShieldCheck className="h-4 w-4 text-mint" /> Honest funding note
          </p>
          <p className="mt-1.5">
            In <span className="font-semibold text-warn">Interactive Sandbox</span> mode this
            credits your demo balance instantly. In{' '}
            <span className="font-semibold text-mint">Live Fiber Testnet</span> mode, real spendable
            funds come from your connected fnn node’s channel; Test Dollars added here are demo
            ledger units, and a payment only settles if the live channel can route it.
          </p>
          {fiberMode === 'live' ? (
            <p className="mt-2 text-[11px] font-semibold text-mint">
              Live Fiber Testnet node detected right now.{' '}
              <Link href="/ckb" className="font-extrabold text-butter-300 underline-offset-2 hover:underline">
                See CKB &amp; channel
              </Link>
            </p>
          ) : null}
        </div>

        <div className="card-soft flex items-start gap-2.5 p-4 text-[11.5px] leading-relaxed text-cream-dim">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-cream-mute" />
          <p>
            Try adding $25, then head to <span className="font-semibold text-cream">Keys</span> to
            give Sam a weekly allowance and run the spend tester.
          </p>
        </div>
      </div>

      <Link href="/" className="btn-secondary mt-4 h-12 w-full text-[13.5px]">
        <ArrowLeft className="h-4 w-4" /> Back to Home
      </Link>
    </div>
  );
}
