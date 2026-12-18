'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  PiggyBank,
  ShieldAlert,
  Sparkles,
  Zap,
} from 'lucide-react';
import ModeBadge from '@/components/ModeBadge';
import PageHeader from '@/components/PageHeader';
import TxRow from '@/components/TxRow';
import { useWallet } from '@/context/WalletContext';
import { formatUsd, round2 } from '@/lib/currency';
import {
  SAVINGS_TEST_APY_PCT,
  formatPayoutDateTime,
  formatPayoutTime,
  nextPayoutAt,
  ordinal,
  projectedYield,
  sevenDayEquivalent,
  type SavingsScope,
} from '@/lib/savings';
import { cn } from '@/lib/format';

/* ------------------------------------------------------------------ */
/* Shared pieces                                                       */
/* ------------------------------------------------------------------ */

function SleepingCoin() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute bottom-4 right-5 select-none">
      <div className="relative flex flex-col items-center">
        <span className="absolute -right-4 -top-4 text-[11px] font-extrabold text-[#0A241F]/70">z</span>
        <span className="absolute -right-1 -top-8 text-[13px] font-extrabold text-[#0A241F]/45">z</span>
        <div className="flex h-[60px] w-[60px] items-center justify-center rounded-full border-2 border-[#0A241F] bg-[#F7E08B] shadow-[0_10px_18px_-10px_rgba(10,36,31,0.55)]">
          <div className="flex flex-col items-center gap-[7px]">
            <div className="flex gap-3.5">
              <span className="block h-[2.5px] w-3.5 rounded-full bg-[#0A241F]" />
              <span className="block h-[2.5px] w-3.5 rounded-full bg-[#0A241F]" />
            </div>
            <span className="block h-[2px] w-3 rounded-full bg-[#0A241F]/70" />
          </div>
        </div>
      </div>
    </div>
  );
}

