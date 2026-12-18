'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import Link from 'next/link';
import { ArrowLeft, Check, Lock, Plus, RotateCcw, Siren, SlidersHorizontal, X } from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import { Switch } from '@/components/ui';
import { useWallet } from '@/context/WalletContext';
import { formatRuleUsd } from '@/lib/currency';
import { cn } from '@/lib/format';

function RangeRow({
  id,
  label,
  value,
  min,
  max,
  step,
  onChange,
  display,
  helper,
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  display: string;
  helper: string;
}) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div className="border-b border-white/[0.06] py-4 first:pt-1 last:border-b-0 last:pb-1">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="text-[13px] font-bold text-cream">
          {label}
        </label>
        <span className="tabular shrink-0 rounded-full border border-butter/25 bg-butter/10 px-2.5 py-1 text-[12px] font-bold text-butter-300">
          {display}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="kivo-range mt-3"
        style={{ '--fill': `${Math.max(0, Math.min(100, pct))}%` } as CSSProperties}
      />
      <p className="mt-2 text-[11px] leading-relaxed text-cream-mute">{helper}</p>
    </div>
  );
}

export default function WalletRulesPage() {
  const { profile, ownerName, isStandalone } = useWallet();
  if (profile.role === 'dependent') {
    return (
      <div className="animate-fade-up">
        <PageHeader
          title="Wallet Rules"
          subtitle="Owner-set guardrails, checked before every Fiber payment."
          backHref="/me"
        />
        <section className="card p-4">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-butter/25 bg-butter/10 text-butter-300">
              <Lock className="h-[18px] w-[18px]" />
            </span>
            <div className="min-w-0">
              <h2 className="text-[13.5px] font-bold text-cream">
                {isStandalone
                  ? 'Your allowance rules came with the invite'
                  : `Only ${ownerName} can change Wallet Rules`}
              </h2>
              <p className="mt-1 text-[12px] leading-relaxed text-cream-dim">
                {isStandalone
                  ? 'Caps, expiry and allowlist are part of your allowance key from the invite snapshot. Every spend is checked against them before a Fiber payment is sent — you can’t raise your own limits here.'
                  : `Allowance wallets can’t edit caps, allowlists, spending limits or Panic Freeze. Ask ${ownerName} to change them from the owner wallet.`}
              </p>
            </div>
          </div>
        </section>
        <Link href="/me" className="btn-secondary mt-4 h-12 w-full text-[13px]">
          <ArrowLeft className="h-4 w-4" /> Back to Me
        </Link>
      </div>
    );
  }
  return <OwnerRulesPage />;
}

