'use client';

import Link from 'next/link';
import {
  ArrowLeft,
  CalendarDays,
  ChevronRight,
  Info,
  PiggyBank,
  ScanLine,
  ShieldAlert,
  ShieldCheck,
  Snowflake,
  Store,
} from 'lucide-react';
import ModeBadge from '@/components/ModeBadge';
import KivoMark from '@/components/KivoMark';
import TxRow from '@/components/TxRow';
import { useWallet } from '@/context/WalletContext';
import { formatRuleUsd, formatUsd } from '@/lib/currency';
import { formatPayoutDateTime } from '@/lib/savings';
import {
  avatarFor,
  cn,
  formatDateOnly,
  initials,
  isKeyExpired,
  keyProgressPct,
  keyRemaining,
  periodLabel,
} from '@/lib/format';

export default function DependentHome() {
  const {
    profile,
    rules,
    txs,
    currency,
    isStandalone,
    ownerName,
    switchToOwner,
    openReceipt,
    savings,
    isShopHelper,
    shop,
    shopSalesTodayUsd,
  } = useWallet();

  const key = profile.key;
  if (!key) return null;

  const frozen = key.frozen;
  const expired = isKeyExpired(key);
  const remaining = keyRemaining(key);
  const progress = keyProgressPct(key);
  const palette = avatarFor(key.label);
  const myTxs = txs
    .filter((t) => t.keyId === key.id)
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  const recent = myTxs.slice(0, 3);
  const blocked = frozen || expired || rules.panicFreezeAll;

  return (
    <div className="animate-fade-up space-y-5">
      {/* Header */}
      <header className="flex items-center justify-between gap-2">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/60"
        >
          <KivoMark className="h-8 w-8" />
          <span className="text-[23px] font-extrabold tracking-[-0.04em] text-cream">kivo</span>
        </Link>
        <ModeBadge />
      </header>

      {/* Identity */}
      <section>
        <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-butter-300">
          {isStandalone ? 'Your allowance wallet' : `Allowance wallet in ${ownerName}’s household`}
        </p>
        <h1 className="mt-1 text-[30px] font-extrabold leading-[1.05] tracking-[-0.04em] text-cream">
          {profile.name}’s wallet
        </h1>
        <p className="mt-1.5 text-[12.5px] leading-relaxed text-cream-dim">
          {isStandalone
            ? 'This device holds only your allowance key — never the wallet balance.'
            : `You spend from ${ownerName}’s wallet using your own allowance key.`}
        </p>
      </section>

      {/* Allowance hero card */}
      <section
        aria-label={`${key.label} allowance`}
        className="relative overflow-hidden rounded-[28px] border border-white/[0.08] bg-[#0F1A16] p-5 shadow-card"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-24 h-56 w-56 rounded-full bg-butter/[0.26] blur-[55px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-14 h-52 w-52 rounded-full bg-mint/[0.14] blur-[55px]"
        />

        <div className="relative flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-[13px] font-extrabold"
              style={{ backgroundColor: palette.bg, color: palette.fg }}
            >
              {initials(key.label)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-[14.5px] font-bold text-cream">{key.label}</p>
              <p className="mt-0.5 truncate font-mono text-[10.5px] text-cream-mute">
                {key.keyFingerprint}
              </p>
            </div>
          </div>
          <span
            className={cn(
              'chip shrink-0',
              frozen
                ? 'border-warn/30 bg-warn/10 text-warn'
                : expired
                  ? 'border-danger/30 bg-danger/10 text-danger'
                  : 'border-mint/25 bg-mint/10 text-mint',
            )}
          >
            {frozen ? (
              <>
                <Snowflake className="h-3 w-3" /> Frozen
              </>
            ) : expired ? (
              'Expired'
            ) : (
              <>
                <span className="h-1.5 w-1.5 rounded-full bg-mint" /> Active
              </>
            )}
          </span>
        </div>

        <div className="relative mt-4">
          <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-cream-dim">
            Left {periodLabel(key)}
          </p>
          <p className="tabular mt-1 text-[42px] font-semibold leading-none tracking-[-0.045em] text-cream">
            {formatUsd(remaining)}
          </p>
          <p className="mt-2 text-[12px] font-medium text-cream-dim">
            <span className="font-bold text-cream">
              {formatUsd(key.spentInPeriodUsd)} spent
            </span>{' '}
            of {formatUsd(key.periodLimitUsd)} / {key.period === 'weekly' ? 'week' : 'day'} ·{' '}
            {formatUsd(key.maxPerTapUsd)} max / tap
          </p>

          <div
            className="mt-3 h-2 overflow-hidden rounded-full bg-white/[0.08]"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={key.periodLimitUsd}
            aria-valuenow={Math.min(key.spentInPeriodUsd, key.periodLimitUsd)}
            aria-label="Allowance used"
          >
            <div
              className={cn(
                'h-full rounded-full transition-all duration-500',
                blocked ? 'bg-white/25' : 'bg-gradient-to-r from-mint to-mint-400',
              )}
              style={{ width: `${Math.max(progress, progress > 0 ? 3 : 0)}%` }}
            />
          </div>

          <div className="relative mt-2.5 flex items-center justify-between gap-2">
            <p className="inline-flex items-center gap-1 text-[11px] font-medium text-cream-mute">
              <CalendarDays className="h-3 w-3" /> Ends {formatDateOnly(key.expiresAt)}
            </p>
            <p className="text-[11px] font-semibold text-cream-mute">
              Allowlist {rules.restrictToAllowlist ? 'on' : 'off'}
            </p>
          </div>
        </div>

        {blocked ? (
          <p className="relative mt-3.5 flex items-start gap-2 rounded-2xl border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-[11.5px] font-semibold leading-relaxed text-[#FFC7C7]">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              {rules.panicFreezeAll
                ? `Panic Freeze is ON in ${ownerName}’s Wallet Rules — every key is blocked right now.`
                : frozen
                  ? `This key is frozen${isStandalone ? '' : ` by ${ownerName}`}. Every spend is refused before any Fiber payment is sent.`
                  : 'This allowance key has expired. Every spend is refused before any Fiber payment is sent.'}
            </span>
          </p>
        ) : null}

        <Link href="/pay" className="btn-primary relative mt-4 h-[52px] w-full text-[14.5px]">
          <ScanLine className="h-[18px] w-[18px]" />
          Scan to pay
        </Link>
      </section>

      {/* Owner oversight */}
      <section className="card p-4">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-butter/25 bg-butter/10 text-butter-300">
            <ShieldCheck className="h-[18px] w-[18px]" />
          </span>
          <div className="min-w-0">
            <h2 className="text-[13px] font-bold text-cream">
              {isStandalone ? 'How your allowance works' : `Overseen by ${ownerName}`}
            </h2>
            <p className="mt-1 text-[11.5px] leading-relaxed text-cream-dim">
              {isStandalone
                ? `Your key carries its own caps, expiry and allowlist from ${ownerName}’s invite. Kivo’s Policy Layer checks every rule before a Fiber payment is sent — anything outside them is refused and moves $0.00.`
                : `${ownerName} sets your cap, max per tap, allowlist and end date, and can freeze the key at any time. You never see or hold the main balance — and Kivo’s Policy Layer refuses anything outside your rules before a Fiber payment is sent.`}
            </p>
            <p className="mt-2 text-[11px] leading-relaxed text-cream-mute">
              Global ceiling {formatRuleUsd(rules.globalMaxPerTapUsd)} / tap
              {rules.restrictToAllowlist && rules.allowedPayees.length > 0
                ? ` · allowed: ${rules.allowedPayees.slice(0, 4).join(', ')}${
                    rules.allowedPayees.length > 4 ? '…' : ''
                  }`
                : ''}
              .
            </p>
          </div>
        </div>
      </section>

      {/* Family savings — read-only */}
      <section aria-label="Family savings">
        <Link
          href="/savings"
          className="card flex items-center justify-between gap-3 p-4 transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/60"
        >
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-mint/25 bg-mint/10 text-mint">
              <PiggyBank className="h-[18px] w-[18px]" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-mint-300">
                Family savings · read-only
              </p>
              <p className="mt-0.5 text-[13.5px] font-bold text-cream">
                {formatUsd(savings.family.balanceUsd)} saved · +{formatUsd(savings.family.earnedUsd)}{' '}
                earned (test)
              </p>
              <p className="mt-0.5 text-[11px] leading-snug text-cream-mute">
                {savings.familyPlan
                  ? `Next payout ${formatUsd(savings.familyPlan.amountUsd)} to Kivo wallet · ${formatPayoutDateTime(savings.familyPlan.nextRunAt)}`
                  : isStandalone
                    ? 'No family payout plan set'
                    : `${ownerName} hasn’t set a family payout plan yet`}
              </p>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 shrink-0 text-cream-mute" />
        </Link>
      </section>

      {/* Paired shop helper */}
      {isShopHelper && shop ? (
        <section aria-label="Shop helper">
          <Link
            href="/shop"
            className="card flex items-center justify-between gap-3 p-4 transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/60"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-butter/25 bg-butter/10 text-butter-300">
                <Store className="h-[18px] w-[18px]" />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-butter-300">
                  Shop terminal · {shop.name}
                </p>
                <p className="mt-0.5 text-[13.5px] font-bold text-cream">
                  Take payments at the till
                </p>
                <p className="mt-0.5 text-[11px] leading-snug text-cream-mute">
                  {formatUsd(shopSalesTodayUsd)} taken today · money goes to {ownerName}’s Kivo
                  wallet
                </p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-cream-mute" />
          </Link>
        </section>
      ) : null}

      {/* My spending */}
      <section aria-labelledby="dep-recent-title">
        <div className="mb-2.5 flex items-center justify-between">
          <h2 id="dep-recent-title" className="section-title">
            My spending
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
          <div className="card px-4 py-6 text-center text-[12.5px] leading-relaxed text-cream-mute">
            No spending yet — scan a Kivo Code at a shop to try your allowance key.
          </div>
        )}
      </section>

      <p className="flex items-start gap-2 rounded-2xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-3 text-[10.5px] leading-relaxed text-cream-mute">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        <span>
          {isStandalone
            ? `This wallet was created from ${ownerName}’s invite link. Caps, expiry and allowlist are enforced on this device; live freezing or updates from ${ownerName}’s device need a shared sync backend, which isn’t built yet.`
            : 'This is a household profile on the same browser ledger as the owner wallet. Switching profiles is a shared-device convenience, not separate authentication.'}
        </span>
      </p>

      {!isStandalone ? (
        <button
          type="button"
          onClick={switchToOwner}
          className="btn-secondary h-12 w-full text-[13px]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to {ownerName}’s wallet
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      ) : null}

      <p className="px-2 pb-1 text-center text-[10.5px] leading-relaxed text-cream-mute">
        Test Dollars are demo USD units. Spending keys never hold your owner’s wallet.
      </p>
    </div>
  );
}
