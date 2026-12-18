'use client';

import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  Fingerprint,
  KeyRound,
  Loader2,
  ShieldAlert,
  Snowflake,
  Wallet,
} from 'lucide-react';
import { Sheet } from './ui';
import { useWallet } from '@/context/WalletContext';
import { corridorFromUsd, senderCurrencyFor, settleNote } from '@/lib/corridor';
import { formatLocal, formatMoney, formatRuleUsd, formatUsd } from '@/lib/currency';
import {
  avatarFor,
  cn,
  initials,
  isKeyExpired,
  keyRemaining,
  periodLabel,
  shortName,
} from '@/lib/format';
import { describePasskeyError, verifyPasskey } from '@/lib/webauthn';
import type { KivoCodePayload, KivoCodeSource } from '@/lib/kivo-code';

const SOURCE_LABEL: Record<KivoCodeSource, string> = {
  camera: 'Scanned with camera',
  paste: 'Pasted link',
  image: 'Scanned from image',
  demo: 'Demo Kivo Code',
  link: 'Opened payment link',
};

export default function ScannedPaySheet({
  payload,
  source,
  lockedKeyId,
  onClose,
}: {
  payload: KivoCodePayload | null;
  source?: KivoCodeSource;
  /** Dependent profile: only this allowance key may pay; no owner wallet option. */
  lockedKeyId?: string;
  onClose: () => void;
}) {
  const {
    keys,
    rules,
    balanceUsd,
    currency,
    fiberMode,
    spendWithKey,
    ownerSend,
    busyKeyId,
    ownerBusy,
    authMethod,
    passkeyInfo,
    notify,
  } = useWallet();

  const [target, setTarget] = useState<string>('wallet');
  const [error, setError] = useState<string | null>(null);
  const [passkeyStep, setPasskeyStep] = useState(false);
  const [passkeyError, setPasskeyError] = useState<string | null>(null);
  const [passkeyBusy, setPasskeyBusy] = useState(false);
  const [localPaying, setLocalPaying] = useState(false);

  /* Reset selection whenever a new code opens. Default to the first usable
     Family Allowance key so scanning a shop code is a one-tap demo. */
  useEffect(() => {
    if (!payload) return;
    if (lockedKeyId) {
      setTarget(lockedKeyId);
    } else {
      const preferred =
        keys.find((k) => k.kind === 'allowance' && !k.frozen && !isKeyExpired(k)) ??
        keys.find((k) => k.kind === 'allowance') ??
        keys.find((k) => k.kind === 'agent' && !k.frozen && !isKeyExpired(k)) ??
        null;
      setTarget(preferred ? preferred.id : 'wallet');
    }
    setError(null);
    setPasskeyStep(false);
    setPasskeyError(null);
    setPasskeyBusy(false);
    setLocalPaying(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payload, lockedKeyId]);

  if (!payload) return null;

  const amount = payload.amountUsd;
  /* Local-currency request (e.g. ₦16,000 ≈ $10.00), reference-rate display only. */
  const localCurrency =
    payload.localCurrency && payload.localCurrency !== 'USD' && payload.localAmount && payload.localAmount > 0
      ? payload.localCurrency
      : null;
  const localAmount = localCurrency ? (payload.localAmount as number) : 0;
  const corridor = localCurrency
    ? corridorFromUsd(amount, senderCurrencyFor(currency), localCurrency, localAmount)
    : undefined;
  const visibleKeys = lockedKeyId ? keys.filter((k) => k.id === lockedKeyId) : keys;
  const selectedKey = visibleKeys.find((k) => k.id === target) ?? null;
  const effectiveTarget = selectedKey ? selectedKey.id : lockedKeyId ?? 'wallet';
  const activeKey = selectedKey ?? keys.find((k) => k.id === effectiveTarget) ?? null;
  const usingWallet = !lockedKeyId && effectiveTarget === 'wallet';
  const needsPasskey = usingWallet && amount > rules.requirePasskeyAboveUsd;
  const busy =
    localPaying || ownerBusy || (!usingWallet && busyKeyId === effectiveTarget);

  async function runKeyPay(keyId: string) {
    setError(null);
    setLocalPaying(true);
    const res = await spendWithKey(keyId, amount, payload!.payee, payload!.memo, corridor);
    setLocalPaying(false);
    if (res.ok) {
      notify('Paid, receipt opened');
      onClose();
      return;
    }
    setError(
      res.refused
        ? res.reason ?? 'Blocked by Kivo Policy Layer.'
        : res.error ?? 'Payment could not be completed.',
    );
  }

  async function runWalletPay() {
    setError(null);
    setLocalPaying(true);
    const res = await ownerSend(amount, payload!.payee, payload!.memo, corridor);
    setLocalPaying(false);
    if (res.ok) {
      notify('Paid, receipt opened');
      onClose();
      return;
    }
    setError(res.reason ?? res.error ?? 'Payment could not be completed.');
  }

  async function handlePay() {
    if (busy) return;
    if (usingWallet) {
      if (needsPasskey) {
        setPasskeyError(null);
        setPasskeyStep(true);
        return;
      }
      await runWalletPay();
      return;
    }
    await runKeyPay(effectiveTarget);
  }

  async function handlePasskeyConfirm() {
    setPasskeyError(null);
    setPasskeyBusy(true);
    try {
      if (authMethod === 'webauthn' && passkeyInfo?.credentialId) {
        const ok = await verifyPasskey(passkeyInfo.credentialId);
        if (!ok) {
          setPasskeyError('Passkey verification failed. Try again.');
          setPasskeyBusy(false);
          return;
        }
      } else {
        await new Promise((resolve) => window.setTimeout(resolve, 420));
      }
      setPasskeyBusy(false);
      setPasskeyStep(false);
      await runWalletPay();
    } catch (e) {
      setPasskeyBusy(false);
      setPasskeyError(describePasskeyError(e));
    }
  }

  function handleClose() {
    if (busy || passkeyBusy) return;
    onClose();
  }

  return (
    <Sheet
      open
      onClose={handleClose}
      title={passkeyStep ? 'Confirm with passkey' : 'Kivo Code'}
    >
      {passkeyStep ? (
        <div className="pb-1 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-butter/30 bg-butter/10 text-butter-300">
            <Fingerprint className="h-8 w-8" strokeWidth={1.8} />
          </div>
          <h2 className="mt-3 text-[20px] font-bold tracking-[-0.02em] text-cream">
            Confirm {formatUsd(amount)} to {payload.payee}
          </h2>
          <p className="mx-auto mt-1.5 max-w-[300px] text-[12.5px] leading-relaxed text-cream-dim">
            This wallet payment is above your {formatRuleUsd(rules.requirePasskeyAboveUsd)}{' '}
            passkey threshold in Wallet Rules.
          </p>

          {passkeyError ? (
            <div
              role="alert"
              className="mt-3 flex items-start gap-2 rounded-2xl border border-danger/30 bg-danger/10 px-3.5 py-3 text-left text-[12px] font-semibold leading-relaxed text-[#B91C1C]"
            >
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{passkeyError}</span>
            </div>
          ) : null}

          <button
            type="button"
            onClick={handlePasskeyConfirm}
            disabled={passkeyBusy}
            className="btn-primary mt-5 h-[52px] w-full text-[14px]"
          >
            {passkeyBusy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Fingerprint className="h-4 w-4" />
            )}
            {passkeyBusy
              ? 'Verifying…'
              : authMethod === 'webauthn'
                ? 'Confirm with Passkey'
                : 'Confirm with Demo Passkey'}
          </button>
          <button
            type="button"
            onClick={() => {
              setPasskeyStep(false);
              setPasskeyError(null);
            }}
            disabled={passkeyBusy}
            className="btn-ghost mt-1 h-11 w-full text-[13px]"
          >
            Back
          </button>
          <p className="mt-2 text-[10.5px] leading-relaxed text-cream-mute">
            {authMethod === 'webauthn'
              ? 'Uses Face ID / Touch ID / Windows Hello via WebAuthn.'
              : 'Demo Passkey is active for this session. Real passkey confirmation uses WebAuthn.'}
          </p>
        </div>
      ) : (
        <div className="pb-1">
          <div className="text-center">
            <span className="chip">
              <span className="h-1.5 w-1.5 rounded-full bg-butter" />
              {source ? SOURCE_LABEL[source] : 'Payment request'}
            </span>
            {localCurrency && corridor ? (
              <>
                <p className="mt-3 text-[11px] font-bold uppercase tracking-[0.16em] text-cream-mute">
                  {payload.payee} requested
                </p>
                <h2 className="mt-0.5 text-[21px] font-bold leading-tight tracking-[-0.02em] text-cream">
                  {formatLocal(localAmount, localCurrency)}
                  {payload.memo ? (
                    <span className="block text-[12.5px] font-medium text-cream-mute">
                      for “{payload.memo}”
                    </span>
                  ) : null}
                </h2>
                <p className="tabular mt-2 text-[34px] font-semibold leading-none tracking-[-0.045em] text-cream">
                  ≈ {formatUsd(amount)}
                </p>
                <p className="mt-1.5 text-[11.5px] font-medium text-cream-mute">
                  {formatUsd(amount)} Test Dollars
                </p>
                <div className="mx-auto mt-3 max-w-[320px] rounded-2xl border border-mint/25 bg-mint/[0.06] px-3.5 py-2.5 text-left">
                  <p className="text-[9.5px] font-bold uppercase tracking-[0.12em] text-mint/80">
                    Cross-border corridor · {corridor.sendCurrency} → {corridor.receiveCurrency}
                  </p>
                  <div className="mt-1.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-cream-mute">
                        You send
                      </p>
                      <p className="tabular text-[14px] font-extrabold text-cream">
                        ≈ {formatLocal(corridor.sendAmount, corridor.sendCurrency)}
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-mint" />
                    <div className="min-w-0 text-right">
                      <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-cream-mute">
                        {payload.payee} receives
                      </p>
                      <p className="tabular text-[14px] font-extrabold text-mint">
                        {formatLocal(corridor.receiveAmount, corridor.receiveCurrency)}
                      </p>
                    </div>
                  </div>
                  <p className="mt-1.5 text-[10px] leading-relaxed text-cream-mute">
                    Shown at Kivo reference rate · {settleNote(fiberMode)}
                  </p>
                </div>
              </>
            ) : (
              <>
                <p className="mt-3 text-[11px] font-bold uppercase tracking-[0.16em] text-cream-mute">
                  Pay
                </p>
                <h2 className="mt-0.5 text-[21px] font-bold leading-tight tracking-[-0.02em] text-cream">
                  {payload.payee}
                </h2>
                {payload.memo ? (
                  <p className="mt-0.5 text-[12px] text-cream-mute">“{payload.memo}”</p>
                ) : null}
                <p className="tabular mt-3 text-[40px] font-semibold leading-none tracking-[-0.045em] text-cream">
                  {formatUsd(amount)}
                </p>
                <p className="mt-1.5 text-[11.5px] font-medium text-cream-mute">
                  {formatUsd(amount)} Test Dollars
                  {currency !== 'USD' ? ` · ≈ ${formatMoney(amount, currency)}` : ''}
                </p>
              </>
            )}
          </div>

          <div className="mt-5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="label mb-0">Pay from</span>
              <span className="text-[10px] font-semibold text-cream-mute">
                {lockedKeyId ? 'Your allowance key only' : 'Policy checks before Fiber'}
              </span>
            </div>

            <div className="space-y-2" role="radiogroup" aria-label="Pay from">
              {visibleKeys.map((k) => {
                const active = effectiveTarget === k.id;
                const colors = avatarFor(k.label);
                const frozen = k.frozen;
                const expired = isKeyExpired(k);
                return (
                  <button
                    key={k.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => {
                      setTarget(k.id);
                      setError(null);
                    }}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-2xl border px-3.5 py-3 text-left transition-all active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/60',
                      active
                        ? 'border-butter/70 bg-butter/[0.08]'
                        : 'border-black/[0.07] bg-black/[0.035] hover:bg-black/[0.05]',
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[11px] font-extrabold',
                        k.kind === 'agent' && 'border border-butter/25 bg-butter/10 text-butter-300',
                      )}
                      style={
                        k.kind === 'allowance'
                          ? { backgroundColor: colors.bg, color: colors.fg }
                          : undefined
                      }
                    >
                      {k.kind === 'allowance' ? initials(k.label) : <KeyRound className="h-4 w-4" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-bold text-cream">
                        {k.label}
                      </span>
                      <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[10.5px] text-cream-mute">
                        <span>
                          {k.kind === 'allowance' ? 'Allowance key' : 'Agent key'} ·{' '}
                          {formatUsd(keyRemaining(k))} left {periodLabel(k)}
                        </span>
                        <span>· {formatUsd(k.maxPerTapUsd)} max / tap</span>
                        {frozen ? (
                          <span className="inline-flex items-center gap-0.5 font-bold text-warn">
                            <Snowflake className="h-3 w-3" /> Frozen
                          </span>
                        ) : null}
                        {expired ? <span className="font-bold text-danger">Expired</span> : null}
                      </span>
                    </span>
                    <span
                      className={cn(
                        'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border',
                        active
                          ? 'border-butter bg-butter text-[#211905]'
                          : 'border-black/[0.12] text-transparent',
                      )}
                    >
                      <Check className="h-3 w-3" strokeWidth={3} />
                    </span>
                  </button>
                );
              })}

              {!lockedKeyId ? (
              <button
                type="button"
                role="radio"
                aria-checked={usingWallet}
                onClick={() => {
                  setTarget('wallet');
                  setError(null);
                }}
                className={cn(
                  'flex w-full items-center gap-3 rounded-2xl border px-3.5 py-3 text-left transition-all active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/60',
                  usingWallet
                    ? 'border-butter/70 bg-butter/[0.08]'
                    : 'border-black/[0.07] bg-black/[0.035] hover:bg-black/[0.05]',
                )}
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-black/[0.08] bg-black/[0.05] text-cream-dim">
                  <Wallet className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-bold text-cream">Wallet</span>
                  <span className="mt-0.5 block text-[10.5px] text-cream-mute">
                    {formatUsd(balanceUsd)} available · passkey above{' '}
                    {rules.requirePasskeyAboveUsd === 0
                      ? 'every send'
                      : formatRuleUsd(rules.requirePasskeyAboveUsd)}
                  </span>
                </span>
                <span
                  className={cn(
                    'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border',
                    usingWallet
                      ? 'border-butter bg-butter text-[#211905]'
                      : 'border-black/[0.12] text-transparent',
                  )}
                >
                  <Check className="h-3 w-3" strokeWidth={3} />
                </span>
              </button>
              ) : null}
            </div>
            {lockedKeyId && visibleKeys.length === 0 ? (
              <p className="rounded-2xl border border-danger/30 bg-danger/10 px-3.5 py-3 text-[12px] font-semibold text-[#B91C1C]">
                This allowance key is no longer available in this wallet.
              </p>
            ) : null}
          </div>

          {error ? (
            <div
              role="alert"
              className="mt-3 flex items-start gap-2.5 rounded-2xl border border-danger/30 bg-danger/10 px-3.5 py-3 text-[12.5px] font-semibold leading-relaxed text-[#B91C1C]"
            >
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          ) : null}

          <button
            type="button"
            onClick={() => void handlePay()}
            disabled={busy}
            className="btn-primary mt-4 min-h-[52px] w-full px-5 py-3 text-[14px] leading-snug"
          >
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : needsPasskey ? (
              <Fingerprint className="h-4 w-4" />
            ) : (
              <ArrowRight className="h-4 w-4" />
            )}
            {busy
              ? 'Paying…'
              : needsPasskey
                ? `Confirm with Passkey · ${formatUsd(amount)}`
                : usingWallet
                  ? `Pay ${formatUsd(amount)} from Wallet`
                  : `Pay ${formatUsd(amount)} from ${shortName(activeKey?.label ?? '')}’s key`}
          </button>

          <p className="mt-2.5 px-1 text-center text-[10.5px] leading-relaxed text-cream-mute">
            Caps, allowlist, expiry, freeze and balance are checked before any Fiber payment is
            dispatched. A refused scan moves $0.00, and still logs a receipt.
          </p>
        </div>
      )}
    </Sheet>
  );
}
