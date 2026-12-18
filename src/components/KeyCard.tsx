'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Bot,
  CalendarDays,
  CircleCheck,
  Loader2,
  Play,
  Share2,
  ShieldAlert,
  Snowflake,
  TriangleAlert,
  UserRound,
  Zap,
} from 'lucide-react';
import { useWallet } from '@/context/WalletContext';
import { formatRuleUsd, formatUsd } from '@/lib/currency';
import {
  avatarFor,
  cn,
  formatDateOnly,
  formatLatency,
  initials,
  isKeyExpired,
  keyProgressPct,
  keyRemaining,
  periodLabel,
  shortName,
} from '@/lib/format';
import type { SpendingKey } from '@/lib/fiber/types';
import InviteSheet from './InviteSheet';
import { Switch } from './ui';

type Outcome = { kind: 'settled' | 'refused' | 'error'; message: string };
type Pending = 'primary' | 'secondary' | 'custom' | null;

export default function KeyCard({ spendingKey }: { spendingKey: SpendingKey }) {
  const { rules, busyKeyId, spendWithKey, setKeyFrozen, openDependent } = useWallet();
  const router = useRouter();
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [pending, setPending] = useState<Pending>(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [customAmount, setCustomAmount] = useState('');
  const [customPayee, setCustomPayee] = useState(
    spendingKey.kind === 'allowance' ? 'Campus Cafe' : 'Research API',
  );

  const isAllowance = spendingKey.kind === 'allowance';
  const frozen = spendingKey.frozen;
  const expired = isKeyExpired(spendingKey);
  const busy = busyKeyId === spendingKey.id;
  const remaining = keyRemaining(spendingKey);
  const progress = keyProgressPct(spendingKey);
  const palette = avatarFor(spendingKey.label);
  const allowedTouches = rules.restrictToAllowlist ? rules.allowedPayees.length : 0;

  const presets = isAllowance
    ? [
        {
          id: 'primary' as const,
          label: 'Spend $1.50',
          hint: 'Lunch · within cap',
          amount: 1.5,
          payee: 'Campus Cafe',
          tone: 'go' as const,
        },
        {
          id: 'secondary' as const,
          label: 'Try $12.00',
          hint: 'Over cap · should refuse',
          amount: 12,
          payee: 'Sneaker Store',
          tone: 'block' as const,
        },
      ]
    : [
        {
          id: 'primary' as const,
          label: 'Spend $1.00',
          hint: 'API call · within cap',
          amount: 1,
          payee: 'Research API',
          tone: 'go' as const,
        },
        {
          id: 'secondary' as const,
          label: 'Try $5.00',
          hint: 'Over cap · should refuse',
          amount: 5,
          payee: 'Research API',
          tone: 'block' as const,
        },
      ];

  async function runSpend(
    amountUsd: number,
    payee: string,
    source: Exclude<Pending, null>,
  ) {
    if (!Number.isFinite(amountUsd) || amountUsd <= 0) {
      setOutcome({ kind: 'error', message: 'Enter an amount greater than $0.00.' });
      return;
    }
    setPending(source);
    setOutcome(null);
    const res = await spendWithKey(spendingKey.id, amountUsd, payee);
    setPending(null);
    if (res.ok && res.transaction) {
      setOutcome({
        kind: 'settled',
        message: `Settled in ${formatLatency(res.transaction.latencyMs)} · ${
          res.transaction.mode === 'live' ? 'Live Fiber Testnet' : 'Interactive Sandbox'
        } · receipt opened.`,
      });
    } else if (res.refused) {
      setOutcome({ kind: 'refused', message: res.reason ?? 'Blocked by Kivo Policy Layer.' });
    } else {
      setOutcome({ kind: 'error', message: res.error ?? 'Payment could not be completed.' });
    }
  }

  function handleCustom() {
    const amount = Number(customAmount);
    void runSpend(amount, customPayee, 'custom');
  }

  function handleOpenDependent() {
    if (openDependent(spendingKey.id)) {
      router.push('/');
    }
  }

  return (
    <article
      className={cn(
        'relative overflow-hidden rounded-[26px] border bg-surface p-4 shadow-card transition-colors',
        frozen || expired ? 'border-black/[0.07]' : 'border-black/[0.08]',
      )}
      aria-label={`${spendingKey.label} spending key`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {isAllowance ? (
            <span
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-[13px] font-extrabold"
              style={{ backgroundColor: palette.bg, color: palette.fg }}
            >
              {initials(spendingKey.label)}
            </span>
          ) : (
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-butter/25 bg-butter/10 text-butter-300">
              <Bot className="h-5 w-5" />
            </span>
          )}
          <div className="min-w-0">
            <h3 className="truncate text-[15px] font-bold tracking-[-0.01em] text-cream">
              {spendingKey.label}
            </h3>
            <p className="mt-0.5 flex items-center gap-1.5 truncate text-[11px] text-cream-mute">
              <span>{isAllowance ? 'Family allowance' : 'Agent key'}</span>
              <span aria-hidden="true">·</span>
              <span className="truncate font-mono">{spendingKey.keyFingerprint}</span>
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

      {/* Progress */}
      <div className="mt-4">
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-[13px] font-semibold text-cream">
            {formatUsd(spendingKey.spentInPeriodUsd)}{' '}
            <span className="font-medium text-cream-dim">
              spent of {formatUsd(spendingKey.periodLimitUsd)} / {spendingKey.period === 'weekly' ? 'week' : 'day'}
            </span>
          </p>
          <p className="shrink-0 text-[11px] font-semibold text-cream-mute">
            {formatUsd(spendingKey.maxPerTapUsd)} max / tap
          </p>
        </div>
        <div
          className="mt-2 h-2 overflow-hidden rounded-full bg-black/[0.065]"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={spendingKey.periodLimitUsd}
          aria-valuenow={Math.min(spendingKey.spentInPeriodUsd, spendingKey.periodLimitUsd)}
          aria-label={`${spendingKey.label} allowance used`}
        >
          <div
            className={cn(
              'h-full rounded-full transition-all duration-500',
              frozen || expired
                ? 'bg-white/25'
                : 'bg-gradient-to-r from-mint to-mint-400',
            )}
            style={{ width: `${Math.max(progress, progress > 0 ? 3 : 0)}%` }}
          />
        </div>
        <div className="mt-2 flex items-center justify-between gap-2">
          <p className="text-[12px] font-bold text-mint-300">
            {formatUsd(remaining)} left {periodLabel(spendingKey)}
          </p>
          <p className="inline-flex items-center gap-1 text-[11px] font-medium text-cream-mute">
            <CalendarDays className="h-3 w-3" />
            Ends {formatDateOnly(spendingKey.expiresAt)}
          </p>
        </div>
      </div>

      {/* Freeze control */}
      <div
        className={cn(
          'mt-3.5 flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5',
          frozen
            ? 'border-warn/25 bg-warn/10'
            : 'border-black/[0.06] bg-black/[0.035]',
        )}
      >
        <div>
          <p className="flex items-center gap-1.5 text-[12.5px] font-bold text-cream">
            <Snowflake className={cn('h-3.5 w-3.5', frozen ? 'text-warn' : 'text-cream-mute')} />
            Freeze key
          </p>
          <p className="mt-0.5 text-[10.5px] leading-snug text-cream-mute">
            {frozen
              ? 'Frozen in Kivo, every spend is refused instantly.'
              : 'One tap blocks the very next spend.'}
          </p>
        </div>
        <Switch
          checked={frozen}
          onChange={(next) => {
            setOutcome(null);
            setKeyFrozen(spendingKey.id, next);
          }}
          label={`${frozen ? 'Unfreeze' : 'Freeze'} ${spendingKey.label}'s key`}
          tone="warn"
        />
      </div>

      {/* Household: open dependent wallet or invite via link */}
      {isAllowance ? (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleOpenDependent}
            className="btn-secondary h-11 px-2.5 text-[12px]"
          >
            <UserRound className="h-4 w-4 shrink-0 text-butter-300" />
            Open {shortName(spendingKey.label)}’s wallet
          </button>
          <button
            type="button"
            onClick={() => setInviteOpen(true)}
            className="btn-soft-butter h-11 px-2.5 text-[12px]"
          >
            <Share2 className="h-4 w-4 shrink-0" />
            Invite via link
          </button>
        </div>
      ) : null}

      {/* Spend tester */}
      <div className="mt-3.5 rounded-2xl border border-black/[0.07] bg-black/[0.04] p-3.5">
        <div className="flex items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.15em] text-cream-mute">
            <Zap className="h-3.5 w-3.5 text-butter-300" />
            {isAllowance ? 'Test dependent spend' : 'Test agent spend'}
          </p>
          <span className="text-[10px] font-semibold text-cream-mute">Policy → Fiber</span>
        </div>

        <div className="mt-2.5 grid grid-cols-2 gap-2">
          {presets.map((preset) => {
            const isPending = pending === preset.id;
            const go = preset.tone === 'go';
            return (
              <button
                key={preset.id}
                type="button"
                disabled={busy}
                onClick={() => runSpend(preset.amount, preset.payee, preset.id)}
                className={cn(
                  'rounded-2xl border px-3 py-2.5 text-left transition-all active:scale-[0.98] disabled:opacity-50',
                  go
                    ? 'border-mint/25 bg-mint/10 hover:bg-mint/[0.16]'
                    : 'border-danger/25 bg-danger/[0.08] hover:bg-danger/[0.14]',
                )}
              >
                <span
                  className={cn(
                    'flex items-center gap-1.5 text-[13px] font-bold',
                    go ? 'text-mint' : 'text-[#B91C1C]',
                  )}
                >
                  {isPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : go ? (
                    <span aria-hidden="true">→</span>
                  ) : (
                    <ShieldAlert className="h-3.5 w-3.5" />
                  )}
                  {preset.label}
                </span>
                <span
                  className={cn(
                    'mt-0.5 block text-[10.5px] font-medium',
                    go ? 'text-mint/70' : 'text-[#991B1B]',
                  )}
                >
                  {preset.hint}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-2.5 flex gap-2">
          <div className="relative w-[96px] shrink-0">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[13px] font-semibold text-cream-mute">
              $
            </span>
            <input
              value={customAmount}
              onChange={(e) => setCustomAmount(e.target.value.replace(/[^0-9.]/g, ''))}
              inputMode="decimal"
              placeholder="Amount"
              aria-label="Custom test amount in dollars"
              className="field h-10 rounded-xl py-0 pl-6 pr-2 text-[13px]"
            />
          </div>
          <input
            value={customPayee}
            onChange={(e) => setCustomPayee(e.target.value)}
            placeholder="Payee name"
            aria-label="Custom test payee"
            maxLength={60}
            className="field h-10 min-w-0 flex-1 rounded-xl py-0 text-[13px]"
          />
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={handleCustom}
          className="btn-secondary mt-2 h-10 w-full border-black/[0.08] text-[12.5px]"
        >
          {pending === 'custom' ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Play className="h-3.5 w-3.5" />
          )}
          Run custom test spend
        </button>

        {isAllowance && allowedTouches > 0 && !rules.panicFreezeAll ? (
          <p className="mt-2.5 text-[10.5px] leading-relaxed text-cream-mute">
            Allowlist rule is on, try{' '}
            <button
              type="button"
              className="font-semibold text-cream-dim underline decoration-dotted underline-offset-2 hover:text-cream"
              onClick={() => setCustomPayee('Campus Cafe')}
            >
              Campus Cafe
            </button>{' '}
            (allowed) vs{' '}
            <button
              type="button"
              className="font-semibold text-cream-dim underline decoration-dotted underline-offset-2 hover:text-cream"
              onClick={() => setCustomPayee('Quick Mart')}
            >
              Quick Mart
            </button>{' '}
            (blocked) in a custom test.
          </p>
        ) : null}

        {outcome ? (
          <div
            role="status"
            aria-live="polite"
            className={cn(
              'mt-3 flex items-start gap-2 rounded-xl border px-3 py-2.5 text-[12px] font-semibold leading-relaxed',
              outcome.kind === 'refused'
                ? 'border-danger/30 bg-danger/10 text-[#B91C1C]'
                : outcome.kind === 'settled'
                  ? 'border-mint/25 bg-mint/10 text-[#166534]'
                  : 'border-warn/25 bg-warn/10 text-[#92400E]',
            )}
          >
            {outcome.kind === 'refused' ? (
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            ) : outcome.kind === 'settled' ? (
              <CircleCheck className="mt-0.5 h-4 w-4 shrink-0" />
            ) : (
              <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
            )}
            <span>{outcome.message}</span>
          </div>
        ) : null}
      </div>

      {rules.panicFreezeAll ? (
        <p className="mt-2.5 flex items-start gap-1.5 text-[11px] font-semibold leading-relaxed text-warn">
          <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          Panic Freeze is ON in Wallet Rules, every key is blocked right now.
        </p>
      ) : null}

      <span className="sr-only">
        Daily or weekly cap {formatUsd(spendingKey.periodLimitUsd)}, max {formatUsd(spendingKey.maxPerTapUsd)} per
        tap, rule ceiling {formatRuleUsd(rules.globalMaxPerTapUsd)}.
      </span>

      {isAllowance ? (
        <InviteSheet
          open={inviteOpen}
          spendingKey={spendingKey}
          onClose={() => setInviteOpen(false)}
        />
      ) : null}
    </article>
  );
}