function SavingsPotCard({
  label,
  balanceUsd,
  earnedUsd,
}: {
  label: string;
  balanceUsd: number;
  earnedUsd: number;
}) {
  return (
    <section
      aria-label={`${label}: ${formatUsd(balanceUsd)}`}
      className="relative overflow-hidden rounded-[28px] border border-[#BDEBE2]/40 bg-[linear-gradient(135deg,#A9E3D8_0%,#7CC7BA_48%,#58AFA1_100%)] p-5 text-[#0A241F] shadow-[0_24px_55px_-28px_rgba(124,199,186,0.6)]"
    >
      {/* Decorative rings like the reference */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-12 -top-16 h-48 w-48 rounded-full border border-[#0A241F]/10"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-2 -top-7 h-32 w-32 rounded-full border border-[#0A241F]/10"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-8 top-8 h-14 w-14 rounded-full border border-[#0A241F]/10"
      />
      <SleepingCoin />

      <p className="relative text-[12px] font-semibold text-[#0A241F]/80">{label}</p>
      <p className="tabular relative mt-1 text-[42px] font-extrabold leading-none tracking-[-0.045em]">
        {formatUsd(balanceUsd)}
      </p>
      <p className="relative mt-2 text-[12.5px] font-semibold text-[#0A241F]/85">
        +{formatUsd(earnedUsd)} earned on {formatUsd(balanceUsd)}
      </p>
      <div className="relative mt-3 flex max-w-[58%] flex-col items-start gap-1.5">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0A241F] px-3 py-1.5 text-[11px] font-bold text-[#F7E08B]">
          <Zap className="h-3.5 w-3.5" /> About {SAVINGS_TEST_APY_PCT}% a year lately
        </span>
        <span className="rounded-full border border-[#0A241F]/20 bg-[#0A241F]/[0.06] px-2.5 py-1 text-[9.5px] font-extrabold uppercase tracking-[0.12em] text-[#0A241F]/65">
          Test yield · simulated
        </span>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Owner savings page                                                  */
/* ------------------------------------------------------------------ */

function OwnerSavingsPage() {
  const {
    savings,
    balanceUsd,
    saveToSavings,
    withdrawFromSavings,
    setFamilyPayoutPlan,
    clearFamilyPayoutPlan,
    releaseFamilyPayoutNow,
    simulateSavingsYield,
    txs,
    currency,
    openReceipt,
  } = useWallet();

  const [scope, setScope] = useState<SavingsScope>('personal');
  const [action, setAction] = useState<'save' | 'withdraw'>('save');
  const [amount, setAmount] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [yieldMsg, setYieldMsg] = useState<string | null>(null);

  const [planAmount, setPlanAmount] = useState('20');
  const [planDay, setPlanDay] = useState(() => String(Math.min(28, new Date().getDate())));
  const [planTime, setPlanTime] = useState('09:00');
  const [planError, setPlanError] = useState<string | null>(null);
  const [editingPlan, setEditingPlan] = useState(false);
  const [payoutError, setPayoutError] = useState<string | null>(null);

  const bucket = savings[scope];
  const plan = savings.familyPlan;
  const amountNum = Number(amount);
  const amountValid = Number.isFinite(amountNum) && amountNum > 0;
  const availableToWithdraw = round2(bucket.balanceUsd);
  const projectedMonthly = amountValid ? projectedYield(amountNum, 30) : 0;
  const sevenDay = sevenDayEquivalent(bucket.balanceUsd);

  const safeDay = Number.isFinite(Number(planDay))
    ? Math.max(1, Math.min(28, Math.round(Number(planDay))))
    : 1;
  const safeTime = /^([01]\d|2[0-3]):[0-5]\d$/.test(planTime) ? planTime : '09:00';
  const nextPreview = nextPayoutAt(safeDay, safeTime, new Date());
  const parsedPlanAmount = Number(planAmount);
  const planAmountPreview =
    Number.isFinite(parsedPlanAmount) && parsedPlanAmount > 0 ? round2(parsedPlanAmount) : 0;

  const savingsTxs = txs
    .filter((t) => t.type.startsWith('savings'))
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, 5);

  function switchScope(next: SavingsScope) {
    if (next === scope) return;
    setScope(next);
    setAction('save');
    setAmount('');
    setError(null);
    setYieldMsg(null);
    setPayoutError(null);
    setPlanError(null);
    setEditingPlan(false);
  }

  function switchAction(next: 'save' | 'withdraw') {
    if (next === action) return;
    setAction(next);
    setAmount('');
    setError(null);
    setYieldMsg(null);
    setPlanError(null);
    setPayoutError(null);
  }

  function handleSave(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (!amountValid) {
      setError('Enter an amount greater than $0.00.');
      return;
    }
    const res = saveToSavings(scope, amountNum);
    if (!res.ok) {
      setError(res.error ?? 'Could not save right now.');
      return;
    }
    setAmount('');
  }

  function handleWithdraw(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (!amountValid) {
      setError('Enter an amount greater than $0.00.');
      return;
    }
    const res = withdrawFromSavings(scope, amountNum);
    if (!res.ok) {
      setError(res.error ?? 'Could not withdraw right now.');
      return;
    }
    setAmount('');
  }

  function handleSimulateYield() {
    setYieldMsg(null);
    const res = simulateSavingsYield(scope, 30);
    if (!res.ok) {
      setYieldMsg(res.error ?? 'Could not simulate yield.');
      return;
    }
    setYieldMsg(`Test yield added: +${formatUsd(res.earned ?? 0)} (30 days simulated).`);
  }

  function handlePlanSubmit(event: FormEvent) {
    event.preventDefault();
    setPlanError(null);
    const res = setFamilyPayoutPlan({
      amountUsd: parsedPlanAmount,
      dayOfMonth: Number(planDay),
      time: planTime,
    });
    if (!res.ok) {
      setPlanError(res.error ?? 'Could not save the payout plan.');
      return;
    }
    setEditingPlan(false);
  }

  function startEditPlan() {
    if (!plan) return;
    setPlanAmount(String(plan.amountUsd));
    setPlanDay(String(plan.dayOfMonth));
    setPlanTime(plan.time);
    setPlanError(null);
    setPayoutError(null);
    setEditingPlan(true);
  }

  function handleReleaseNow() {
    setPayoutError(null);
    const res = releaseFamilyPayoutNow();
    if (!res.ok) {
      setPayoutError(res.error ?? 'Could not release the payout.');
    }
  }

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Savings"
        subtitle="Personal & family pots with simulated test yield."
        backHref="/"
        right={<ModeBadge />}
      />

      {/* Personal / Family scope */}
      <div
        role="tablist"
        aria-label="Savings scope"
        className="mb-4 grid grid-cols-2 gap-1 rounded-full border border-black/[0.08] bg-black/[0.045] p-1"
      >
        {(
          [
            { id: 'personal', label: 'Personal' },
            { id: 'family', label: 'Family' },
          ] as const
        ).map((option) => {
          const active = scope === option.id;
          return (
            <button
              key={option.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => switchScope(option.id)}
              className={cn(
                'inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-2.5 text-[12.5px] font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/60',
                active
                  ? 'bg-butter text-[#211905] shadow-glowButter'
                  : 'text-cream-dim hover:text-cream',
              )}
            >
              <PiggyBank className="h-4 w-4" /> {option.label}
            </button>
          );
        })}
      </div>

      <SavingsPotCard
        label={scope === 'personal' ? 'In personal savings' : 'In family savings'}
        balanceUsd={bucket.balanceUsd}
        earnedUsd={bucket.earnedUsd}
      />
      <p className="mt-3 px-2 text-center text-[11.5px] leading-relaxed text-cream-dim">
        What it paid over the last 7 days. It changes, and isn’t a promise.{' '}
        <span className="text-cream-mute">Test yield only.</span>
        {bucket.balanceUsd > 0 ? (
          <span className="mt-0.5 block text-[10.5px] text-cream-mute">
            7-day equivalent at today’s test rate: {formatUsd(sevenDay)}
          </span>
        ) : null}
      </p>

      {/* Save / Withdraw toggle */}
      <div role="tablist" aria-label="Savings action" className="mt-5 grid grid-cols-2 gap-2.5">
        <button
          type="button"
          role="tab"
          aria-selected={action === 'save'}
          onClick={() => switchAction('save')}
          className={cn(
            'flex h-[54px] items-center justify-between rounded-full border pl-5 pr-1.5 text-[14px] font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/60',
            action === 'save'
              ? 'border-butter bg-butter text-[#211905] shadow-glowButter'
              : 'border-black/[0.08] bg-black/[0.045] text-cream-dim hover:bg-black/[0.065]',
          )}
        >
          Save
          <span
            className={cn(
              'flex h-10 w-10 items-center justify-center rounded-full',
              action === 'save' ? 'bg-white text-[#211905]' : 'bg-black/[0.06] text-cream-mute',
            )}
          >
            <ArrowDown className="h-5 w-5" strokeWidth={2.4} />
          </span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={action === 'withdraw'}
          onClick={() => switchAction('withdraw')}
          className={cn(
            'flex h-[54px] items-center justify-between rounded-full border pl-5 pr-1.5 text-[14px] font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/60',
            action === 'withdraw'
              ? 'border-butter bg-butter text-[#211905] shadow-glowButter'
              : 'border-black/[0.08] bg-black/[0.045] text-cream-dim hover:bg-black/[0.065]',
          )}
        >
          Withdraw
          <span
            className={cn(
              'flex h-10 w-10 items-center justify-center rounded-full',
              action === 'withdraw' ? 'bg-white text-[#211905]' : 'bg-black/[0.06] text-cream-mute',
            )}
          >
            <ArrowUp className="h-5 w-5" strokeWidth={2.4} />
          </span>
        </button>
      </div>

      {/* Main form card */}
      <div className="mt-4 rounded-[26px] border border-black/[0.07] bg-surface p-4 shadow-card">
        {action === 'save' ? (
          <form onSubmit={handleSave} noValidate>
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="savings-amount" className="text-[12px] font-semibold text-cream-dim">
                Save from your balance · {formatUsd(balanceUsd)}
              </label>
              <span className="shrink-0 text-[10.5px] font-semibold text-cream-mute">
                {scope === 'personal' ? 'Personal pot' : 'Family pot'}
              </span>
            </div>
            <div className="mt-3 flex items-center gap-2 border-b border-black/[0.07] pb-3">
              <span className="text-[38px] font-semibold leading-none text-cream-mute">$</span>
              <input
                id="savings-amount"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value.replace(/[^0-9.]/g, ''));
                  setError(null);
                }}
                inputMode="decimal"
                placeholder="0.00"
                className="min-w-0 flex-1 bg-transparent text-[40px] font-bold leading-none tracking-[-0.03em] text-cream outline-none placeholder:text-cream-mute/50"
              />
            </div>
            <p className="mt-2.5 text-[11px] leading-relaxed text-cream-mute">
              {amountValid
                ? `Earn about ${formatUsd(projectedMonthly)} a month at today’s test rate, simulated yield, not a promise.`
                : 'Earnings are simulated test yield, it changes and isn’t a promise.'}
            </p>

            {error ? (
              <div
                role="alert"
                className="mt-3 flex items-start gap-2 rounded-2xl border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-[12px] font-semibold leading-relaxed text-[#B91C1C]"
              >
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            ) : null}

            <button type="submit" className="btn-primary mt-4 h-[54px] w-full text-[14.5px]">
              {amountValid ? `Save ${formatUsd(amountNum)}` : 'Save'}
            </button>
          </form>
        ) : scope === 'personal' ? (
          <form onSubmit={handleWithdraw} noValidate>
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="savings-amount" className="text-[12px] font-semibold text-cream-dim">
                Withdraw to Kivo balance · {formatUsd(availableToWithdraw)} available
              </label>
              <button
                type="button"
                onClick={() => {
                  setAmount(String(availableToWithdraw));
                  setError(null);
                }}
                disabled={availableToWithdraw <= 0}
                className="shrink-0 text-[10.5px] font-bold text-butter-300 underline decoration-dotted underline-offset-2 disabled:opacity-40"
              >
                Use max
              </button>
            </div>
            <div className="mt-3 flex items-center gap-2 border-b border-black/[0.07] pb-3">
              <span className="text-[38px] font-semibold leading-none text-cream-mute">$</span>
              <input
                id="savings-amount"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value.replace(/[^0-9.]/g, ''));
                  setError(null);
                }}
                inputMode="decimal"
                placeholder="0.00"
                className="min-w-0 flex-1 bg-transparent text-[40px] font-bold leading-none tracking-[-0.03em] text-cream outline-none placeholder:text-cream-mute/50"
              />
            </div>
            <p className="mt-2.5 text-[11px] leading-relaxed text-cream-mute">
              Moves Test Dollars from Personal savings back to your Kivo balance to spend or send.
              Withdraw anytime, earnings already credited stay included in your balance.
            </p>

            {error ? (
              <div
                role="alert"
                className="mt-3 flex items-start gap-2 rounded-2xl border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-[12px] font-semibold leading-relaxed text-[#B91C1C]"
              >
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            ) : null}

            <button type="submit" className="btn-primary mt-4 h-[54px] w-full text-[14.5px]">
              {amountValid ? `Withdraw ${formatUsd(amountNum)}` : 'Withdraw'}
            </button>
          </form>
        ) : (
          <div>
            <div>
              <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-butter-300">
                Family payout plan
              </p>
              <h3 className="mt-0.5 text-[16px] font-bold text-cream">Withdraw to the Kivo wallet</h3>
            </div>

            {plan && !editingPlan ? (
              <>
                <div className="mt-3 rounded-2xl border border-butter/25 bg-butter/[0.06] p-3.5">
                  <p className="tabular text-[30px] font-extrabold leading-none tracking-[-0.04em] text-cream">
                    {formatUsd(plan.amountUsd)}
                  </p>
                  <p className="mt-1.5 text-[12.5px] font-semibold text-cream">
                    every month on the {ordinal(plan.dayOfMonth)} at {formatPayoutTime(plan.time)}
                  </p>
                  <p className="mt-1 text-[11px] text-cream-dim">
                    Next payout:{' '}
                    <span className="font-bold text-cream">{formatPayoutDateTime(plan.nextRunAt)}</span>
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-cream-mute">
                    Capped by the Family savings balance at payout time. Lands in your Kivo wallet
                    to use, the rest keeps earning test yield.
                  </p>
                  {plan.lastRunAt ? (
                    <p className="mt-1.5 text-[10.5px] text-cream-mute">
                      Last payout: {formatPayoutDateTime(plan.lastRunAt)}
                    </p>
                  ) : null}
                </div>

                {payoutError ? (
                  <div
                    role="alert"
                    className="mt-3 flex items-start gap-2 rounded-2xl border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-[12px] font-semibold leading-relaxed text-[#B91C1C]"
                  >
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{payoutError}</span>
                  </div>
                ) : null}

                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleReleaseNow}
                    className="btn-primary h-11 px-3 text-[12px]"
                  >
                    <Zap className="h-4 w-4" /> Release payout now (test)
                  </button>
                  <button
                    type="button"
                    onClick={startEditPlan}
                    className="btn-secondary h-11 px-3 text-[12px]"
                  >
                    Edit plan
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPayoutError(null);
                    clearFamilyPayoutPlan();
                  }}
                  className="btn-ghost mt-2 h-9 w-full text-[11.5px] text-cream-mute"
                >
                  Remove payout plan
                </button>
                <p className="mt-2 text-[10px] leading-relaxed text-cream-mute">
                  Auto payout runs when Kivo is open at or after the scheduled day &amp; time;
                  background payouts while Kivo is closed are coming soon. Use the test button to
                  simulate the payout firing now.
                </p>
              </>
            ) : (
              <form onSubmit={handlePlanSubmit} className="mt-3 space-y-3" noValidate>
                <div>
                  <label htmlFor="payout-amount" className="label">
                    How much each month (Test Dollars)
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[18px] font-semibold text-cream-mute">
                      $
                    </span>
                    <input
                      id="payout-amount"
                      value={planAmount}
                      onChange={(e) => {
                        setPlanAmount(e.target.value.replace(/[^0-9.]/g, ''));
                        setPlanError(null);
                      }}
                      inputMode="decimal"
                      placeholder="20.00"
                      className="field h-12 pl-8 text-[16px] font-bold"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="payout-day" className="label">
                      Day of each month
                    </label>
                    <select
                      id="payout-day"
                      value={planDay}
                      onChange={(e) => setPlanDay(e.target.value)}
                      className="field h-12 [color-scheme:dark]"
                    >
                      {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => (
                        <option key={d} value={String(d)}>
                          {ordinal(d)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="payout-time" className="label">
                      Time
                    </label>
                    <input
                      id="payout-time"
                      type="time"
                      value={planTime}
                      onChange={(e) => setPlanTime(e.target.value)}
                      className="field h-12 [color-scheme:dark]"
                    />
                  </div>
                </div>

                <p className="rounded-2xl border border-black/[0.07] bg-black/[0.035] px-3.5 py-2.5 text-[11.5px] leading-relaxed text-cream-dim">
                  Next payout:{' '}
                  <span className="font-bold text-cream">{formatPayoutDateTime(nextPreview)}</span>
                  <br />
                  Moves up to <span className="font-bold text-cream">{formatUsd(planAmountPreview)}</span>{' '}
                  from Family savings into your Kivo wallet to use, capped by the balance at
                  payout time.
                </p>

                {planError ? (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-2xl border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-[12px] font-semibold leading-relaxed text-[#B91C1C]"
                  >
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{planError}</span>
                  </div>
                ) : null}

                <div className="flex gap-2">
                  {plan ? (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPlan(false);
                        setPlanError(null);
                      }}
                      className="btn-secondary h-12 flex-1 text-[13px]"
                    >
                      Cancel
                    </button>
                  ) : null}
                  <button type="submit" className="btn-primary h-12 flex-[1.4] text-[13.5px]">
                    {plan ? 'Update payout plan' : 'Save payout plan'}
                  </button>
                </div>
                <p className="text-[10px] leading-relaxed text-cream-mute">
                  Family withdrawals only happen through this monthly payout, there is no free
                  withdraw from Family savings. Auto payout runs when Kivo is open at or after the
                  scheduled time; background payouts while Kivo is closed are coming soon.
                </p>
              </form>
            )}
          </div>
        )}
      </div>

      {/* Test yield fast-forward */}
      <div className="mt-3 rounded-2xl border border-black/[0.06] bg-black/[0.025] px-3.5 py-3">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11.5px] font-bold text-cream">Test yield</p>
            <p className="mt-0.5 text-[10.5px] leading-relaxed text-cream-mute">
              Yield accrues at about {SAVINGS_TEST_APY_PCT}% a year (test). Fast-forward 30 days to
              see it work on the {scope === 'personal' ? 'Personal' : 'Family'} pot.
            </p>
          </div>
          <button
            type="button"
            onClick={handleSimulateYield}
            className="btn-secondary h-9 shrink-0 px-3 text-[11px]"
          >
            <Sparkles className="h-3.5 w-3.5" /> Simulate 30 days
          </button>
        </div>
        {yieldMsg ? (
          <p
            role="status"
            className="mt-2 rounded-xl border border-black/[0.07] bg-black/[0.035] px-3 py-2 text-[11px] leading-relaxed text-cream-dim"
          >
            {yieldMsg}
          </p>
        ) : null}
        <p className="mt-2 text-[10px] leading-relaxed text-cream-mute">
          Test control: simulates 30 days of yield at today’s indicative rate. Not real interest
          and not a promise.
        </p>
      </div>

      {/* Recent savings activity */}
      <section className="mt-6" aria-labelledby="savings-recent-title">
        <div className="mb-2.5 flex items-center justify-between">
          <h2 id="savings-recent-title" className="section-title">
            Savings activity
          </h2>
          <Link
            href="/activity"
            className="text-[12px] font-bold text-butter-300 transition-colors hover:text-butter-300"
          >
            See all
          </Link>
        </div>
        {savingsTxs.length > 0 ? (
          <div className="card divide-y divide-black/[0.07] overflow-hidden py-1">
            {savingsTxs.map((tx) => (
              <TxRow key={tx.id} tx={tx} currency={currency} onOpen={openReceipt} />
            ))}
          </div>
        ) : (
          <div className="card px-4 py-5 text-center text-[12px] leading-relaxed text-cream-mute">
            No savings movements yet, save something to get started.
          </div>
        )}
      </section>

      <p className="mt-5 px-2 text-center text-[10.5px] leading-relaxed text-cream-mute">
        Savings is a test ledger feature: Test Dollars move between your Kivo balance and savings
        pots, with simulated test yield (about {SAVINGS_TEST_APY_PCT}% a year lately, it changes
        and isn’t a promise). No real interest, deposit insurance or investment product is
        involved.
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Dependent read-only Family savings view                             */
/* ------------------------------------------------------------------ */

