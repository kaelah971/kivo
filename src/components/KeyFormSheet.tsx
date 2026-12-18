'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Loader2, Plus, ShieldCheck } from 'lucide-react';
import { useWallet } from '@/context/WalletContext';
import { formatDateOnly, cn } from '@/lib/format';
import { formatRuleUsd, formatUsd } from '@/lib/currency';
import type { KeyKind } from '@/lib/fiber/types';
import { Sheet } from './ui';

function toDateInput(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function defaultExpiryDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 14);
  return toDateInput(d);
}

export default function KeyFormSheet({
  open,
  kind,
  onClose,
}: {
  open: boolean;
  kind: KeyKind;
  onClose: () => void;
}) {
  const { rules, addKey } = useWallet();
  const isAllowance = kind === 'allowance';
  const [label, setLabel] = useState('');
  const [period, setPeriod] = useState<'daily' | 'weekly'>(isAllowance ? 'weekly' : 'daily');
  const [limit, setLimit] = useState(isAllowance ? String(rules.defaultWeeklyAllowanceUsd) : '10');
  const [maxTap, setMaxTap] = useState(isAllowance ? '10' : '2');
  const [expiresDate, setExpiresDate] = useState(defaultExpiryDate());
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setLabel('');
    setPeriod(isAllowance ? 'weekly' : 'daily');
    setLimit(isAllowance ? String(rules.defaultWeeklyAllowanceUsd) : '10');
    setMaxTap(isAllowance ? '10' : '2');
    setExpiresDate(defaultExpiryDate());
    setError(null);
    setSubmitting(false);
    // Only re-initialise when the sheet is opened or the kind changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, kind]);

  const today = toDateInput(new Date());
  const limitNum = Number(limit);
  const maxTapNum = Number(maxTap);
  const previewValid =
    Number.isFinite(limitNum) && limitNum > 0 && Number.isFinite(maxTapNum) && maxTapNum > 0;

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const cleanLabel = label.trim();
    if (cleanLabel.length < 2) {
      setError(isAllowance ? 'Give this allowance a name (e.g. Sam (Uni Brother)).' : 'Give this agent key a name.');
      return;
    }
    if (!Number.isFinite(limitNum) || limitNum <= 0) {
      setError('Enter a cap greater than $0.00.');
      return;
    }
    if (limitNum > 500) {
      setError('Keep the cap at $500.00 or less for this demo.');
      return;
    }
    if (!Number.isFinite(maxTapNum) || maxTapNum <= 0) {
      setError('Enter a max per tap greater than $0.00.');
      return;
    }
    if (maxTapNum > limitNum) {
      setError('Max per tap cannot be larger than the period cap.');
      return;
    }
    if (!expiresDate || expiresDate < today) {
      setError('Pick an end date of today or later.');
      return;
    }
    setSubmitting(true);
    const created = addKey({
      kind,
      label: cleanLabel,
      period,
      periodLimitUsd: Math.round(limitNum * 100) / 100,
      maxPerTapUsd: Math.round(maxTapNum * 100) / 100,
      expiresAt: `${expiresDate}T23:59:59.000Z`,
    });
    setSubmitting(false);
    if (!created) {
      setError('Could not create that key. Check the fields and try again.');
      return;
    }
    onClose();
  }

  return (
    <Sheet open={open} onClose={onClose} title={isAllowance ? 'Give an allowance' : 'New agent key'}>
      <form onSubmit={handleSubmit} className="space-y-4 pb-1" noValidate>
        <div>
          <p className="text-[20px] font-bold leading-tight tracking-[-0.02em] text-cream">
            {isAllowance ? 'Give out a key, not your wallet.' : 'A capped key for your AI agent.'}
          </p>
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-cream-dim">
            {isAllowance
              ? 'They can spend inside these rules. Anything outside is refused by Kivo’s Policy Layer before a Fiber payment is sent.'
              : 'Same Policy Layer, same ledger. The agent only ever holds a scoped credential, never your wallet.'}
          </p>
        </div>

        <div>
          <label htmlFor="key-label" className="label">
            {isAllowance ? 'Recipient name' : 'Agent name'}
          </label>
          <input
            id="key-label"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder={isAllowance ? 'e.g. Sam (Uni Brother)' : 'e.g. Claude Research Agent'}
            maxLength={60}
            autoComplete="off"
            className="field"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <span className="label">{isAllowance ? 'Allowance period' : 'Cap period'}</span>
            <div
              role="group"
              aria-label="Cap period"
              className="grid grid-cols-2 gap-1 rounded-2xl border border-black/[0.08] bg-black/[0.045] p-1"
            >
              {(['daily', 'weekly'] as const).map((option) => {
                const active = period === option;
                return (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setPeriod(option)}
                    className={cn(
                      'rounded-xl px-2 py-2 text-[12.5px] font-bold capitalize transition-colors',
                      active ? 'bg-butter text-[#211905]' : 'text-cream-dim hover:bg-black/[0.05]',
                    )}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <label htmlFor="key-expiry" className="label">
              End date
            </label>
            <input
              id="key-expiry"
              type="date"
              min={today}
              value={expiresDate}
              onChange={(e) => setExpiresDate(e.target.value)}
              className="field [color-scheme:dark]"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="key-limit" className="label">
              {period === 'weekly' ? 'Weekly cap (USD)' : 'Daily cap (USD)'}
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[15px] font-semibold text-cream-mute">
                $
              </span>
              <input
                id="key-limit"
                value={limit}
                onChange={(e) => setLimit(e.target.value.replace(/[^0-9.]/g, ''))}
                inputMode="decimal"
                placeholder="30"
                className="field pl-8"
              />
            </div>
          </div>
          <div>
            <label htmlFor="key-maxtap" className="label">
              {isAllowance ? 'Max per tap (USD)' : 'Max per request (USD)'}
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[15px] font-semibold text-cream-mute">
                $
              </span>
              <input
                id="key-maxtap"
                value={maxTap}
                onChange={(e) => setMaxTap(e.target.value.replace(/[^0-9.]/g, ''))}
                inputMode="decimal"
                placeholder="10"
                className="field pl-8"
              />
            </div>
          </div>
        </div>

        {previewValid ? (
          <div className="flex items-start gap-2.5 rounded-2xl border border-black/[0.07] bg-black/[0.035] px-3.5 py-3 text-[12px] leading-relaxed text-cream-dim">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-mint" />
            <span>
              <span className="font-bold text-cream">
                {formatUsd(limitNum)} / {period === 'weekly' ? 'week' : 'day'}
              </span>{' '}
              · {formatUsd(maxTapNum)} max per {isAllowance ? 'tap' : 'request'} · ends{' '}
              {formatDateOnly(expiresDate)}
              <span className="mt-1 block text-[11px] text-cream-mute">
                Global ceiling {formatRuleUsd(rules.globalMaxPerTapUsd)} per tap
                {isAllowance && rules.restrictToAllowlist
                  ? ` · allowlist on (${rules.allowedPayees.slice(0, 3).join(', ')}${
                      rules.allowedPayees.length > 3 ? '…' : ''
                    })`
                  : ''}
              </span>
            </span>
          </div>
        ) : null}

        {error ? (
          <div
            role="alert"
            className="rounded-2xl border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-[12.5px] font-semibold leading-relaxed text-[#B91C1C]"
          >
            {error}
          </div>
        ) : null}

        <div className="flex gap-2.5 pt-1">
          <button type="button" onClick={onClose} className="btn-secondary h-12 flex-1 text-[13.5px]">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="btn-primary h-12 flex-[1.5] text-[13.5px]">
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" strokeWidth={2.6} />}
            Create key
          </button>
        </div>
      </form>
    </Sheet>
  );
}
