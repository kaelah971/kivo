'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  CreditCard,
  Info,
  Loader2,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Wallet,
  X,
} from 'lucide-react';
import DollarCardVisual from '@/components/DollarCardVisual';
import ModeBadge from '@/components/ModeBadge';
import PageHeader from '@/components/PageHeader';
import { Sheet } from '@/components/ui';
import { useWallet } from '@/context/WalletContext';
import { formatUsd, round2 } from '@/lib/currency';
import {
  addOneMonth,
  CARD_DAILY_LIMIT_USD,
  CARD_PROVIDERS,
  providerMark,
  SUBSCRIPTION_CATALOG,
  type SubscriptionPayInput,
} from '@/lib/card';
import { avatarFor, cn } from '@/lib/format';

const CARD_FEATURES = ['Top up from Kivo', 'Up to $150 a day', 'Freeze in one tap', 'One ID check'];
const TOP_UP_PRESETS = [10, 25, 50, 100];

function formatDue(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

/* ------------------------------------------------------------------ */
/* Dependent guard                                                     */
/* ------------------------------------------------------------------ */

function CardGuard() {
  const { ownerName, isStandalone } = useWallet();
  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Dollar Card"
        subtitle="A test card for subscriptions, managed by the owner wallet."
        backHref="/"
        right={<ModeBadge />}
      />
      <section className="card p-5">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-butter/25 bg-butter/10 text-butter-300">
          <CreditCard className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-[22px] font-bold leading-tight tracking-[-0.03em] text-cream">
          {isStandalone
            ? 'Dollar Card isn’t part of this allowance wallet'
            : `Kivo Dollar Card is managed by ${ownerName}`}
        </h2>
        <p className="mt-2 text-[12.5px] leading-relaxed text-cream-dim">
          {isStandalone
            ? 'This device holds only your scoped allowance key. The family Dollar Card and its subscriptions live in the owner wallet.'
            : 'Only the owner wallet can get the test card, top it up from Kivo balance, freeze it or pay subscriptions. Your allowance key still works for Scan to pay.'}
        </p>
      </section>
      <Link href="/" className="btn-secondary mt-4 h-12 w-full text-[13.5px]">
        <ArrowLeft className="h-4 w-4" /> Back to Home
      </Link>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Owner Dollar Card page                                              */
/* ------------------------------------------------------------------ */

function OwnerCardPage() {
  const {
    ownerName,
    balanceUsd,
    card,
    subscriptions,
    cardSpentTodayUsd,
    cardRemainingTodayUsd,
    issueCard,
    topUpCard,
    setCardFrozen,
    paySubscription,
    removeSubscription,
  } = useWallet();

  /* Get card / one ID check */
  const [setupOpen, setSetupOpen] = useState(false);
  const [setupName, setSetupName] = useState(ownerName);
  const [setupBusy, setSetupBusy] = useState(false);
  const [setupError, setSetupError] = useState<string | null>(null);

  /* Top up */
  const [topUpOpen, setTopUpOpen] = useState(false);
  const [topUpAmount, setTopUpAmount] = useState('25');
  const [topUpError, setTopUpError] = useState<string | null>(null);

  /* Subscription payment confirmation */
  const [activePlan, setActivePlan] = useState<SubscriptionPayInput | null>(null);
  const [subBusy, setSubBusy] = useState(false);
  const [subError, setSubError] = useState<string | null>(null);

  const dailyLimit = card?.dailyLimitUsd ?? CARD_DAILY_LIMIT_USD;
  const dailyPct = Math.min(100, Math.max(0, (cardSpentTodayUsd / dailyLimit) * 100));

  const topUpValue = Number(topUpAmount);
  const topUpValid = Number.isFinite(topUpValue) && topUpValue > 0;
  const topUpAfter = round2((card?.balanceUsd ?? 0) + (topUpValid ? topUpValue : 0));

  const activePalette = activePlan ? avatarFor(activePlan.provider) : { bg: '#F9E7A4', fg: '#4A3905' };
  const activeIsExisting = activePlan
    ? subscriptions.some((s) => s.serviceId === activePlan.serviceId)
    : false;
  const nextDuePreview = formatDue(addOneMonth(new Date()).toISOString());

  function openSetup() {
    setSetupName(card?.holderName ?? ownerName);
    setSetupError(null);
    setSetupOpen(true);
  }

  async function handleSetupSubmit(event: FormEvent) {
    event.preventDefault();
    setSetupError(null);
    const clean = setupName.trim();
    if (clean.length < 2) {
      setSetupError('Enter the name to print on the card.');
      return;
    }
    setSetupBusy(true);
    const res = await issueCard({ holderName: clean });
    setSetupBusy(false);
    if (!res.ok) {
      setSetupError(res.error ?? 'Could not issue your test card.');
      return;
    }
    setSetupOpen(false);
  }

  function openTopUp() {
    setTopUpAmount('25');
    setTopUpError(null);
    setTopUpOpen(true);
  }

  function handleTopUpSubmit(event: FormEvent) {
    event.preventDefault();
    setTopUpError(null);
    if (!topUpValid) {
      setTopUpError('Enter an amount greater than $0.00.');
      return;
    }
    const res = topUpCard(round2(topUpValue));
    if (!res.ok) {
      setTopUpError(res.error ?? 'Could not top up your card.');
      return;
    }
    setTopUpOpen(false);
  }

  function openPlan(plan: SubscriptionPayInput) {
    setSubError(null);
    setSubBusy(false);
    setActivePlan(plan);
  }

  async function handlePaySubscription() {
    if (!activePlan || subBusy) return;
    setSubError(null);
    setSubBusy(true);
    const res = await paySubscription(activePlan);
    setSubBusy(false);
    if (res.ok) {
      setActivePlan(null);
      return;
    }
    setSubError(res.reason ?? res.error ?? 'Card payment could not be completed.');
  }

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Dollar Card"
        subtitle="A test card for subscriptions, topped up from your Kivo balance."
        backHref="/"
        right={<ModeBadge />}
      />

      {!card ? (
        <>
          {/* Hero */}
          <section className="relative overflow-hidden rounded-[28px] border border-butter/25 bg-gradient-to-b from-butter/[0.12] via-butter/[0.04] to-transparent p-4">
            <p className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-butter-300">
              Kivo Dollar Card
            </p>
            <h2 className="mt-1 text-[31px] font-extrabold leading-[1.03] tracking-[-0.045em] text-cream">
              Dollars for subscriptions, <span className="text-butter-300">anywhere.</span>
            </h2>
            <p className="mt-2.5 text-[12.5px] leading-relaxed text-cream-dim">
              One test card for DSTV, Netflix, Spotify &amp; more. Top up from your Kivo balance,
              pay monthly subscriptions and freeze it in one tap.
            </p>

            <div className="mt-4">
              <DollarCardVisual issued={false} holder={ownerName} />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2" aria-label="Dollar Card features">
              {CARD_FEATURES.map((feature) => (
                <span
                  key={feature}
                  className="inline-flex items-center justify-center rounded-full border border-black/[0.08] bg-black/[0.045] px-3 py-2 text-center text-[12px] font-semibold text-cream"
                >
                  {feature}
                </span>
              ))}
            </div>

            <button
              type="button"
              onClick={openSetup}
              className="btn-primary mt-4 h-[54px] w-full text-[15px]"
            >
              Get my card <ArrowRight className="h-4 w-4" />
            </button>

            <p className="mt-3 px-1 text-center text-[10.5px] leading-relaxed text-cream-mute">
              Virtual test card for subscriptions. No card issuer partner yet, real card issuing
              with a licensed partner is coming soon. Kivo covers the card fee. Your main balance
              stays in your Kivo wallet until you top up.
            </p>
          </section>

          {/* Honest test-card note */}
          <section className="card mt-4 p-4" aria-labelledby="card-coming-soon-title">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-butter/25 bg-butter/10 text-butter-300">
                <Sparkles className="h-[18px] w-[18px]" />
              </span>
              <div className="min-w-0">
                <h2 id="card-coming-soon-title" className="text-[13px] font-bold text-cream">
                  Test card in demo &amp; live, real issuing coming soon
                </h2>
                <p className="mt-1 text-[11.5px] leading-relaxed text-cream-dim">
                  Kivo doesn’t have a card issuer or card network partner yet, so this card is a
                  test in both the demo wallet and the live app. Top-ups and subscription payments
                  are simulated Test Dollar ledger entries, no real card charge and never a Fiber
                  payment. Real virtual card issuing with a licensed partner is coming soon.
                </p>
              </div>
            </div>
          </section>

          {/* Providers preview */}
          <section className="mt-4" aria-labelledby="card-providers-title">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <h2 id="card-providers-title" className="section-title">
                Built for subscriptions
              </h2>
              <span className="text-[10.5px] font-semibold text-cream-mute">
                Sample prices in Test Dollars
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {CARD_PROVIDERS.map((provider) => {
                const colors = avatarFor(provider);
                return (
                  <span
                    key={provider}
                    className="inline-flex items-center gap-2 rounded-full border border-black/[0.08] bg-black/[0.035] py-1.5 pl-1.5 pr-3 text-[11.5px] font-bold text-cream-dim"
                  >
                    <span
                      className="flex h-6 w-6 items-center justify-center rounded-full text-[8.5px] font-extrabold"
                      style={{ backgroundColor: colors.bg, color: colors.fg }}
                    >
                      {providerMark(provider)}
                    </span>
                    {provider}
                  </span>
                );
              })}
            </div>
          </section>
        </>
      ) : (
        <>
          {/* Issued card */}
          <DollarCardVisual
            issued
            holder={card.holderName}
            balanceUsd={card.balanceUsd}
            last4={card.last4}
            expiry={card.expiry}
            frozen={card.frozen}
          />

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="chip border-mint/25 bg-mint/10 text-mint">
              <Check className="h-3 w-3" /> ID check done (test)
            </span>
            <span className="chip">Up to {formatUsd(dailyLimit)} a day</span>
            <span className={cn('chip', card.frozen ? 'border-warn/30 bg-warn/10 text-warn' : '')}>
              <span
                className={cn('h-1.5 w-1.5 rounded-full', card.frozen ? 'bg-warn' : 'bg-mint')}
              />
              {card.frozen ? 'Frozen' : 'Active'}
            </span>
          </div>

          {card.frozen ? (
            <p className="mt-3 flex items-start gap-2 rounded-2xl border border-warn/30 bg-warn/10 px-3.5 py-2.5 text-[11.5px] font-semibold leading-relaxed text-warn">
              <Snowflake className="mt-0.5 h-4 w-4 shrink-0" />
              <span>Card frozen, every subscription payment is refused until you unfreeze it.</span>
            </p>
          ) : null}

          {/* Actions */}
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={openTopUp}
              className="btn-primary h-12 px-3 text-[12.5px]"
            >
              <Plus className="h-4 w-4" /> Top up from Kivo
            </button>
            <button
              type="button"
              onClick={() => setCardFrozen(!card.frozen)}
              className="btn-secondary h-12 px-3 text-[12.5px]"
            >
              <Snowflake className="h-4 w-4 text-butter-300" />
              {card.frozen ? 'Unfreeze card' : 'Freeze card'}
            </button>
          </div>

          {/* Balances + daily limit */}
          <section className="card mt-4 p-4" aria-label="Dollar Card balances and daily limit">
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-2xl border border-black/[0.06] bg-black/[0.035] px-3 py-2.5">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-cream-mute">
                  Card balance
                </p>
                <p className="tabular mt-1 text-[18px] font-bold text-cream">
                  {formatUsd(card.balanceUsd)}
                </p>
              </div>
              <div className="rounded-2xl border border-black/[0.06] bg-black/[0.035] px-3 py-2.5">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-cream-mute">
                  Kivo balance
                </p>
                <p className="tabular mt-1 text-[18px] font-bold text-cream">
                  {formatUsd(balanceUsd)}
                </p>
              </div>
            </div>

            <div className="mt-3.5">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-[11.5px] font-bold text-cream">
                  Spent today on card{' '}
                  <span className="font-semibold text-cream-dim">
                    {formatUsd(cardSpentTodayUsd)} of {formatUsd(dailyLimit)}
                  </span>
                </p>
                <p className="shrink-0 text-[11px] font-semibold text-cream-mute">
                  {formatUsd(cardRemainingTodayUsd)} left today
                </p>
              </div>
              <div
                className="mt-2 h-2 overflow-hidden rounded-full bg-black/[0.065]"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={dailyLimit}
                aria-valuenow={Math.min(cardSpentTodayUsd, dailyLimit)}
                aria-label="Daily card limit used"
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-butter-400 to-butter-600 transition-all duration-500"
                  style={{ width: `${Math.max(dailyPct, dailyPct > 0 ? 4 : 0)}%` }}
                />
              </div>
            </div>

            <p className="mt-3 flex items-start gap-2 rounded-2xl border border-black/[0.06] bg-black/[0.025] px-3 py-2.5 text-[10.5px] leading-relaxed text-cream-mute">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                Test card · issuer coming soon. There is no real card network or issuer yet, so
                top-ups and subscription payments are simulated Test Dollar ledger entries in both
                demo and live mode, never a real card charge and never a Fiber payment. Real
                virtual card issuing with a licensed partner is coming soon.
              </span>
            </p>
          </section>

          {/* My subscriptions */}
          <section className="mt-5" aria-labelledby="my-subs-title">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <h2 id="my-subs-title" className="section-title">
                My subscriptions
              </h2>
              <span className="text-[11px] font-semibold text-cream-mute">
                {subscriptions.length} active
              </span>
            </div>

            {subscriptions.length > 0 ? (
              <div className="space-y-2.5">
                {subscriptions.map((sub) => {
                  const colors = avatarFor(sub.provider);
                  return (
                    <div key={sub.id} className="card px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <span
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-[11px] font-extrabold"
                          style={{ backgroundColor: colors.bg, color: colors.fg }}
                        >
                          {providerMark(sub.provider)}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13.5px] font-bold text-cream">{sub.name}</p>
                          <p className="mt-0.5 text-[11px] text-cream-mute">
                            {formatUsd(sub.amountUsd)} / month · next {formatDue(sub.nextDueAt)}
                          </p>
                          <p className="mt-0.5 flex items-center gap-1 text-[10px] font-semibold text-butter-300">
                            <CalendarDays className="h-3 w-3" /> Auto-renew coming soon · pay each
                            cycle in one tap
                          </p>
                        </div>
                      </div>
                      <div className="mt-3 flex gap-2">
                        <button
                          type="button"
                          onClick={() => openPlan(sub)}
                          className="btn-secondary h-9 flex-1 px-3 text-[11.5px]"
                        >
                          <CreditCard className="h-3.5 w-3.5" /> Pay now with card
                        </button>
                        <button
                          type="button"
                          onClick={() => removeSubscription(sub.id)}
                          aria-label={`Remove ${sub.name} subscription`}
                          className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full border border-black/[0.08] bg-black/[0.035] px-3.5 text-[11.5px] font-bold text-cream-dim transition-colors hover:border-danger/30 hover:bg-danger/10 hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/60"
                        >
                          <X className="h-3.5 w-3.5" /> Remove
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-[24px] border border-dashed border-black/[0.12] bg-black/[0.025] px-4 py-5 text-center">
                <p className="text-[13px] font-bold text-cream">No subscriptions yet</p>
                <p className="mx-auto mt-1 max-w-[280px] text-[11.5px] leading-relaxed text-cream-mute">
                  Pick DSTV, Netflix, Spotify or another plan below, its first month is paid with
                  your test card.
                </p>
              </div>
            )}
          </section>

          {/* Catalog */}
          <section className="mt-6" aria-labelledby="add-subs-title">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <h2 id="add-subs-title" className="section-title">
                Add a subscription
              </h2>
              <span className="text-[10.5px] font-semibold text-cream-mute">
                Sample monthly Test Dollar prices
              </span>
            </div>
            <div className="space-y-2">
              {SUBSCRIPTION_CATALOG.map((plan) => {
                const colors = avatarFor(plan.provider);
                return (
                  <button
                    key={plan.serviceId}
                    type="button"
                    onClick={() => openPlan(plan)}
                    className="group flex w-full items-center gap-3 rounded-2xl border border-black/[0.07] bg-surface px-3.5 py-3 text-left transition-all hover:bg-surface-2 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/60"
                  >
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-[11px] font-extrabold"
                      style={{ backgroundColor: colors.bg, color: colors.fg }}
                    >
                      {providerMark(plan.provider)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-bold text-cream">
                        {plan.name}
                      </span>
                      <span className="mt-0.5 block truncate text-[10.5px] text-cream-mute">
                        {plan.provider} · {plan.category} · billed monthly
                      </span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="tabular block text-[13px] font-bold text-cream">
                        {formatUsd(plan.amountUsd)}
                      </span>
                      <span className="mt-0.5 inline-flex items-center gap-1 text-[9.5px] font-bold uppercase tracking-[0.1em] text-butter-300">
                        <Plus className="h-3 w-3" /> Subscribe
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="mt-3 px-1 text-[10.5px] leading-relaxed text-cream-mute">
              Sample prices in Test Dollars for the test card, not live merchant tariffs. In the
              full product, subscriptions renew automatically each cycle; background auto-renew
              and real merchant billing are coming soon. Today you pay each cycle in one tap with
              the test card.
            </p>
          </section>
        </>
      )}

      {/* ------------------------------------------------------------ */}
      {/* One ID check sheet (test) → issues the test card              */}
      {/* ------------------------------------------------------------ */}
      <Sheet open={setupOpen} onClose={() => !setupBusy && setSetupOpen(false)} title="One ID check">
        <form onSubmit={handleSetupSubmit} className="space-y-4 pb-1" noValidate>
          <div className="text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-butter/30 bg-butter/10 text-butter-300">
              <ShieldCheck className="h-7 w-7" strokeWidth={1.9} />
            </span>
            <h2 className="mt-3 text-[21px] font-bold tracking-[-0.02em] text-cream">
              Get your test Dollar Card
            </h2>
            <p className="mx-auto mt-1.5 max-w-[310px] text-[12px] leading-relaxed text-cream-dim">
              In the full product a licensed issuer verifies your ID here. For now this is a
              simulated test check, no documents, no real KYC, no issuer.
            </p>
          </div>

          <div>
            <label htmlFor="card-holder" className="label">
              Name on card
            </label>
            <input
              id="card-holder"
              value={setupName}
              onChange={(e) => setSetupName(e.target.value)}
              placeholder="e.g. Amara Okafor"
              maxLength={40}
              autoComplete="name"
              className="field h-12 text-[14px]"
            />
          </div>

          <ul className="space-y-2 rounded-2xl border border-black/[0.07] bg-black/[0.035] px-3.5 py-3 text-[11.5px] leading-relaxed text-cream-dim">
            <li className="flex items-start gap-2">
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-mint" />
              Simulated ID check (test), one tap, no documents.
            </li>
            <li className="flex items-start gap-2">
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-mint" />
              Up to {formatUsd(CARD_DAILY_LIMIT_USD)} a day · freeze in one tap · top up from Kivo
              balance.
            </li>
            <li className="flex items-start gap-2">
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-mint" />
              Test card only, real card issuing with a licensed partner is coming soon.
            </li>
          </ul>

          {setupError ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-2xl border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-[12px] font-semibold leading-relaxed text-[#B91C1C]"
            >
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{setupError}</span>
            </div>
          ) : null}

          <button
            type="submit"
            disabled={setupBusy}
            className="btn-primary h-[52px] w-full text-[14px]"
          >
            {setupBusy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ShieldCheck className="h-[18px] w-[18px]" />
            )}
            {setupBusy ? 'Running test check…' : 'Run test ID check & get card'}
          </button>
          <button
            type="button"
            onClick={() => setSetupOpen(false)}
            disabled={setupBusy}
            className="btn-ghost h-11 w-full text-[13px]"
          >
            Not now
          </button>
        </form>
      </Sheet>

      {/* ------------------------------------------------------------ */}
      {/* Top up from Kivo balance                                      */}
      {/* ------------------------------------------------------------ */}
      <Sheet
        open={topUpOpen && !!card}
        onClose={() => setTopUpOpen(false)}
        title="Top up from Kivo"
      >
        {card ? (
          <form onSubmit={handleTopUpSubmit} className="space-y-4 pb-1" noValidate>
            <div className="grid grid-cols-2 gap-2 text-center">
              <div className="rounded-2xl border border-black/[0.06] bg-black/[0.035] px-3 py-2.5">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-cream-mute">
                  From Kivo balance
                </p>
                <p className="tabular mt-1 text-[16px] font-bold text-cream">
                  {formatUsd(balanceUsd)}
                </p>
              </div>
              <div className="rounded-2xl border border-butter/20 bg-butter/[0.07] px-3 py-2.5">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-butter-300">
                  Card balance now
                </p>
                <p className="tabular mt-1 text-[16px] font-bold text-cream">
                  {formatUsd(card.balanceUsd)}
                </p>
              </div>
            </div>

            <div>
              <label htmlFor="card-topup-amount" className="label">
                Top-up amount (Test Dollars)
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[22px] font-semibold text-cream-mute">
                  $
                </span>
                <input
                  id="card-topup-amount"
                  value={topUpAmount}
                  onChange={(e) => {
                    setTopUpAmount(e.target.value.replace(/[^0-9.]/g, ''));
                    setTopUpError(null);
                  }}
                  inputMode="decimal"
                  placeholder="25.00"
                  className="field h-14 pl-9 pr-4 text-[24px] font-bold tracking-[-0.02em]"
                />
              </div>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {TOP_UP_PRESETS.map((value) => {
                  const active = topUpValid && Math.abs(topUpValue - value) < 0.005;
                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() => {
                        setTopUpAmount(String(value));
                        setTopUpError(null);
                      }}
                      className={cn(
                        'rounded-full border px-3 py-1.5 text-[11.5px] font-bold transition-colors',
                        active
                          ? 'border-butter/60 bg-butter/15 text-butter-300'
                          : 'border-black/[0.08] bg-black/[0.035] text-cream-dim hover:bg-black/[0.065] hover:text-cream',
                      )}
                    >
                      ${value}
                    </button>
                  );
                })}
              </div>
            </div>

            <p className="flex items-start gap-2 rounded-2xl border border-black/[0.07] bg-black/[0.035] px-3.5 py-2.5 text-[11px] leading-relaxed text-cream-dim">
              <Wallet className="mt-0.5 h-3.5 w-3.5 shrink-0 text-butter-300" />
              <span>
                Card balance after top-up:{' '}
                <span className="font-bold text-cream">{formatUsd(topUpAfter)}</span>. Moves Test
                Dollars from your Kivo balance to your test card ledger, not a real card deposit
                and not a Fiber payment.
              </span>
            </p>

            {topUpError ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-2xl border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-[12px] font-semibold leading-relaxed text-[#B91C1C]"
              >
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{topUpError}</span>
              </div>
            ) : null}

            <button
              type="submit"
              disabled={!topUpValid}
              className="btn-primary h-[52px] w-full text-[14px]"
            >
              <Plus className="h-4 w-4" />
              Top up {topUpValid ? formatUsd(round2(topUpValue)) : ''} from Kivo
            </button>

            <p className="text-center text-[10.5px] leading-relaxed text-cream-mute">
              Need more Test Dollars?{' '}
              <Link href="/faucet" className="font-bold text-butter-300 underline decoration-dotted underline-offset-2">
                Add from the faucet
              </Link>
              .
            </p>
          </form>
        ) : null}
      </Sheet>

      {/* ------------------------------------------------------------ */}
      {/* Subscription payment sheet                                    */}
      {/* ------------------------------------------------------------ */}
      <Sheet
        open={activePlan !== null && !!card}
        onClose={() => {
          if (!subBusy) {
            setActivePlan(null);
            setSubError(null);
          }
        }}
        title={activeIsExisting ? 'Pay subscription again' : 'Pay with test card'}
      >
        {activePlan && card ? (
          <div className="space-y-4 pb-1">
            <div className="text-center">
              <span
                className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl text-[15px] font-extrabold"
                style={{ backgroundColor: activePalette.bg, color: activePalette.fg }}
              >
                {providerMark(activePlan.provider)}
              </span>
              <h2 className="mt-3 text-[21px] font-bold leading-tight tracking-[-0.02em] text-cream">
                {activePlan.name}
              </h2>
              <p className="mt-0.5 text-[12px] text-cream-mute">
                {activePlan.provider} · {activeIsExisting ? 'monthly renewal' : 'first month'} ·
                test card
              </p>
              <p className="tabular mt-3 text-[38px] font-semibold leading-none tracking-[-0.045em] text-cream">
                {formatUsd(activePlan.amountUsd)}
              </p>
              <p className="mt-1.5 text-[11px] font-medium text-cream-mute">
                Test Dollars · sample monthly price
              </p>
            </div>

            <div className="rounded-2xl border border-black/[0.07] bg-black/[0.035] px-3.5 py-3 text-[12px] leading-relaxed">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-cream-mute">Pay from</span>
                <span className="font-bold text-cream">
                  Kivo Dollar Card ···· {card.last4} (test)
                </span>
              </div>
              <div className="mt-1.5 flex items-center justify-between gap-2">
                <span className="font-semibold text-cream-mute">Card balance</span>
                <span className="tabular font-bold text-cream">{formatUsd(card.balanceUsd)}</span>
              </div>
              <div className="mt-1.5 flex items-center justify-between gap-2">
                <span className="font-semibold text-cream-mute">Daily limit left</span>
                <span className="tabular font-bold text-cream">
                  {formatUsd(cardRemainingTodayUsd)} of {formatUsd(card.dailyLimitUsd)}
                </span>
              </div>
              <div className="mt-1.5 flex items-center justify-between gap-2">
                <span className="font-semibold text-cream-mute">Next due date</span>
                <span className="font-bold text-cream">{nextDuePreview}</span>
              </div>
            </div>

            {card.frozen ? (
              <p className="flex items-start gap-2 rounded-2xl border border-warn/30 bg-warn/10 px-3.5 py-2.5 text-[11.5px] font-semibold leading-relaxed text-warn">
                <Snowflake className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Your card is frozen. Unfreeze it in one tap on the Dollar Card page, or try now
                  to see the refusal logged.
                </span>
              </p>
            ) : null}

            {subError ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-2xl border border-danger/30 bg-danger/10 px-3.5 py-3 text-[12.5px] font-semibold leading-relaxed text-[#B91C1C]"
              >
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{subError}</span>
              </div>
            ) : null}

            <button
              type="button"
              onClick={() => void handlePaySubscription()}
              disabled={subBusy}
              className="btn-primary h-[52px] w-full text-[14px]"
            >
              {subBusy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CreditCard className="h-4 w-4" />
              )}
              {subBusy
                ? 'Running test card check…'
                : `Pay ${formatUsd(activePlan.amountUsd)} with test card`}
            </button>

            <p className="flex items-start gap-2 px-1 text-[10.5px] leading-relaxed text-cream-mute">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                Card checks run before the simulated charge: card not frozen, inside the daily
                limit, and enough card balance. A refused payment moves $0.00 and still logs a
                receipt. Test card only, real issuing is coming soon.
              </span>
            </p>
          </div>
        ) : null}
      </Sheet>

      <p className="mt-5 px-2 text-center text-[10.5px] leading-relaxed text-cream-mute">
        Kivo Dollar Card is a test card in demo and live mode · no real issuer or card network yet.
        <br />
        Test Dollars are demo USD units, not real money.
      </p>
    </div>
  );
}

export default function CardPage() {
  const { profile } = useWallet();
  if (profile.role === 'dependent') return <CardGuard />;
  return <OwnerCardPage />;
}
