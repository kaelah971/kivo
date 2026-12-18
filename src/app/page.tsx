'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  ChevronRight,
  CreditCard,
  PiggyBank,
  Plus,
  Snowflake,
  SlidersHorizontal,
  Store,
} from 'lucide-react';
import AddMoneySheet from '@/components/AddMoneySheet';
import BalanceCard from '@/components/BalanceCard';
import CashOutSheet from '@/components/CashOutSheet';
import CurrencySelector from '@/components/CurrencySelector';
import DependentHome from '@/components/DependentHome';
import KivoMark from '@/components/KivoMark';
import ModeBadge from '@/components/ModeBadge';
import SendAgainRow from '@/components/SendAgainRow';
import TxRow from '@/components/TxRow';
import { useWallet } from '@/context/WalletContext';
import { formatRuleUsd, formatUsd } from '@/lib/currency';
import { formatPayoutTime, ordinal } from '@/lib/savings';
import {
  avatarFor,
  cn,
  initials,
  isKeyExpired,
  keyProgressPct,
  keyRemaining,
  periodLabel,
} from '@/lib/format';

export default function HomePage() {
  const { profile } = useWallet();
  if (profile.role === 'dependent') return <DependentHome />;
  return <OwnerHome />;
}

function OwnerHome() {
  const {
    keys,
    rules,
    txs,
    openReceipt,
    currency,
    card,
    subscriptions,
    savings,
    shop,
    shopSalesTodayUsd,
    shopSalesTodayCount,
  } = useWallet();

  const [addMoneyOpen, setAddMoneyOpen] = useState(false);
  const [cashOutOpen, setCashOutOpen] = useState(false);

  const allowances = keys.filter((k) => k.kind === 'allowance');
  const featured =
    allowances.find((k) => !k.frozen && !isKeyExpired(k)) ?? allowances[0] ?? null;
  const recent = [...txs]
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, 3);

  return (
    <div className="animate-fade-up space-y-6">
      {/* Header */}
      <header className="flex items-center justify-between gap-2">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/60"
        >
          <KivoMark className="h-8 w-8" />
          <span className="text-[23px] font-extrabold tracking-[-0.04em] text-cream">kivo</span>
        </Link>
        <div className="flex items-center gap-2">
          <ModeBadge />
          <CurrencySelector />
        </div>
      </header>

      <BalanceCard onAddMoney={() => setAddMoneyOpen(true)} />

      {/* Money rails: Add money (receive on Fiber) + Cash out (roadmap, demo mode) */}
      <section aria-label="Add money and cash out" className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => setAddMoneyOpen(true)}
          className="card relative overflow-hidden p-4 text-left transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/60"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl border border-mint/25 bg-mint/10 text-mint">
            <ArrowDownToLine className="h-[18px] w-[18px]" />
          </span>
          <span className="mt-3 block text-[14px] font-bold text-cream">Add money</span>
          <span className="mt-0.5 block text-[11px] leading-snug text-cream-mute">
            Send on Fiber to your address
          </span>
        </button>
        <button
          type="button"
          onClick={() => setCashOutOpen(true)}
          className="card relative overflow-hidden p-4 text-left transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/60"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl border border-butter/25 bg-butter/10 text-butter-300">
            <ArrowUpFromLine className="h-[18px] w-[18px]" />
          </span>
          <span className="mt-3 flex items-center gap-1.5 text-[14px] font-bold text-cream">
            Cash out
            <span className="rounded-full border border-warn/30 bg-warn/10 px-1.5 py-px text-[8.5px] font-bold uppercase tracking-[0.08em] text-warn">
              Soon
            </span>
          </span>
          <span className="mt-0.5 block text-[11px] leading-snug text-cream-mute">
            To your bank or mobile money
          </span>
        </button>
      </section>

      {/* Kivo Dollar Card (test) */}
      <section aria-labelledby="dollar-card-title">
        <Link
          href="/card"
          className="card relative block overflow-hidden p-4 transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/60"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full bg-butter/[0.14] blur-[38px]"
          />
          <div className="relative flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-butter/25 bg-butter/10 text-butter-300">
                <CreditCard className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-butter-300">
                  Kivo Dollar Card · Test
                </p>
                <h2 id="dollar-card-title" className="mt-0.5 truncate text-[14px] font-bold text-cream">
                  {card ? `Card balance ${formatUsd(card.balanceUsd)}` : 'Pay DSTV, Netflix & more'}
                </h2>
                <p className="mt-0.5 text-[11px] leading-snug text-cream-mute">
                  {card
                    ? `${card.frozen ? 'Frozen' : 'Active'} · ${subscriptions.length} subscription${
                        subscriptions.length === 1 ? '' : 's'
                      } · real issuing coming soon`
                    : 'Top up from Kivo, freeze in one tap. Real card issuing coming soon.'}
                </p>
              </div>
            </div>
            <span className="inline-flex shrink-0 items-center gap-0.5 text-[12px] font-bold text-butter-300">
              {card ? 'Open' : 'Get card'} <ChevronRight className="h-4 w-4" />
            </span>
          </div>
        </Link>
      </section>

      {/* Savings (personal + family, test yield) */}
      <section aria-labelledby="savings-home-title">
        <Link
          href="/savings"
          className="card relative block overflow-hidden p-4 transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/60"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full bg-mint/[0.14] blur-[38px]"
          />
          <div className="relative flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-mint/25 bg-mint/10 text-mint">
                <PiggyBank className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-mint-300">
                  Savings · test yield
                </p>
                <h2
                  id="savings-home-title"
                  className="mt-0.5 truncate text-[14px] font-bold text-cream"
                >
                  Personal {formatUsd(savings.personal.balanceUsd)} · Family{' '}
                  {formatUsd(savings.family.balanceUsd)}
                </h2>
                <p className="mt-0.5 truncate text-[11px] leading-snug text-cream-mute">
                  {savings.familyPlan
                    ? `Family payout ${formatUsd(savings.familyPlan.amountUsd)} on the ${ordinal(savings.familyPlan.dayOfMonth)} at ${formatPayoutTime(savings.familyPlan.time)}`
                    : 'About 1.2% a year lately (test) · personal + family pots'}
                </p>
              </div>
            </div>
            <span className="inline-flex shrink-0 items-center gap-0.5 text-[12px] font-bold text-butter-300">
              Open <ChevronRight className="h-4 w-4" />
            </span>
          </div>
        </Link>
      </section>

      {/* Kivo Shop (test shop) */}
      <section aria-labelledby="shop-home-title">
        <Link
          href="/shop"
          className="card relative block overflow-hidden p-4 transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/60"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full bg-[#C9E4FF]/[0.12] blur-[38px]"
          />
          <div className="relative flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#C9E4FF]/25 bg-[#C9E4FF]/10 text-[#C9E4FF]">
                <Store className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#C9E4FF]/80">
                  Kivo Shop · Test shop
                </p>
                <h2 id="shop-home-title" className="mt-0.5 truncate text-[14px] font-bold text-cream">
                  {shop
                    ? `${shop.name} · ${formatUsd(shopSalesTodayUsd)} taken today`
                    : 'Open a shop while family helps'}
                </h2>
                <p className="mt-0.5 truncate text-[11px] leading-snug text-cream-mute">
                  {shop
                    ? `${shopSalesTodayCount} payment${shopSalesTodayCount === 1 ? '' : 's'} today · ${
                        shop.paused ? 'Paused' : 'Open'
                      } · ${shop.terminals.length > 0 ? 'terminal paired' : 'no terminal yet'}`
                    : 'Take payments with limits · money lands in your Kivo wallet · real acquiring coming soon'}
                </p>
              </div>
            </div>
            <span className="inline-flex shrink-0 items-center gap-0.5 text-[12px] font-bold text-butter-300">
              {shop ? 'Open' : 'Set up'} <ChevronRight className="h-4 w-4" />
            </span>
          </div>
        </Link>
      </section>

      {/* Send again */}
      <section aria-labelledby="send-again-title">
        <div className="mb-2.5 flex items-center justify-between">
          <h2 id="send-again-title" className="section-title">
            Send again
          </h2>
          <Link
            href="/pay"
            className="text-[12px] font-bold text-butter-300 transition-colors hover:text-butter"
          >
            Scan to pay
          </Link>
        </div>
        <SendAgainRow />
      </section>

      {/* Active allowances */}
      <section aria-labelledby="allowances-title">
        <div className="mb-2.5 flex items-center justify-between">
          <h2 id="allowances-title" className="section-title">
            Active allowances
          </h2>
          <Link
            href="/keys"
            className="inline-flex items-center gap-0.5 text-[12px] font-bold text-butter-300 transition-colors hover:text-butter"
          >
            Manage keys <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {featured ? (
          <Link
            href="/keys"
            className="card block p-4 transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/60"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-[13px] font-extrabold"
                  style={{
                    backgroundColor: avatarFor(featured.label).bg,
                    color: avatarFor(featured.label).fg,
                  }}
                >
                  {initials(featured.label)}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-bold text-cream">{featured.label}</p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[11px] text-cream-mute">
                    <span>
                      {featured.period === 'weekly' ? 'Weekly allowance' : 'Daily allowance'} ·{' '}
                      {formatUsd(featured.maxPerTapUsd)} max / tap
                    </span>
                    {featured.frozen ? (
                      <span className="inline-flex items-center gap-1 font-bold text-warn">
                        <Snowflake className="h-3 w-3" /> Frozen
                      </span>
                    ) : null}
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-cream-mute" />
            </div>

            <div className="mt-3.5">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-[12.5px] font-bold text-mint-300">
                  {formatUsd(keyRemaining(featured))} left of {formatUsd(featured.periodLimitUsd)}{' '}
                  {periodLabel(featured)}
                </p>
                <p className="text-[10.5px] font-semibold text-cream-mute">
                  {formatUsd(featured.spentInPeriodUsd)} spent
                </p>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/[0.07]">
                <div
                  className={cn(
                    'h-full rounded-full transition-all duration-500',
                    featured.frozen
                      ? 'bg-white/25'
                      : 'bg-gradient-to-r from-mint to-mint-400',
                  )}
                  style={{
                    width: `${Math.max(keyProgressPct(featured), keyProgressPct(featured) > 0 ? 3 : 0)}%`,
                  }}
                />
              </div>
            </div>
          </Link>
        ) : (
          <Link
            href="/keys"
            className="flex items-center justify-center gap-2 rounded-[24px] border border-dashed border-white/15 bg-white/[0.02] px-4 py-6 text-[13px] font-bold text-cream-dim transition-colors hover:bg-white/[0.05]"
          >
            <Plus className="h-4 w-4 text-butter-300" />
            Give your first allowance
          </Link>
        )}

        <Link
          href="/me/rules"
          className="mt-2.5 flex items-center justify-between gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.025] px-4 py-3 transition-colors hover:bg-white/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/60"
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <SlidersHorizontal className="h-4 w-4 shrink-0 text-butter-300" />
            <span className="min-w-0">
              <span className="block text-[12.5px] font-bold text-cream">Wallet Rules</span>
              <span className="block truncate text-[11px] text-cream-mute">
                Max {formatRuleUsd(rules.globalMaxPerTapUsd)} / tap ·{' '}
                {rules.panicFreezeAll
                  ? 'Panic Freeze ON'
                  : `passkey above ${formatRuleUsd(rules.requirePasskeyAboveUsd)}`}
                {rules.restrictToAllowlist ? ' · allowlist on' : ''}
              </span>
            </span>
          </span>
          <ChevronRight className="h-4 w-4 shrink-0 text-cream-mute" />
        </Link>
      </section>

      {/* Recent activity */}
      <section aria-labelledby="recent-title">
        <div className="mb-2.5 flex items-center justify-between">
          <h2 id="recent-title" className="section-title">
            Recent activity
          </h2>
          <Link
            href="/activity"
            className="text-[12px] font-bold text-butter-300 transition-colors hover:text-butter"
          >
            See all
          </Link>
        </div>

        {recent.length > 0 ? (
          <div className="card divide-y divide-white/[0.06] overflow-hidden py-1">
            {recent.map((tx) => (
              <TxRow key={tx.id} tx={tx} currency={currency} onOpen={openReceipt} />
            ))}
          </div>
        ) : (
          <div className="card px-4 py-6 text-center text-[12.5px] text-cream-mute">
            No activity yet — add Test Dollars and try your first key.
          </div>
        )}
      </section>

      <p className="px-2 pb-1 text-center text-[10.5px] leading-relaxed text-cream-mute">
        Fiber channel capacity bounds total locked exposure on Nervos CKB. Kivo’s Policy Layer checks
        caps, allowlists, expiry &amp; freeze status before every Fiber payment.
      </p>

      <AddMoneySheet open={addMoneyOpen} onClose={() => setAddMoneyOpen(false)} />
      <CashOutSheet open={cashOutOpen} onClose={() => setCashOutOpen(false)} />
    </div>
  );
}