function OwnerRulesPage() {
  const { rules, updateRules, resetRules, notify } = useWallet();
  const [newPayee, setNewPayee] = useState('');
  const [saved, setSaved] = useState(false);
  const toastTimer = useRef<number | null>(null);
  const didMount = useRef(false);

  useEffect(() => {
    if (!didMount.current) {
      didMount.current = true;
      return;
    }
    setSaved(true);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setSaved(false), 1500);
  }, [rules]);

  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, []);

  function addPayee() {
    const clean = newPayee.trim().replace(/\s+/g, ' ').slice(0, 40);
    if (!clean) return;
    if (rules.allowedPayees.some((p) => p.toLowerCase() === clean.toLowerCase())) {
      notify(`“${clean}” is already on the allowlist`);
      return;
    }
    if (rules.allowedPayees.length >= 24) {
      notify('Allowlist is full (24 max)');
      return;
    }
    updateRules({ allowedPayees: [...rules.allowedPayees, clean] });
    setNewPayee('');
  }

  function removePayee(name: string) {
    if (rules.allowedPayees.length <= 1) {
      notify('Keep at least one allowed payee');
      return;
    }
    updateRules({
      allowedPayees: rules.allowedPayees.filter((p) => p.toLowerCase() !== name.toLowerCase()),
    });
  }

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Wallet Rules"
        subtitle="Owner-set guardrails, checked before every Fiber payment."
        backHref="/me"
        right={
          saved ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-mint/30 bg-mint/10 px-2.5 py-1 text-[11px] font-bold text-mint">
              <Check className="h-3 w-3" /> Saved
            </span>
          ) : undefined
        }
      />

      {/* Guardrail sliders */}
      <section className="card px-4 py-4" aria-labelledby="guardrails-title">
        <div className="mb-2 flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-butter-300" />
          <h2 id="guardrails-title" className="text-[13px] font-bold text-cream">
            Spending guardrails
          </h2>
        </div>

        <RangeRow
          id="rule-global-max"
          label="Global max per tap"
          value={rules.globalMaxPerTapUsd}
          min={5}
          max={200}
          step={5}
          onChange={(value) => updateRules({ globalMaxPerTapUsd: value })}
          display={formatRuleUsd(rules.globalMaxPerTapUsd)}
          helper="Hard ceiling across every allowance and agent key. No key can ever exceed this."
        />
        <RangeRow
          id="rule-default-weekly"
          label="Default weekly allowance"
          value={rules.defaultWeeklyAllowanceUsd}
          min={5}
          max={200}
          step={5}
          onChange={(value) => updateRules({ defaultWeeklyAllowanceUsd: value })}
          display={formatRuleUsd(rules.defaultWeeklyAllowanceUsd)}
          helper="Pre-fills the cap when you give a new weekly Family Allowance."
        />
        <RangeRow
          id="rule-passkey-threshold"
          label="Require passkey confirmation above"
          value={rules.requirePasskeyAboveUsd}
          min={0}
          max={200}
          step={5}
          onChange={(value) => updateRules({ requirePasskeyAboveUsd: value })}
          display={
            rules.requirePasskeyAboveUsd === 0
              ? 'Every send'
              : formatRuleUsd(rules.requirePasskeyAboveUsd)
          }
          helper="Owner sends above this amount ask for your passkey again. Set to $0 to confirm every owner send."
        />
      </section>

      {/* Payee allowlist */}
      <section className="card mt-4 p-4" aria-labelledby="allowlist-title">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="allowlist-title" className="text-[13px] font-bold text-cream">
              Restrict allowance payees to allowlist
            </h2>
            <p className="mt-1 text-[11.5px] leading-relaxed text-cream-dim">
              When on, Family Allowance keys can only pay the names below. Any other payee is
              refused before payment. Agent keys use caps &amp; freeze instead.
            </p>
          </div>
          <Switch
            checked={rules.restrictToAllowlist}
            onChange={(next) => updateRules({ restrictToAllowlist: next })}
            label="Restrict key payees to allowlist"
          />
        </div>

        <div className={cn('mt-3', !rules.restrictToAllowlist && 'opacity-70')}>
          <div className="flex flex-wrap gap-2">
            {rules.allowedPayees.map((payee) => (
              <span
                key={payee}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.05] py-1.5 pl-3 pr-1.5 text-[12px] font-semibold text-cream"
              >
                {payee}
                <button
                  type="button"
                  aria-label={`Remove ${payee} from allowed payees`}
                  onClick={() => removePayee(payee)}
                  className="flex h-5 w-5 items-center justify-center rounded-full bg-white/[0.08] text-cream-dim transition-colors hover:bg-danger/20 hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/60"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>

          <form
            className="mt-3 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              addPayee();
            }}
          >
            <label htmlFor="new-payee" className="sr-only">
              Add an allowed payee
            </label>
            <input
              id="new-payee"
              value={newPayee}
              onChange={(e) => setNewPayee(e.target.value)}
              placeholder="Add a payee (e.g. Jumia, Rent, Taxi)"
              maxLength={40}
              autoComplete="off"
              className="field h-11 min-w-0 flex-1 rounded-xl py-0 text-[13px]"
            />
            <button
              type="submit"
              disabled={!newPayee.trim()}
              className="btn-secondary h-11 shrink-0 rounded-xl px-3.5 text-[12.5px]"
            >
              <Plus className="h-4 w-4" /> Add
            </button>
          </form>

          <p className="mt-2.5 text-[11px] leading-relaxed text-cream-mute">
            {rules.restrictToAllowlist
              ? 'Allowlist is ON — Family Allowance keys can only pay the names above. Try “Quick Mart” in a key’s custom spend tester to see the refusal.'
              : 'Allowlist is OFF — allowance keys can pay any payee, subject to caps, expiry and freeze.'}
          </p>
        </div>
      </section>

      {/* Panic freeze */}
      <section
        className={cn(
          'mt-4 rounded-[26px] border p-4 transition-colors',
          rules.panicFreezeAll
            ? 'border-danger/40 bg-danger/[0.12]'
            : 'border-danger/25 bg-danger/[0.06]',
        )}
        aria-labelledby="panic-title"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span
              className={cn(
                'flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border',
                rules.panicFreezeAll
                  ? 'border-danger/50 bg-danger/20 text-danger'
                  : 'border-danger/30 bg-danger/10 text-[#FF9C9C]',
              )}
            >
              <Siren className="h-[18px] w-[18px]" />
            </span>
            <div>
              <h2 id="panic-title" className="text-[13.5px] font-bold text-cream">
                Panic Switch: Freeze All Keys
              </h2>
              <p className="mt-1 text-[11.5px] leading-relaxed text-[#F2C4C4]">
                Immediately blocks every allowance and agent key until you switch it off. Owner
                sends still follow your passkey threshold.
              </p>
            </div>
          </div>
          <Switch
            checked={rules.panicFreezeAll}
            onChange={(next) => updateRules({ panicFreezeAll: next })}
            label="Panic switch: freeze all keys"
            tone="danger"
          />
        </div>
        {rules.panicFreezeAll ? (
          <p className="mt-3 flex items-center gap-1.5 rounded-xl border border-danger/30 bg-danger/10 px-3 py-2 text-[11.5px] font-bold text-[#FFC7C7]">
            <Siren className="h-3.5 w-3.5" /> All keys are blocked right now — every key spend
            returns PANIC_FREEZE.
          </p>
        ) : null}
      </section>

      <p className="mt-4 px-2 text-center text-[10.5px] leading-relaxed text-cream-mute">
        Changes save to this device instantly and take effect on the very next payment attempt.
        Enforcement happens in Kivo’s Policy Layer before any Fiber payment is dispatched.
      </p>

      <button
        type="button"
        onClick={() => {
          resetRules();
          notify('Wallet Rules reset to defaults');
        }}
        className="btn-ghost mt-3 h-11 w-full text-[12.5px]"
      >
        <RotateCcw className="h-3.5 w-3.5" /> Reset Wallet Rules to defaults
      </button>
    </div>
  );
}
