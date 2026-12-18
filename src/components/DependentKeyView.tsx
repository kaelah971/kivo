'use client';

import Link from 'next/link';
import {
  ArrowLeft,
  CalendarDays,
  Info,
  KeyRound,
  Lock,
  ScanLine,
  ShieldAlert,
  ShieldCheck,
  Snowflake,
} from 'lucide-react';
import ModeBadge from '@/components/ModeBadge';
import PageHeader from '@/components/PageHeader';
import TxRow from '@/components/TxRow';
import { useWallet } from '@/context/WalletContext';
import { formatRuleUsd, formatUsd } from '@/lib/currency';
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

export default function DependentKeyView() {
  const {
    profile,
    rules,
    txs,
    currency,
    isStandalone,
    ownerName,
    switchToOwner,
    openReceipt,
  } = useWallet();

  const key = profile.key;

  if (!key) {
    return (
      <div className="animate-fade-up">
        <PageHeader title="My Key" right={<ModeBadge />} />
        <div className="card p-6 text-center text-[12.5px] text-cream-mute">
          No allowance key is attached to this profile.
        </div>
      </div>
    );
  }

  const frozen = key.frozen;
  const expired = isKeyExpired(key);
  const remaining = keyRemaining(key);
  const progress = keyProgressPct(key);
  const palette = avatarFor(key.label);
  const blocked = frozen || expired || rules.panicFreezeAll;
  const myTxs = txs
    .filter((t) => t.keyId === key.id)
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  const recent = myTxs.slice(0, 5);

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="My Key"
        subtitle={`Your allowance key, read-only. ${isStandalone ? 'Its rules came with the invite.' : `${ownerName} sets the caps, allowlist and freeze.`}`}
        right={<ModeBadge />}
      />

      {/* Key card */}
      <section
        aria-label={`${key.label} allowance key`}
        className="card relative overflow-hidden p-4"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full bg-butter/[0.16] blur-[50px]"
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
              <h2 className="truncate text-[15px] font-bold tracking-[-0.01em] text-cream">
                {key.label}
              </h2>
              <p className="mt-0.5 flex items-center gap-1.5 truncate text-[11px] text-cream-mute">
                <KeyRound className="h-3 w-3 shrink-0 text-butter-300" />
                <span>Family allowance</span>
                <span aria-hidden="true">·</span>
                <span className="truncate font-mono">{key.keyFingerprint}</span>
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
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-[13px] font-semibold text-cream">
              {formatUsd(key.spentInPeriodUsd)}{' '}
              <span className="font-medium text-cream-dim">
                spent of {formatUsd(key.periodLimitUsd)} / {key.period === 'weekly' ? 'week' : 'day'}
              </span>
            </p>
            <p className="shrink-0 text-[11px] font-semibold text-cream-mute">
              {formatUsd(key.maxPerTapUsd)} max / tap
            </p>
          </div>
          <div
            className="mt-2 h-2 overflow-hidden rounded-full bg-black/[0.065]"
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
          <div className="mt-2 flex items-center justify-between gap-2">
            <p className="text-[12px] font-bold text-mint-300">
              {formatUsd(remaining)} left {periodLabel(key)}
            </p>
            <p className="inline-flex items-center gap-1 text-[11px] font-medium text-cream-mute">
              <CalendarDays className="h-3 w-3" /> Ends {formatDateOnly(key.expiresAt)}
            </p>
          </div>
        </div>

        {blocked ? (
          <p className="relative mt-3.5 flex items-start gap-2 rounded-2xl border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-[11.5px] font-semibold leading-relaxed text-[#B91C1C]">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              {rules.panicFreezeAll
                ? `Panic Freeze is ON in ${ownerName}’s Wallet Rules, every key is blocked right now.`
                : frozen
                  ? 'This key is frozen. Every spend is refused before any Fiber payment is sent.'
                  : 'This allowance key has expired. Every spend is refused before any Fiber payment is sent.'}
            </span>
          </p>
        ) : null}

        <Link href="/pay" className="btn-primary relative mt-4 h-[50px] w-full text-[14px]">
          <ScanLine className="h-[18px] w-[18px]" /> Scan to pay
        </Link>
      </section>

      {/* Allowlist */}
      <section className="card mt-4 p-4" aria-labelledby="dep-allowlist-title">
        <div className="flex items-center justify-between gap-2">
          <h2 id="dep-allowlist-title" className="text-[13px] font-bold text-cream">
            Where you can spend
          </h2>
          <span
            className={cn(
              'chip',
              rules.restrictToAllowlist
                ? 'border-butter/25 bg-butter/10 text-butter-300'
                : 'border-black/[0.08] bg-black/[0.045] text-cream-dim',
            )}
          >
            {rules.restrictToAllowlist ? 'Allowlist on' : 'Any payee'}
          </span>
        </div>

        {rules.restrictToAllowlist && rules.allowedPayees.length > 0 ? (
          <>
            <div className="mt-3 flex flex-wrap gap-2">
              {rules.allowedPayees.map((payee) => (
                <span
                  key={payee}
                  className="inline-flex items-center rounded-full border border-black/[0.08] bg-black/[0.05] px-3 py-1.5 text-[12px] font-semibold text-cream"
                >
                  {payee}
                </span>
              ))}
            </div>
            <p className="mt-2.5 text-[11px] leading-relaxed text-cream-mute">
              Paying any other name is refused by Kivo’s Policy Layer before a Fiber payment is
              sent.
            </p>
          </>
        ) : (
          <p className="mt-2 text-[11.5px] leading-relaxed text-cream-dim">
            No payee allowlist is set, you can pay any shop or person inside your caps, expiry
            and freeze status.
          </p>
        )}
      </section>

      {/* Controls / ownership */}
      <section className="card mt-4 p-4" aria-labelledby="dep-controls-title">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-butter/25 bg-butter/10 text-butter-300">
            {isStandalone ? (
              <ShieldCheck className="h-[18px] w-[18px]" />
            ) : (
              <Lock className="h-[18px] w-[18px]" />
            )}
          </span>
          <div className="min-w-0">
            <h2 id="dep-controls-title" className="text-[13px] font-bold text-cream">
              {isStandalone ? 'Enforced on every spend' : `Controlled by ${ownerName}`}
            </h2>
            <p className="mt-1 text-[11.5px] leading-relaxed text-cream-dim">
              {isStandalone
                ? `Your invite carried this key’s caps, end date and allowlist, and Kivo enforces them here on every payment. Live freezing or updates from ${ownerName}’s device need a shared sync backend, which isn’t built yet.`
                : `${ownerName} controls the limits on this key, you can’t raise your own cap, edit the allowlist or unfreeze it. Ask ${ownerName} if you need more room.`}
            </p>
            <p className="mt-2 text-[11px] leading-relaxed text-cream-mute">
              Global ceiling {formatRuleUsd(rules.globalMaxPerTapUsd)} per tap. Refused attempts
              move $0.00 and still log a receipt.
            </p>
          </div>
        </div>
      </section>

      {/* My receipts */}
      <section className="mt-5" aria-labelledby="dep-receipts-title">
        <div className="mb-2.5 flex items-center justify-between">
          <h2 id="dep-receipts-title" className="section-title">
            My receipts
          </h2>
          <Link
            href="/activity"
            className="text-[12px] font-bold text-butter-300 transition-colors hover:text-butter-300"
          >
            See all
          </Link>
        </div>
        {recent.length > 0 ? (
          <div className="card divide-y divide-black/[0.07] overflow-hidden py-1">
            {recent.map((tx) => (
              <TxRow key={tx.id} tx={tx} currency={currency} onOpen={openReceipt} />
            ))}
          </div>
        ) : (
          <div className="card px-4 py-6 text-center text-[12.5px] leading-relaxed text-cream-mute">
            No receipts yet. Your settled payments and refused attempts will appear here.
          </div>
        )}
      </section>

      <p className="mt-4 flex items-start gap-2 rounded-2xl border border-black/[0.06] bg-black/[0.025] px-3.5 py-3 text-[10.5px] leading-relaxed text-cream-mute">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        <span>
          {isStandalone
            ? 'This is a scoped allowance wallet created from an invite link. It never holds the owner’s balance or other keys.'
            : `This profile shares ${ownerName}’s browser ledger. Separate authentication for profiles isn’t implemented, it’s a trusted-device convenience.`}
        </span>
      </p>

      {!isStandalone ? (
        <button
          type="button"
          onClick={switchToOwner}
          className="btn-secondary mt-4 h-12 w-full text-[13px]"
        >
          <ArrowLeft className="h-4 w-4" /> Back to {ownerName}’s wallet
        </button>
      ) : null}
    </div>
  );
}
