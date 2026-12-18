'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpFromLine,
  ChevronRight,
  CreditCard,
  Plus,
  QrCode,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  Store,
} from 'lucide-react';
import AddMoneySheet from '@/components/AddMoneySheet';
import CashOutSheet from '@/components/CashOutSheet';
import CurrencySelector from '@/components/CurrencySelector';
import DependentHome from '@/components/DependentHome';
import ModeBadge from '@/components/ModeBadge';
import SendAgainRow from '@/components/SendAgainRow';
import SlideToSave from '@/components/SlideToSave';
import StickerSheet from '@/components/StickerSheet';
import TxRow from '@/components/TxRow';
import { useWallet } from '@/context/WalletContext';
import { CURRENCY_MAP, convertFromUsd, formatMoney, formatRuleUsd, formatUsd } from '@/lib/currency';
import { ordinal } from '@/lib/savings';
import { avatarFor, initials, isKeyExpired, keyRemaining } from '@/lib/format';

export default function HomePage() {
  const { profile } = useWallet();
  if (profile.role === 'dependent') return <DependentHome />;
  return <OwnerHome />;
}

function OwnerHome() {
  const {
    ownerName,
    sticker,
    balanceUsd,
    keys,
    rules,
    txs,
    openReceipt,
    currency,
    card,
    savings,
    shop,
    shopSalesTodayUsd,
    saveToSavings,
    notify,
    isDemo,
    recoveryInfo,
  } = useWallet();

  const backupNeeded = !isDemo && (!recoveryInfo || !recoveryInfo.confirmedAt || !recoveryInfo.backupAt);
  const backupTitle = !recoveryInfo
    ? 'Add a recovery phrase'
    : !recoveryInfo.confirmedAt
      ? 'Save your recovery phrase'
      : 'Back up your wallet';
  const backupText = !recoveryInfo
    ? 'Lose your phone, keep your wallet. Get a 12-word backup phrase.'
    : !recoveryInfo.confirmedAt
      ? 'Write down your 12 words so you can restore this wallet on a new phone.'
      : 'Download an encrypted backup file so you can restore this wallet on a new phone.';

  const [addMoneyOpen, setAddMoneyOpen] = useState(false);
  const [cashOutOpen, setCashOutOpen] = useState(false);
  const [stickerOpen, setStickerOpen] = useState(false);
  const [today, setToday] = useState('');

  useEffect(() => {
    setToday(
      new Date().toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long' }),
    );
  }, []);

  const allowances = keys.filter((k) => k.kind === 'allowance');
  const featured =
    allowances.find((k) => !k.frozen && !isKeyExpired(k)) ?? allowances[0] ?? null;
  const recent = [...txs]
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, 3);

  /* Balance hero: big whole amount + smaller decimals (GoHenry-style). */
  const info = CURRENCY_MAP[currency];
  const rawBalance = convertFromUsd(balanceUsd, currency);
  const wholeNum = Math.floor(rawBalance + 1e-9);
  const wholeStr = new Intl.NumberFormat('en-US').format(wholeNum);
  const frac =
    info.decimals > 0 ? String(Math.round((rawBalance - wholeNum) * 100)).padStart(2, '0') : null;
  /* Fit the hero amount to the space left of the tick dial so long amounts
     (e.g. ₦104,000 or Rp1,053,000) shrink instead of covering the dial. */
  const amountLabel = `${info.symbol}${wholeStr}`;
  const widthUnits = amountLabel.length * 0.62 + (frac !== null ? 0.93 : 0);
  const mainSize = Math.max(24, Math.min(60, Math.floor(268 / widthUnits)));
  const fracSize = Math.max(14, Math.round(mainSize * 0.5));

  const avatar = avatarFor(ownerName);
  const totalSaved = savings.personal.balanceUsd + savings.family.balanceUsd;
  const plan = savings.familyPlan;
  const planPct = plan
    ? Math.min(100, Math.round((savings.family.balanceUsd / Math.max(0.01, plan.amountUsd)) * 100))
    : 0;

  function handleQuickSave() {
    const res = saveToSavings('personal', 5);
    if (!res.ok) notify(res.error ?? 'Could not move Test Dollars to savings.');
  }

  return (
    <div className="animate-fade-up space-y-5 pb-2">
      {/* Header: sticker avatar + greeting + mode / currency */}
      <header className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={() => setStickerOpen(true)}
            aria-label="Change sticker"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-[15px] font-extrabold shadow-[0_12px_22px_-12px_rgba(70,45,10,0.5)] transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/70"
            style={
              sticker
                ? { background: 'linear-gradient(135deg,#FFE08A,#FFB629)' }
                : { backgroundColor: avatar.bg, color: avatar.fg }
            }
          >
            {sticker ? (
              <span className="text-[27px] leading-none" aria-hidden="true">
                {sticker}
              </span>
            ) : (
              initials(ownerName)
            )}
          </button>
          <div className="min-w-0">
            <p className="truncate text-[11px] font-bold text-cream-mute">{today || '\u00A0'}</p>
            <p className="truncate text-[18px] font-extrabold leading-tight tracking-[-0.02em] text-cream">
              Hi, {ownerName}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <CurrencySelector />
          <ModeBadge />
        </div>
      </header>

      {/* Balance hero */}
      <section aria-label={`Available balance: ${formatMoney(balanceUsd, currency)}`} className="relative">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-cream-mute">
          Available balance
        </p>
        <div className="mt-1.5 flex items-end justify-between gap-2">
          <div className="min-w-0 flex-1">
            <p className="tabular flex flex-nowrap items-baseline font-extrabold leading-[0.85] tracking-[-0.055em] text-cream">
              <span className="whitespace-nowrap" style={{ fontSize: `${mainSize}px` }}>
                {info.symbol}
                {wholeStr}
              </span>
              {frac !== null ? (
                <span
                  className="whitespace-nowrap tracking-[-0.04em]"
                  style={{ fontSize: `${fracSize}px` }}
                >
                  .{frac}
                </span>
              ) : null}
            </p>
            <p className="mt-3 inline-flex flex-wrap items-center gap-x-1.5 rounded-full bg-white/85 px-3.5 py-1.5 text-[12px] font-semibold text-cream-dim shadow-[0_8px_20px_-14px_rgba(70,45,10,0.45)]">
              <span className="font-extrabold text-cream">{formatUsd(balanceUsd)} Test Dollars</span>
              <span className="text-cream-mute">·</span>
              <Link
                href="/ckb"
                className="inline-flex items-center gap-0.5 rounded-full font-extrabold text-butter-300 transition-colors hover:text-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/70"
              >
                Fiber Channel <ChevronRight className="h-3 w-3" />
              </Link>
            </p>
          </div>
          {/* Playful tick-dial with coin */}
          <div className="relative mb-1 h-[96px] w-[96px] shrink-0" aria-hidden="true">
            <svg viewBox="0 0 100 100" className="h-full w-full">
              {Array.from({ length: 17 }).map((_, i) => {
                const angle = -112 + i * 13.5;
                const major = i === 10;
                return (
                  <line
                    key={i}
                    x1="50"
                    y1="6"
                    x2="50"
                    y2={major ? 21 : 13}
                    transform={`rotate(${angle} 50 50)`}
                    stroke={major ? '#FF6A1A' : '#16130F'}
                    strokeOpacity={major ? 1 : 0.16}
                    strokeWidth={major ? 4.5 : 2.6}
                    strokeLinecap="round"
                  />
                );
              })}
            </svg>
            <span className="absolute bottom-0 right-1 text-[27px] leading-none drop-shadow-sm">🪙</span>
            <span className="absolute right-7 top-0 text-[15px] leading-none">✨</span>
          </div>
        </div>
      </section>

      {/* Recovery phrase nudge: owner real wallets until phrase + backup file exist */}
      {backupNeeded ? (
        <Link
          href="/recovery"
          className="flex items-center gap-3 rounded-[22px] border border-butter/60 bg-butter/20 px-3.5 py-3 transition-colors hover:bg-butter/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/70"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-butter text-[#211905] shadow-[0_8px_16px_-10px_rgba(240,169,10,0.9)]">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[12.5px] font-extrabold leading-tight text-cream">
              {backupTitle}
            </span>
            <span className="mt-0.5 block text-[10.5px] font-semibold leading-snug text-cream-dim">
              {backupText}
            </span>
          </span>
          <span className="shrink-0 rounded-full bg-white px-3 py-1.5 text-[11px] font-extrabold text-cream shadow-[0_6px_14px_-8px_rgba(70,45,10,0.5)]">
            Back up
          </span>
        </Link>
      ) : null}

      {/* Action pills (Add / Send / Receive / Cash out) */}
      <section aria-label="Quick actions" className="grid grid-cols-4 gap-2">
        <button
          type="button"
          onClick={() => setAddMoneyOpen(true)}
          aria-label="Add money"
          className="group flex flex-col items-center gap-1.5 rounded-3xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/70"
        >
          <span className="flex h-[46px] w-full items-center justify-center rounded-full bg-gradient-to-b from-[#FF8A3D] to-[#FF5A0F] text-white shadow-[0_12px_20px_-10px_rgba(255,90,15,0.75)] transition-transform group-active:scale-95">
            <Plus className="h-[22px] w-[22px]" strokeWidth={3} />
          </span>
          <span className="text-[11px] font-extrabold text-cream">Add money</span>
        </button>
        <Link
          href="/pay?tab=send"
          aria-label="Send"
          className="group flex flex-col items-center gap-1.5 rounded-3xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/70"
        >
          <span className="flex h-[46px] w-full items-center justify-center rounded-full bg-white text-cream shadow-[0_10px_18px_-12px_rgba(70,45,10,0.45)] transition-transform group-active:scale-95">
            <Send className="h-[19px] w-[19px]" strokeWidth={2.4} />
          </span>
          <span className="text-[11px] font-extrabold text-cream-dim">Send</span>
        </Link>
        <Link
          href="/pay?tab=receive"
          aria-label="Receive"
          className="group flex flex-col items-center gap-1.5 rounded-3xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/70"
        >
          <span className="flex h-[46px] w-full items-center justify-center rounded-full bg-white text-cream shadow-[0_10px_18px_-12px_rgba(70,45,10,0.45)] transition-transform group-active:scale-95">
            <QrCode className="h-[19px] w-[19px]" strokeWidth={2.4} />
          </span>
          <span className="text-[11px] font-extrabold text-cream-dim">Receive</span>
        </Link>
        <button
          type="button"
          onClick={() => setCashOutOpen(true)}
          aria-label="Cash out"
          className="group flex flex-col items-center gap-1.5 rounded-3xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/70"
        >
          <span className="relative flex h-[46px] w-full items-center justify-center rounded-full bg-white text-cream shadow-[0_10px_18px_-12px_rgba(70,45,10,0.45)] transition-transform group-active:scale-95">
            <ArrowUpFromLine className="h-[19px] w-[19px]" strokeWidth={2.4} />
            <span className="absolute -top-1.5 right-0.5 rounded-full bg-warn px-1.5 py-[2px] text-[7.5px] font-extrabold uppercase leading-none tracking-[0.06em] text-white shadow-[0_4px_8px_-4px_rgba(180,83,9,0.6)]">
              Soon
            </span>
          </span>
          <span className="whitespace-nowrap text-[11px] font-extrabold text-cream-dim">
            Cash out
          </span>
        </button>
      </section>

      {/* Savings: orange card with slide-to-save */}
      <section aria-labelledby="savings-home-title" className="relative">
        <div
          aria-hidden="true"
          className="absolute inset-x-5 -top-1.5 h-6 rounded-t-[26px] bg-[#FFB692]"
        />
        <div
          className="relative overflow-hidden rounded-[30px] bg-[#FF6A1A] p-5 text-white shadow-[0_28px_50px_-26px_rgba(255,90,15,0.65)]"
          style={{
            backgroundImage: 'radial-gradient(rgba(255,255,255,0.2) 1.5px, transparent 1.6px)',
            backgroundSize: '11px 11px',
          }}
        >
          <Link
            href="/savings"
            className="block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10.5px] font-extrabold uppercase tracking-[0.16em] text-white/85">
                  Savings · test yield
                </p>
                <h2
                  id="savings-home-title"
                  className="mt-0.5 text-[22px] font-extrabold leading-tight tracking-[-0.02em] text-white"
                >
                  Saved for later
                </h2>
              </div>
              <span
                className="sticker-float flex h-[62px] w-[62px] shrink-0 items-center justify-center rounded-[22px] bg-white/25 text-[38px] leading-none"
                aria-hidden="true"
              >
                🐷
              </span>
            </div>
            <p className="mt-3 flex items-baseline gap-1.5">
              <span className="tabular text-[38px] font-extrabold leading-none tracking-[-0.045em] text-white">
                {formatUsd(totalSaved)}
              </span>
              <span className="text-[12px] font-bold text-white/85">saved in Test Dollars</span>
            </p>
            <p className="mt-1.5 text-[11.5px] font-bold text-white/90">
              Personal {formatUsd(savings.personal.balanceUsd)} · Family{' '}
              {formatUsd(savings.family.balanceUsd)}
              {plan ? ` · payout ${formatUsd(plan.amountUsd)} on the ${ordinal(plan.dayOfMonth)}` : ''}
            </p>
            {plan ? (
              <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-white/25">
                <div
                  className="h-full rounded-full bg-white transition-all duration-500"
                  style={{ width: `${planPct}%` }}
                />
              </div>
            ) : null}
          </Link>
          <div className="relative mt-3.5">
            <SlideToSave label="Slide to save $5" onComplete={handleQuickSave} />
          </div>
        </div>
      </section>

      {/* Active allowances: lime card + rules pill */}
      <section aria-labelledby="allowances-title" className="space-y-2.5">
        <Link
          href="/keys"
          className="flex items-center gap-3.5 rounded-[30px] bg-[#BFE84E] p-4 text-[#17320A] shadow-[0_22px_40px_-24px_rgba(120,160,30,0.65)] transition-transform active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/70"
        >
          <span
            className="flex h-[54px] w-[54px] shrink-0 items-center justify-center rounded-[20px] bg-white/70 text-[28px] leading-none"
            aria-hidden="true"
          >
            {featured ? '🔑' : '🎁'}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-[#17320A]/60">
              Active allowances
            </span>
            <h2
              id="allowances-title"
              className="mt-0.5 truncate text-[19px] font-extrabold leading-tight tracking-[-0.02em] text-[#17320A]"
            >
              {featured ? featured.label : 'Give an allowance'}
            </h2>
            <span className="mt-0.5 block truncate text-[12px] font-bold text-[#17320A]/75">
              {featured
                ? `${formatUsd(keyRemaining(featured))} left this ${featured.period} · ${formatUsd(featured.maxPerTapUsd)} max / tap${featured.frozen ? ' · Frozen' : ''}`
                : 'Tap to give your first key'}
            </span>
          </span>
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#17320A] text-white"
            aria-hidden="true"
          >
            <ArrowRight className="h-4 w-4" strokeWidth={2.6} />
          </span>
        </Link>

        <Link
          href="/me/rules"
          className="flex items-center justify-between gap-3 rounded-2xl border border-black/[0.06] bg-white/75 px-4 py-2.5 transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/70"
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <SlidersHorizontal className="h-4 w-4 shrink-0 text-butter-300" />
            <span className="min-w-0">
              <span className="block text-[12.5px] font-extrabold text-cream">Wallet Rules</span>
              <span className="block truncate text-[11px] font-semibold text-cream-mute">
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

      {/* Dollar Card + Shop: two playful tiles */}
      <section aria-label="More Kivo" className="grid grid-cols-2 gap-2.5">
        <Link
          href="/card"
          className="group relative overflow-hidden rounded-[28px] bg-[#FFD64F] p-4 text-[#241A04] shadow-[0_20px_36px_-24px_rgba(240,169,10,0.75)] transition-transform active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/70"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -right-7 -top-8 h-24 w-24 rounded-full bg-white/45 blur-xl"
          />
          <span className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-[#16130F] text-[#FFD64F]">
            <CreditCard className="h-5 w-5" />
          </span>
          <span className="relative mt-3 block text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#241A04]/60">
            Kivo Dollar Card
          </span>
          <h2
            id="dollar-card-title"
            className="relative mt-0.5 text-[15px] font-extrabold leading-tight tracking-[-0.01em] text-[#241A04]"
          >
            {card ? `Balance ${formatUsd(card.balanceUsd)}` : 'Pay bills & more'}
          </h2>
          <span className="relative mt-2.5 inline-flex items-center gap-1 rounded-full bg-[#16130F] px-3 py-1 text-[11px] font-extrabold text-white">
            {card ? 'Open' : 'Get card'} <ChevronRight className="h-3.5 w-3.5" />
          </span>
        </Link>

        <Link
          href="/shop"
          className="group relative overflow-hidden rounded-[28px] bg-[#CDEBFF] p-4 text-[#0C2A3E] shadow-[0_20px_36px_-24px_rgba(14,120,180,0.55)] transition-transform active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/70"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -right-7 -top-8 h-24 w-24 rounded-full bg-white/50 blur-xl"
          />
          <span className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-[#0C2A3E] text-[#CDEBFF]">
            <Store className="h-5 w-5" />
          </span>
          <span className="relative mt-3 block text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#0C2A3E]/60">
            Kivo Shop · Test shop
          </span>
          <h2
            id="shop-home-title"
            className="relative mt-0.5 text-[15px] font-extrabold leading-tight tracking-[-0.01em] text-[#0C2A3E]"
          >
            {shop
              ? `${shop.name} · ${formatUsd(shopSalesTodayUsd)} taken today`
              : 'Open a shop while family helps'}
          </h2>
          <span className="relative mt-2.5 inline-flex items-center gap-1 rounded-full bg-[#0C2A3E] px-3 py-1 text-[11px] font-extrabold text-white">
            {shop ? 'Open' : 'Set up'} <ChevronRight className="h-3.5 w-3.5" />
          </span>
        </Link>
      </section>

      {/* Send again */}
      <section aria-labelledby="send-again-title">
        <div className="mb-2.5 flex items-center justify-between">
          <h2 id="send-again-title" className="text-[19px] font-extrabold tracking-[-0.02em] text-cream">
            Send again
          </h2>
          <Link
            href="/pay"
            className="text-[12px] font-extrabold text-butter-300 transition-colors hover:text-cream"
          >
            Scan to pay
          </Link>
        </div>
        <SendAgainRow />
      </section>

      {/* This week */}
      <section aria-labelledby="recent-title">
        <div className="mb-2.5 flex items-center justify-between">
          <h2 id="recent-title" className="text-[19px] font-extrabold tracking-[-0.02em] text-cream">
            This week
          </h2>
          <Link
            href="/activity"
            className="text-[12px] font-extrabold text-butter-300 transition-colors hover:text-cream"
          >
            See all
          </Link>
        </div>

        {recent.length > 0 ? (
          <div className="card divide-y divide-black/[0.06] overflow-hidden py-1">
            {recent.map((tx) => (
              <TxRow key={tx.id} tx={tx} currency={currency} onOpen={openReceipt} />
            ))}
          </div>
        ) : (
          <div className="card px-4 py-6 text-center text-[12.5px] font-semibold text-cream-mute">
            Nothing here yet. Add Test Dollars and try your first key.
          </div>
        )}
      </section>

      <p className="px-6 pb-1 text-center text-[10.5px] font-semibold leading-relaxed text-cream-mute">
        Fiber channel capacity caps total locked exposure. Kivo checks your rules before every payment.
      </p>

      <AddMoneySheet open={addMoneyOpen} onClose={() => setAddMoneyOpen(false)} />
      <CashOutSheet open={cashOutOpen} onClose={() => setCashOutOpen(false)} />
      <StickerSheet open={stickerOpen} onClose={() => setStickerOpen(false)} />
    </div>
  );
}
