'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Copy,
  CreditCard,
  Fingerprint,
  Loader2,
  Lock,
  PiggyBank,
  QrCode,
  RotateCw,
  Server,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Store,
} from 'lucide-react';
import CurrencySelector from '@/components/CurrencySelector';
import ModeBadge from '@/components/ModeBadge';
import PageHeader from '@/components/PageHeader';
import { TEAL_CARD_CLASS, TealRings } from '@/components/TealCard';
import { useWallet } from '@/context/WalletContext';
import { memberSinceLabel, shortAddress } from '@/lib/address';
import { formatRuleUsd, formatUsd, round2 } from '@/lib/currency';
import { cn, formatDateTime, initials, shortHash } from '@/lib/format';
import type { FiberNodeSummary } from '@/lib/fiber/types';

function NodeStatus({ label, node }: { label: string; node: FiberNodeSummary | null | undefined }) {
  const reachable = !!node?.reachable;
  return (
    <div className="flex items-start justify-between gap-3 border-b border-black/[0.06] py-3 last:border-b-0">
      <div className="min-w-0">
        <p className="text-[12.5px] font-bold text-cream">{label}</p>
        {reachable ? (
          <>
            <p className="mt-0.5 text-[11.5px] text-cream-dim">
              {node?.nodeName || 'fnn node'}
              {node?.version ? ` · Fiber v${node.version}` : ''}
            </p>
            {node?.pubkey ? (
              <p className="mt-0.5 truncate font-mono text-[10px] text-cream-mute">
                {shortHash(node.pubkey, 12, 8)}
              </p>
            ) : null}
            <p className="mt-0.5 text-[10.5px] text-cream-mute">
              {node?.readyChannels ?? 0} of {node?.channelCount ?? 0} channel
              {(node?.channelCount ?? 0) === 1 ? '' : 's'} ready · {node?.peersCount ?? 0} peer
              {(node?.peersCount ?? 0) === 1 ? '' : 's'}
            </p>
          </>
        ) : (
          <p className="mt-0.5 text-[11.5px] leading-relaxed text-cream-mute">
            {node?.error ? 'Not reachable on this device' : 'Not connected'}
          </p>
        )}
      </div>
      <span
        className={cn(
          'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-bold',
          reachable
            ? 'border-mint/30 bg-mint/10 text-mint'
            : 'border-black/[0.08] bg-black/[0.045] text-cream-mute',
        )}
      >
        <span
          className={cn('h-1.5 w-1.5 rounded-full', reachable ? 'bg-mint' : 'bg-cream-mute')}
        />
        {reachable ? 'Reachable' : 'Offline'}
      </span>
    </div>
  );
}