function DependentSavingsView() {
  const { ownerName, isStandalone, savings } = useWallet();
  const plan = savings.familyPlan;

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Savings"
        subtitle="Family savings view, managed by the owner wallet."
        backHref="/"
        right={<ModeBadge />}
      />

      <SavingsPotCard
        label="In family savings"
        balanceUsd={savings.family.balanceUsd}
        earnedUsd={savings.family.earnedUsd}
      />
      <p className="mt-3 px-2 text-center text-[11.5px] leading-relaxed text-cream-dim">
        What it paid over the last 7 days. It changes, and isn’t a promise.{' '}
        <span className="text-cream-mute">Test yield only.</span>
      </p>

      <section className="card mt-4 p-4" aria-labelledby="dep-family-payout-title">
        <h2 id="dep-family-payout-title" className="text-[13px] font-bold text-cream">
          Family payout to the Kivo wallet
        </h2>
        {plan ? (
          <>
            <p className="mt-2 text-[13.5px] font-bold text-cream">
              {formatUsd(plan.amountUsd)} on the {ordinal(plan.dayOfMonth)} of each month at{' '}
              {formatPayoutTime(plan.time)}
            </p>
            <p className="mt-1 text-[11.5px] text-cream-dim">
              Next payout:{' '}
              <span className="font-bold text-cream">{formatPayoutDateTime(plan.nextRunAt)}</span>
            </p>
            <p className="mt-1.5 text-[11px] leading-relaxed text-cream-mute">
              Capped by the Family savings balance at payout time. It lands in the family Kivo
              wallet to use.
            </p>
          </>
        ) : (
          <p className="mt-1.5 text-[11.5px] leading-relaxed text-cream-dim">
            {isStandalone
              ? 'No family payout plan is set yet.'
              : `${ownerName} hasn’t set a family payout plan yet.`}
          </p>
        )}
      </section>

      <section className="card mt-4 p-4" aria-labelledby="dep-who-savings-title">
        <h2 id="dep-who-savings-title" className="text-[13px] font-bold text-cream">
          Who can move money
        </h2>
        <p className="mt-1.5 text-[11.5px] leading-relaxed text-cream-dim">
          {isStandalone
            ? 'This allowance wallet can view family savings but can’t save or withdraw. Those actions live in the owner wallet.'
            : `Only ${ownerName} can save into savings, withdraw from Personal savings, or change the family payout plan. You can see the family pot and when its next payout lands in the Kivo wallet.`}
        </p>
      </section>

      <Link href="/" className="btn-secondary mt-4 flex h-12 w-full items-center justify-center text-[13.5px]">
        <ArrowLeft className="h-4 w-4" /> Back to Home
      </Link>

      <p className="mt-4 px-2 text-center text-[10.5px] leading-relaxed text-cream-mute">
        Yield shown is simulated test yield (about {SAVINGS_TEST_APY_PCT}% a year lately, it
        changes and isn’t a promise). Test Dollars are demo USD units.
      </p>
    </div>
  );
}

export default function SavingsPage() {
  const { profile } = useWallet();
  if (profile.role === 'dependent') return <DependentSavingsView />;
  return <OwnerSavingsPage />;
}