export default function MePage() {
  const {
    authMethod,
    passkeyInfo,
    backupPasskeyInfo,
    addBackupPasskey,
    removeBackupPasskey,
    lock,
    rules,
    fiberStatus,
    fiberMode,
    fiberLoading,
    refreshFiberStatus,
    resetDemo,
    profile,
    ownerName,
    walletMode,
    isStandalone,
    switchToOwner,
    card,
    savings,
    shop,
    shopSalesTodayUsd,
    isShopHelper,
    shopTerminal,
    txs,
    keys,
    walletAddress,
    walletCreatedAt,
    notify,
    recoveryInfo,
  } = useWallet();
  const router = useRouter();

  const [backupBusy, setBackupBusy] = useState(false);
  const [backupError, setBackupError] = useState<string | null>(null);
  const [addressCopied, setAddressCopied] = useState(false);

  const status = fiberStatus;
  const checkedLabel = status?.checkedAt ? formatDateTime(status.checkedAt) : null;

  const paymentTypes = new Set(['send', 'allowance_spend', 'agent_spend', 'card_spend', 'shop_sale']);
  const scopedTxs =
    profile.role === 'dependent' && profile.keyId
      ? txs.filter((t) => t.keyId === profile.keyId)
      : txs;
  const settledPayments = scopedTxs.filter(
    (t) => t.status === 'settled' && paymentTypes.has(t.type),
  );
  const paymentsCount = settledPayments.length;
  const movedUsd = round2(
    settledPayments.reduce((sum, t) => sum + Math.abs(t.amountUsd), 0),
  );
  const keysCount = profile.role === 'dependent' ? 1 : keys.length;
  const memberSince = memberSinceLabel(walletCreatedAt);

  async function copyAddress() {
    try {
      await navigator.clipboard.writeText(walletAddress);
      setAddressCopied(true);
      window.setTimeout(() => setAddressCopied(false), 1600);
    } catch {
      notify('Could not copy the address, long-press to copy it manually.');
    }
  }

  async function handleAddBackup() {
    setBackupError(null);
    setBackupBusy(true);
    const res = await addBackupPasskey();
    setBackupBusy(false);
    if (!res.ok) setBackupError(res.error ?? 'Could not add a backup passkey.');
  }

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Me"
        subtitle="Your address, passkey, display currency and Fiber status."
        right={<ModeBadge />}
      />

      {/* You, profile, Fiber address, QR + stats (teal card design) */}
      <section className={`${TEAL_CARD_CLASS} p-4`} aria-label="Your profile">
        <TealRings />
        <div className="relative flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-3">
              <span
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#0A241F]/15 bg-[#0A241F] text-[13px] font-extrabold text-[#F7E08B]"
                aria-hidden="true"
              >
                {initials(profile.name || 'Kivo')}
              </span>
              <div className="min-w-0">
                <p className="truncate text-[19px] font-extrabold leading-tight tracking-[-0.03em] text-[#0A241F]">
                  {profile.name}
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-[#0A241F]/65">
                  Member since {memberSince}
                </p>
              </div>
            </div>

            <div className="mt-4">
              <p className="text-[11px] font-semibold text-[#0A241F]/75">
                {profile.role === 'dependent' && !isStandalone
                  ? 'Household address on Fiber'
                  : 'Your address on Fiber'}
              </p>
              <span className="chip mt-1.5 border-[#0A241F]/25 bg-[#0A241F]/[0.07] text-[#0A241F]">
                Fiber Testnet
              </span>
              <p
                className="mt-1.5 break-all font-mono text-[17px] font-extrabold tracking-[-0.01em] text-[#0A241F]"
                title={walletAddress}
              >
                {shortAddress(walletAddress)}
              </p>
              <button
                type="button"
                onClick={() => void copyAddress()}
                aria-label="Copy wallet address"
                className="mt-2 inline-flex h-9 items-center gap-1.5 rounded-full border border-[#0A241F]/25 bg-[#0A241F]/[0.07] px-3.5 text-[12px] font-bold text-[#0A241F] transition-colors hover:bg-[#0A241F]/[0.12] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A241F]/50"
              >
                {addressCopied ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {addressCopied ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>

          <div
            className="shrink-0 rounded-2xl bg-white p-2 shadow-[0_12px_28px_-16px_rgba(0,0,0,0.5)]"
            aria-label={`QR code for address ${shortAddress(walletAddress)}`}
          >
            <QRCodeSVG
              value={walletAddress}
              size={96}
              level="M"
              bgColor="#FFFFFF"
              fgColor="#0B100E"
            />
          </div>
        </div>

        <div className="relative mt-4 grid grid-cols-3 gap-2" aria-label="Wallet stats">
          <div className="rounded-2xl border border-[#0A241F]/15 bg-white/30 px-2 py-2.5 text-center">
            <p className="tabular text-[17px] font-extrabold leading-none text-[#0A241F]">
              {paymentsCount}
            </p>
            <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.1em] text-[#0A241F]/60">
              Payments
            </p>
          </div>
          <div className="rounded-2xl border border-[#0A241F]/15 bg-white/30 px-2 py-2.5 text-center">
            <p className="tabular text-[17px] font-extrabold leading-none text-[#0A241F]">
              {keysCount}
            </p>
            <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.1em] text-[#0A241F]/60">
              Keys
            </p>
          </div>
          <div className="rounded-2xl border border-[#0A241F]/15 bg-white/30 px-2 py-2.5 text-center">
            <p className="tabular truncate text-[15px] font-extrabold leading-none text-[#0A241F]">
              {formatUsd(movedUsd)}
            </p>
            <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.1em] text-[#0A241F]/60">
              Moved
            </p>
          </div>
        </div>

        <p className="relative mt-3 text-[10.5px] leading-relaxed text-[#0A241F]/65">
          Test address generated for your Kivo wallet, Fiber-style public key for this build. Real
          per-user Fiber nodes &amp; channels are coming soon; live payments currently settle
          through Kivo’s local Fiber nodes.
        </p>
      </section>

      {/* Passkey & lock */}
      <section className="card mt-4 p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[13px] font-bold text-cream">Passkey &amp; lock</p>
          <span
            className={cn(
              'chip shrink-0',
              authMethod === 'webauthn'
                ? 'border-mint/30 bg-mint/10 text-mint'
                : 'border-butter/25 bg-butter/10 text-butter-300',
            )}
          >
            <Fingerprint className="h-3 w-3" />
            {authMethod === 'webauthn' ? 'Face ID / Passkey' : 'Demo Passkey'}
          </span>
        </div>
        <p className="mt-1 text-[11.5px] text-cream-mute">
          {profile.role === 'dependent'
            ? isStandalone
              ? 'Allowance wallet on this device · scoped key only'
              : `Allowance wallet in ${ownerName}’s household`
            : 'Passkey-secured wallet · 12-word recovery phrase'}
        </p>

        <div className="mt-3 rounded-2xl border border-black/[0.06] bg-black/[0.035] px-3.5 py-3">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-cream-mute">
            {profile.role === 'owner' || isStandalone ? 'Credential' : 'Household passkey on this browser'}
          </p>
          {passkeyInfo?.credentialId ? (
            <p className="mt-1 break-all font-mono text-[11px] leading-relaxed text-cream-dim">
              {shortHash(passkeyInfo.credentialId, 22, 10)}
            </p>
          ) : (
            <p className="mt-1 text-[11.5px] leading-relaxed text-cream-dim">
              Demo session active. Lock Kivo and choose “Create my wallet” to register a real Face
              ID / Touch ID / Windows Hello passkey on this device.
            </p>
          )}
          <p className="mt-1.5 text-[10.5px] leading-relaxed text-cream-mute">
            Your passkey stays in your device or password manager. Kivo never sees it.
          </p>
        </div>

        {profile.role === 'dependent' && !isStandalone ? (
          <button
            type="button"
            onClick={() => {
              switchToOwner();
              router.push('/');
            }}
            className="btn-secondary mt-3 h-11 w-full text-[13px]"
          >
            <ArrowLeft className="h-4 w-4" /> Back to {ownerName}’s wallet
          </button>
        ) : null}

        <button type="button" onClick={lock} className="btn-secondary mt-2 h-11 w-full text-[13px]">
          <Lock className="h-4 w-4" /> Lock Kivo
        </button>
      </section>

      {/* Dependent: shop terminal pairing shortcut */}
      {profile.role === 'dependent' && shop ? (
        <Link
          href="/shop"
          className="card-soft mt-4 flex items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-surface-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/60"
        >
          <span className="flex min-w-0 items-center gap-3">
            <Store className="h-[18px] w-[18px] shrink-0 text-butter-300" />
            <span className="min-w-0">
              <span className="block text-[13px] font-bold text-cream">Shop terminal</span>
              <span className="block text-[11px] text-cream-mute">
                {isShopHelper && shopTerminal
                  ? `Paired · ${shopTerminal.name} · take payments for ${shop.name}`
                  : shop.pendingPairing && shop.pendingPairing.keyId === profile.keyId
                    ? `Pairing code waiting, enter it in Shop to take payments for ${shop.name}`
                    : `Enter a pairing code to take payments for ${shop.name}`}
              </span>
            </span>
          </span>
          <ChevronRight className="h-4 w-4 shrink-0 text-cream-mute" />
        </Link>
      ) : null}

      {/* Recovery phrase, real wallets (owner or standalone scoped wallet) */}
      {walletMode === 'wallet' && (profile.role === 'owner' || isStandalone) ? (
        <Link
          href="/recovery"
          className="card mt-4 flex items-center gap-3 p-4 transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/60"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-butter/40 bg-butter/15 text-butter-300">
            <ShieldCheck className="h-[18px] w-[18px]" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-2">
              <span className="text-[13px] font-bold text-cream">Recovery phrase</span>
              {recoveryInfo?.confirmedAt && recoveryInfo?.backupAt ? (
                <span className="chip border-mint/25 bg-mint/10 text-mint">
                  <Check className="h-3 w-3" /> Backed up
                </span>
              ) : (
                <span className="chip border-butter/30 bg-butter/15 text-butter-300">
                  {recoveryInfo ? 'Backup pending' : 'Not set'}
                </span>
              )}
            </span>
            <span className="mt-1 block text-[11.5px] leading-relaxed text-cream-dim">
              Lose your phone, keep your wallet. A 12-word recovery phrase and encrypted backup file
              bring this wallet back on a new device.
            </span>
          </span>
          <ChevronRight className="h-4 w-4 shrink-0 text-cream-mute" />
        </Link>
      ) : null}

      {/* Backup passkey, real wallets only */}
      {profile.role === 'owner' && walletMode === 'wallet' ? (
      <section className="card mt-4 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-black/[0.08] bg-black/[0.045] text-butter-300">
              <ShieldCheck className="h-[18px] w-[18px]" />
            </span>
            <div>
              <h2 className="text-[13px] font-bold text-cream">Backup passkey</h2>
              <p className="mt-1 text-[11.5px] leading-relaxed text-cream-dim">
                Lose your primary passkey? Add a second one, a security key, another phone, or
                your password manager, and unlock Kivo with either.
              </p>
            </div>
          </div>
          {backupPasskeyInfo ? (
            <span className="chip shrink-0 border-mint/25 bg-mint/10 text-mint">
              <Check className="h-3 w-3" /> Added
            </span>
          ) : null}
        </div>

        {backupPasskeyInfo ? (
          <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl border border-black/[0.06] bg-black/[0.035] px-3.5 py-3">
            <div className="min-w-0">
              <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-cream-mute">
                Backup credential
              </p>
              <p className="mt-1 break-all font-mono text-[10.5px] leading-relaxed text-cream-dim">
                {shortHash(backupPasskeyInfo.credentialId, 22, 10)}
              </p>
              <p className="mt-0.5 text-[10.5px] text-cream-mute">
                Added {formatDateTime(backupPasskeyInfo.createdAt)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setBackupError(null);
                removeBackupPasskey();
              }}
              className="shrink-0 rounded-full border border-black/[0.08] bg-black/[0.045] px-3 py-1.5 text-[11px] font-bold text-cream-dim transition-colors hover:bg-black/[0.07] hover:text-cream"
            >
              Remove
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => void handleAddBackup()}
            disabled={backupBusy}
            className="btn-secondary mt-3 h-11 w-full text-[12.5px]"
          >
            {backupBusy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Fingerprint className="h-4 w-4" />
            )}
            {backupBusy ? 'Waiting for backup passkey…' : 'Add backup passkey'}
          </button>
        )}

        {backupError ? (
          <p
            role="alert"
            className="mt-3 flex items-start gap-2 rounded-xl border border-danger/25 bg-danger/10 px-3 py-2.5 text-[11.5px] font-semibold leading-snug text-[#B91C1C]"
          >
            <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {backupError}
          </p>
        ) : null}

        <p className="mt-3 text-[10.5px] leading-relaxed text-cream-mute">
          Either passkey unlocks Kivo on this browser. To bring the wallet to a new phone, use your
          recovery phrase and encrypted backup file; live cross-device sync is on the roadmap.
        </p>
      </section>
      ) : null}

      {/* Currency */}
      <section className="card mt-4 p-4">
        <h2 className="text-[13px] font-bold text-cream">Display currency</h2>
        <p className="mt-0.5 text-[11.5px] leading-relaxed text-cream-dim">
          See every balance in the currency you think in. Rates are reference values for display
          only.
        </p>
        <CurrencySelector variant="list" className="mt-3" />
      </section>

      {/* Wallet Rules shortcut (owner) */}
      {profile.role === 'owner' ? (
        <>
          <Link
            href="/me/rules"
            className="card mt-4 flex items-center justify-between gap-3 p-4 transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/60"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-butter/25 bg-butter/10 text-butter-300">
                <SlidersHorizontal className="h-[18px] w-[18px]" />
              </span>
              <div className="min-w-0">
                <p className="text-[13.5px] font-bold text-cream">Wallet Rules</p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-cream-mute">
                  Max {formatRuleUsd(rules.globalMaxPerTapUsd)} / tap · weekly default{' '}
                  {formatRuleUsd(rules.defaultWeeklyAllowanceUsd)} · passkey above{' '}
                  {rules.requirePasskeyAboveUsd === 0
                    ? 'every send'
                    : formatRuleUsd(rules.requirePasskeyAboveUsd)}
                </p>
                {rules.panicFreezeAll ? (
                  <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-danger">
                    <ShieldAlert className="h-3 w-3" /> Panic Freeze is ON, all keys blocked
                  </p>
                ) : null}
              </div>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-cream-mute" />
          </Link>

          {/* Savings shortcut */}
          <Link
            href="/savings"
            className="card-soft mt-3 flex items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-surface-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/60"
          >
            <span className="flex min-w-0 items-center gap-3">
              <PiggyBank className="h-[18px] w-[18px] shrink-0 text-mint" />
              <span className="min-w-0">
                <span className="block text-[13px] font-bold text-cream">Savings</span>
                <span className="block text-[11px] text-cream-mute">
                  Personal {formatUsd(savings.personal.balanceUsd)} · Family{' '}
                  {formatUsd(savings.family.balanceUsd)} · test yield, not a promise
                </span>
              </span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-cream-mute" />
          </Link>

          {/* Shop shortcut */}
          <Link
            href="/shop"
            className="card-soft mt-3 flex items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-surface-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/60"
          >
            <span className="flex min-w-0 items-center gap-3">
              <Store className="h-[18px] w-[18px] shrink-0 text-[#0369A1]" />
              <span className="min-w-0">
                <span className="block text-[13px] font-bold text-cream">Kivo Shop</span>
                <span className="block text-[11px] text-cream-mute">
                  {shop
                    ? `${shop.name} · ${formatUsd(shopSalesTodayUsd)} taken today · ${shop.paused ? 'Paused' : 'Open'}`
                    : 'Open a shop while family helps · test shop · real acquiring coming soon'}
                </span>
              </span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-cream-mute" />
          </Link>

          {/* Kivo Dollar Card shortcut */}
          <Link
            href="/card"
            className="card-soft mt-3 flex items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-surface-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/60"
          >
            <span className="flex min-w-0 items-center gap-3">
              <CreditCard className="h-[18px] w-[18px] shrink-0 text-butter-300" />
              <span className="min-w-0">
                <span className="block text-[13px] font-bold text-cream">Kivo Dollar Card</span>
                <span className="block text-[11px] text-cream-mute">
                  {card
                    ? `Test card · ${formatUsd(card.balanceUsd)} balance · ${card.frozen ? 'Frozen' : 'Active'}`
                    : 'Test card for subscriptions · real issuing coming soon'}
                </span>
              </span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-cream-mute" />
          </Link>

          {/* Receive QR shortcut */}
          <Link
            href="/pay?tab=receive"
            className="card-soft mt-3 flex items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-surface-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/60"
          >
            <span className="flex min-w-0 items-center gap-3">
              <QrCode className="h-[18px] w-[18px] shrink-0 text-cream-dim" />
              <span className="min-w-0">
                <span className="block text-[13px] font-bold text-cream">Your receive QR &amp; invoice</span>
                <span className="block text-[11px] text-cream-mute">
                  Request Test Dollars with a copyable Fiber invoice
                </span>
              </span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-cream-mute" />
          </Link>
        </>
      ) : (
        <section className="card mt-4 p-4">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-butter/25 bg-butter/10 text-butter-300">
              <SlidersHorizontal className="h-[18px] w-[18px]" />
            </span>
            <div className="min-w-0">
              <p className="text-[13px] font-bold text-cream">Wallet Rules</p>
              <p className="mt-1 text-[11.5px] leading-relaxed text-cream-dim">
                {isStandalone
                  ? 'Your allowance key shipped with its own caps, expiry and allowlist from the invite. Every spend is checked against them before a Fiber payment is sent.'
                  : `Caps, allowlist, money limits and Panic Freeze are set by ${ownerName}. Your allowance wallet follows them instantly.`}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Fiber Network status */}
      <section className="card mt-4 p-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-[13px] font-bold text-cream">
            <Server className="h-4 w-4 text-mint" /> Fiber Network
          </h2>
          <button
            type="button"
            onClick={() => void refreshFiberStatus()}
            disabled={fiberLoading}
            className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.08] bg-black/[0.045] px-2.5 py-1 text-[11px] font-bold text-cream-dim transition-colors hover:bg-black/[0.07] hover:text-cream disabled:opacity-50"
          >
            <RotateCw className={cn('h-3 w-3', fiberLoading && 'animate-spin')} />
            Refresh
          </button>
        </div>

        <div className="mt-2">
          <NodeStatus label="Owner node (payer)" node={status?.owner} />
          <NodeStatus label="Recipient node (payee)" node={status?.recipient} />
        </div>

        {status?.endpoints ? (
          <div className="mt-3 space-y-1 rounded-2xl border border-black/[0.06] bg-black/[0.04] px-3.5 py-2.5 font-mono text-[10px] leading-relaxed text-cream-mute">
            <p>owner · {status.endpoints.owner}</p>
            <p>recipient · {status.endpoints.recipient}</p>
          </div>
        ) : null}

        <p
          className={cn(
            'mt-3 rounded-2xl border px-3.5 py-2.5 text-[11px] leading-relaxed',
            fiberMode === 'live'
              ? 'border-mint/25 bg-mint/10 text-[#166534]'
              : 'border-warn/25 bg-warn/10 text-[#92400E]',
          )}
        >
          {fiberMode === 'live'
            ? 'Live Fiber Testnet is active: payments settle through your local fnn nodes and receipts show the node’s real payment hash, fee and measured latency.'
            : 'Interactive Sandbox is active: no local fnn node answered, so payments are clearly labelled simulations. Set FIBER_OWNER_RPC_URL and FIBER_RECIPIENT_RPC_URL to go live.'}
        </p>
        {fiberMode === 'sandbox' && status?.reason ? (
          <p className="mt-1.5 break-words text-[10.5px] text-cream-mute">Reason: {status.reason}</p>
        ) : null}
        {checkedLabel ? (
          <p className="mt-2 text-[10.5px] text-cream-mute">Last checked {checkedLabel}</p>
        ) : null}

        <Link
          href="/ckb"
          className="mt-3 flex items-center justify-between gap-3 rounded-2xl border border-black/[0.06] bg-white px-3.5 py-3 transition-colors hover:bg-butter/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/70"
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-[#FFD64F] text-[17px] leading-none"
              aria-hidden="true"
            >
              🪙
            </span>
            <span className="min-w-0">
              <span className="block text-[12.5px] font-extrabold text-cream">
                CKB &amp; Fiber channel
              </span>
              <span className="block truncate text-[11px] font-semibold text-cream-mute">
                {status?.channel
                  ? `${status.channel.localCkb.toFixed(2)} CKB your side · ${status.channel.remoteCkb.toFixed(2)} CKB other side`
                  : 'See what backs your Test Dollars'}
              </span>
            </span>
          </span>
          <ChevronRight className="h-4 w-4 shrink-0 text-cream-mute" />
        </Link>
      </section>

      {/* Reset demo (only in explicit demo mode) */}
      {profile.role === 'owner' && walletMode === 'demo' ? (
        <section className="mt-4 rounded-2xl border border-black/[0.06] bg-black/[0.025] px-4 py-3.5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[12.5px] font-bold text-cream">Reset demo data</p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-cream-mute">
                Restores the sample wallet, Sam’s allowance, rules and receipts on this device.
              </p>
            </div>
            <button
              type="button"
              onClick={resetDemo}
              className="shrink-0 rounded-full border border-black/[0.08] bg-black/[0.045] px-3 py-1.5 text-[11.5px] font-bold text-cream-dim transition-colors hover:bg-black/[0.07] hover:text-cream"
            >
              Reset
            </button>
          </div>
        </section>
      ) : null}

      <p className="mt-5 text-center text-[10.5px] leading-relaxed text-cream-mute">
        Kivo v0.1 · Built for the CKBoost Fiber Network Product Hackathon
        <br />
        Test Dollars are demo units, not real money.
      </p>
    </div>
  );
}
