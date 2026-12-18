'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  Code2,
  Copy,
  Info,
  KeyRound,
  Pause,
  Play,
  Plus,
  QrCode,
  Share2,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Store,
  UserRound,
  Wallet,
  X,
} from 'lucide-react';
import ModeBadge from '@/components/ModeBadge';
import PageHeader from '@/components/PageHeader';
import { TEAL_CARD_CLASS, TEAL_DARK_BUTTON_CLASS, TealRings } from '@/components/TealCard';
import TxRow from '@/components/TxRow';
import { Sheet } from '@/components/ui';
import { useWallet } from '@/context/WalletContext';
import { shortAddress } from '@/lib/address';
import { formatUsd, round2 } from '@/lib/currency';
import { cn, shortName } from '@/lib/format';
import {
  buildStallLink,
  SHOP_DEFAULT_DAILY_USD,
  SHOP_DEFAULT_PER_SALE_USD,
  shopTerminalSalesToday,
} from '@/lib/shop';

type ShopTab = 'today' | 'sales' | 'charge' | 'stall' | 'more';
type PairStep = 'list' | 'form' | 'code';

const KEYPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'del'] as const;

function formatOpened(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
}

function ErrorAlert({ children }: { children: React.ReactNode }) {
  return (
    <div
      role="alert"
      className="mt-3 flex items-start gap-2 rounded-2xl border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-[12px] font-semibold leading-relaxed text-[#B91C1C]"
    >
      <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{children}</span>
    </div>
  );
}

function MenuRow({
  icon: Icon,
  title,
  subtitle,
  onClick,
  badge,
}: {
  icon: typeof ShoppingBag;
  title: string;
  subtitle: string;
  onClick: () => void;
  badge?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left transition-colors hover:bg-black/[0.045] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/60"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-black/[0.08] bg-black/[0.045] text-butter-300">
        <Icon className="h-[18px] w-[18px]" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[13.5px] font-bold text-cream">{title}</span>
        <span className="mt-0.5 block truncate text-[11px] text-cream-mute">{subtitle}</span>
      </span>
      {badge ? (
        <span className="chip shrink-0 border-butter/25 bg-butter/10 px-2 py-0.5 text-[10px] text-butter-300">
          {badge}
        </span>
      ) : null}
      <ChevronRight className="h-4 w-4 shrink-0 text-cream-mute" />
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Pairing code / guard for dependent profiles                         */
/* ------------------------------------------------------------------ */

function HelperGuard() {
  const { ownerName, isStandalone, shop, profile, redeemShopPairing } = useWallet();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);

  function handlePair(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const res = redeemShopPairing(code);
    if (!res.ok) setError(res.error ?? 'Could not pair this phone.');
  }

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Shop"
        subtitle="Family-run shop on Kivo."
        backHref="/"
        right={<ModeBadge />}
      />
      <section className="card p-5">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-butter/25 bg-butter/10 text-butter-300">
          <Store className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-[22px] font-bold leading-tight tracking-[-0.03em] text-cream">
          {!shop
            ? isStandalone
              ? 'Shops run in the owner wallet'
              : `${ownerName} hasn’t opened a shop yet`
            : isStandalone
              ? 'Phone pairing needs the owner’s browser'
              : `Shop is run by ${ownerName}`}
        </h2>
        <p className="mt-2 text-[12.5px] leading-relaxed text-cream-dim">
          {!shop
            ? 'When the owner opens a Kivo Shop and shares a phone pairing code, you can pair this profile as a shop terminal, with limits the owner sets.'
            : isStandalone
              ? 'This device is a scoped allowance wallet. Terminal pairing works on the owner’s browser ledger for now; cross-device phone pairing is coming soon.'
              : `Ask ${ownerName} for a phone pairing code from Shop → More → Terminals. A paired terminal can take payments and nothing else, it can’t change settings, pair phones or withdraw.`}
        </p>
      </section>

      {shop && profile.role === 'dependent' && !isStandalone ? (
        <form onSubmit={handlePair} className="card mt-4 p-4" aria-label="Pair this phone as a shop terminal">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-butter/25 bg-butter/10 text-butter-300">
              <KeyRound className="h-[18px] w-[18px]" />
            </span>
            <div className="min-w-0">
              <h2 className="text-[14px] font-bold text-cream">Pair this phone as a shop terminal</h2>
              <p className="mt-1 text-[11.5px] leading-relaxed text-cream-dim">
                Enter the 6-character code from {ownerName}’s Shop → More → Terminals. This profile
                becomes a till for {shop.name} with the limits the owner set, it can take
                payments and nothing else.
              </p>
            </div>
          </div>

          <label htmlFor="terminal-code" className="sr-only">
            6-character pairing code
          </label>
          <input
            id="terminal-code"
            value={code}
            onChange={(e) => {
              setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6));
              setError(null);
            }}
            placeholder="6-CHAR CODE"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={6}
            className="field mt-3 h-12 rounded-xl text-center font-mono text-[22px] font-bold uppercase tracking-[0.32em] placeholder:text-[13px] placeholder:tracking-[0.12em]"
          />
          {error ? <ErrorAlert>{error}</ErrorAlert> : null}
          <button
            type="submit"
            disabled={code.length !== 6}
            className="btn-primary mt-3 h-11 w-full text-[13px] disabled:opacity-50"
          >
            <KeyRound className="h-4 w-4" /> Pair this phone
          </button>
          <p className="mt-2 text-[10.5px] leading-relaxed text-cream-mute">
            Code works once and expires in 10 minutes. Test pairing works on this browser’s shared
            ledger; cross-device phone pairing is coming soon.
          </p>
        </form>
      ) : null}

      <Link href="/" className="btn-secondary mt-4 flex h-12 w-full items-center justify-center text-[13.5px]">
        <ArrowLeft className="h-4 w-4" /> Back to Home
      </Link>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Owner: no shop yet                                                  */
/* ------------------------------------------------------------------ */

function OwnerShopLanding() {
  const { openShop } = useWallet();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [name, setName] = useState('');
  const [tagline, setTagline] = useState('');
  const [perSale, setPerSale] = useState(String(SHOP_DEFAULT_PER_SALE_USD));
  const [daily, setDaily] = useState(String(SHOP_DEFAULT_DAILY_USD));
  const [error, setError] = useState<string | null>(null);

  function handleOpenSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const res = openShop({
      name,
      tagline,
      perSaleLimitUsd: Number(perSale),
      dailyLimitUsd: Number(daily),
    });
    if (!res.ok) {
      setError(res.error ?? 'Could not open your shop.');
      return;
    }
    setSheetOpen(false);
  }

  const features = [
    {
      icon: ShieldCheck,
      title: 'Limits on every sale',
      text: 'Per-sale and daily sales caps are checked before any sale is recorded.',
    },
    {
      icon: Smartphone,
      title: 'Pair a phone, its own key',
      text: 'Hand over the till with a one-time code + QR and tighter limits. Remove in one tap.',
    },
    {
      icon: Wallet,
      title: 'Money lands in your shop balance',
      text: 'Sales credit the shop balance, then you withdraw to your main Kivo balance anytime.',
    },
    {
      icon: QrCode,
      title: 'Stall link & QR menu',
      text: 'Share your menu so customers pick an item and pay from their own phones.',
    },
    {
      icon: Pause,
      title: 'Pause in one tap',
      text: 'Block every till sale instantly while you’re away or restocking.',
    },
  ];

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Shop"
        subtitle="Take payments into your shop balance while family helps, with limits you control."
        backHref="/"
        right={<ModeBadge />}
      />

      <section className="relative overflow-hidden rounded-[28px] border border-butter/25 bg-gradient-to-b from-butter/[0.13] via-butter/[0.04] to-transparent p-4">
        <p className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-butter-300">
          Run a shop?
        </p>
        <h2 className="mt-1 flex items-center gap-2.5 text-[30px] font-extrabold leading-[1.03] tracking-[-0.045em] text-cream">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-butter text-[#211905] shadow-glowButter">
            <Store className="h-5 w-5" />
          </span>
          Open a shop
        </h2>
        <p className="mt-2.5 text-[12.5px] leading-relaxed text-cream-dim">
          For families running a business for someone abroad or busy: hand over the till to a
          paired phone with its own limits, keep every sale visible, and withdraw shop takings to
          your main Kivo balance whenever you like.
        </p>

        <div className="mt-4 space-y-2">
          {features.map(({ icon: Icon, title, text }) => (
            <div
              key={title}
              className="flex items-start gap-3 rounded-2xl border border-black/[0.06] bg-black/[0.04] px-3.5 py-3"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-butter/25 bg-butter/10 text-butter-300">
                <Icon className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-[12.5px] font-bold text-cream">{title}</p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-cream-dim">{text}</p>
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            setError(null);
            setSheetOpen(true);
          }}
          className="btn-primary mt-4 h-[54px] w-full text-[15px]"
        >
          Open my shop <ArrowRight className="h-4 w-4" />
        </button>
        <p className="mt-3 px-1 text-center text-[10.5px] leading-relaxed text-cream-mute">
          Defaults: {formatUsd(SHOP_DEFAULT_PER_SALE_USD)} per sale ·{' '}
          {formatUsd(SHOP_DEFAULT_DAILY_USD)} per day. You can change limits anytime.
        </p>
      </section>

      <section className="card mt-4 p-4" aria-labelledby="shop-test-note-title">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-butter/25 bg-butter/10 text-butter-300">
            <Sparkles className="h-[18px] w-[18px]" />
          </span>
          <div className="min-w-0">
            <h2 id="shop-test-note-title" className="text-[13px] font-bold text-cream">
              Test shop in demo &amp; live, real acquiring coming soon
            </h2>
            <p className="mt-1 text-[11.5px] leading-relaxed text-cream-dim">
              Kivo doesn’t have a merchant acquiring partner yet, so till sales are simulated Test
              Dollar credits to your shop balance in both the demo wallet and the live app. They
              are not real customer payments and never Fiber payments. Real merchant acquiring,
              per-shop Fiber receiving and cross-device phone pairing are coming soon.
            </p>
          </div>
        </div>
      </section>

      <Sheet open={sheetOpen} onClose={() => setSheetOpen(false)} title="Open my shop">
        <form onSubmit={handleOpenSubmit} className="space-y-4 pb-1" noValidate>
          <div className="text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-butter/30 bg-butter/10 text-butter-300">
              <Store className="h-7 w-7" strokeWidth={1.9} />
            </span>
            <h2 className="mt-3 text-[21px] font-bold tracking-[-0.02em] text-cream">
              Set up your test shop
            </h2>
            <p className="mx-auto mt-1.5 max-w-[310px] text-[12px] leading-relaxed text-cream-dim">
              Take payments on this device while family helps, every sale is checked against your
              limits first, and credited to the shop balance.
            </p>
          </div>

          <div>
            <label htmlFor="shop-name" className="label">
              Shop name
            </label>
            <input
              id="shop-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Blos shop"
              maxLength={40}
              autoComplete="organization"
              className="field h-12 text-[14px]"
            />
          </div>

          <div>
            <label htmlFor="shop-tagline" className="label">
              A line about it{' '}
              <span className="font-medium normal-case tracking-normal text-cream-mute/80">
                (optional)
              </span>
            </label>
            <input
              id="shop-tagline"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              placeholder="Fresh every morning, round the corner"
              maxLength={80}
              autoComplete="off"
              className="field h-12 text-[13.5px]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="shop-per-sale" className="label">
                Per-sale limit
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[15px] font-semibold text-cream-mute">
                  $
                </span>
                <input
                  id="shop-per-sale"
                  value={perSale}
                  onChange={(e) => setPerSale(e.target.value.replace(/[^0-9.]/g, ''))}
                  inputMode="decimal"
                  className="field h-12 pl-8 text-[15px] font-bold"
                />
              </div>
            </div>
            <div>
              <label htmlFor="shop-daily" className="label">
                Daily sales limit
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[15px] font-semibold text-cream-mute">
                  $
                </span>
                <input
                  id="shop-daily"
                  value={daily}
                  onChange={(e) => setDaily(e.target.value.replace(/[^0-9.]/g, ''))}
                  inputMode="decimal"
                  className="field h-12 pl-8 text-[15px] font-bold"
                />
              </div>
            </div>
          </div>

          {error ? <ErrorAlert>{error}</ErrorAlert> : null}

          <button type="submit" className="btn-primary h-[52px] w-full text-[14px]">
            <Store className="h-[18px] w-[18px]" /> Open my shop
          </button>
          <button
            type="button"
            onClick={() => setSheetOpen(false)}
            className="btn-ghost h-11 w-full text-[13px]"
          >
            Not now
          </button>
        </form>
      </Sheet>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Owner / terminal workspace                                          */
/* ------------------------------------------------------------------ */

function ShopWorkspace({ role }: { role: 'owner' | 'helper' }) {
  const {
    shop,
    ownerName,
    keys,
    txs,
    currency,
    openReceipt,
    shopSalesTodayUsd,
    shopSalesTodayCount,
    shopSalesTodayAverageUsd,
    shopTerminal,
    updateShopSettings,
    setShopPaused,
    addShopProduct,
    removeShopProduct,
    openShopStall,
    createShopPairing,
    removeShopTerminal,
    recordShopSale,
    withdrawShopBalance,
    openDependent,
    balanceUsd,
  } = useWallet();
  const router = useRouter();

  const [tab, setTab] = useState<ShopTab>('today');

  /* Stall */
  const [origin, setOrigin] = useState('');
  const [copied, setCopied] = useState(false);
  const [addressCopied, setAddressCopied] = useState(false);
  const [shareNote, setShareNote] = useState<string | null>(null);
  const [productName, setProductName] = useState('');
  const [productPrice, setProductPrice] = useState('');
  const [productError, setProductError] = useState<string | null>(null);
  const [stallSheetOpen, setStallSheetOpen] = useState(false);
  const [stallName, setStallName] = useState('');
  const [stallTagline, setStallTagline] = useState('');
  const [stallSheetError, setStallSheetError] = useState<string | null>(null);

  /* Withdraw shop balance */
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawError, setWithdrawError] = useState<string | null>(null);

  /* Till */
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [chargeError, setChargeError] = useState<string | null>(null);

  /* Terminals / phone pairing */
  const [terminalsOpen, setTerminalsOpen] = useState(false);
  const [pairStep, setPairStep] = useState<PairStep>('list');
  const [pairName, setPairName] = useState('');
  const [pairKeyId, setPairKeyId] = useState('');
  const [pairPerSale, setPairPerSale] = useState('');
  const [pairDaily, setPairDaily] = useState('');
  const [pairError, setPairError] = useState<string | null>(null);
  const [pairTick, setPairTick] = useState(() => Date.now());

  /* Developers (coming soon) */
  const [developersOpen, setDevelopersOpen] = useState(false);

  /* More / settings */
  const [settingsName, setSettingsName] = useState(shop?.name ?? '');
  const [settingsTagline, setSettingsTagline] = useState(shop?.tagline ?? '');
  const [settingsError, setSettingsError] = useState<string | null>(null);
  const [limitsPerSale, setLimitsPerSale] = useState(String(shop?.perSaleLimitUsd ?? ''));
  const [limitsDaily, setLimitsDaily] = useState(String(shop?.dailyLimitUsd ?? ''));
  const [limitsError, setLimitsError] = useState<string | null>(null);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  useEffect(() => {
    if (!terminalsOpen || pairStep !== 'code') return;
    setPairTick(Date.now());
    const id = window.setInterval(() => setPairTick(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [terminalsOpen, pairStep]);

  const stallLink = useMemo(() => {
    if (!shop || !origin) return '';
    return buildStallLink(shop, origin);
  }, [shop, origin]);

  if (!shop) return null;

  const allowanceKeys = keys.filter((k) => k.kind === 'allowance');
  const availableKeys = allowanceKeys.filter(
    (k) => !shop.terminals.some((t) => t.keyId === k.id),
  );
  const terminal = role === 'helper' ? shopTerminal : null;
  const pending = shop.pendingPairing;
  const pendingMsLeft = pending ? new Date(pending.expiresAt).getTime() - pairTick : 0;
  const pendingSecondsLeft = Math.max(0, Math.floor(pendingMsLeft / 1000));
  const pendingCountdown = `${String(Math.floor(pendingSecondsLeft / 60)).padStart(2, '0')}:${String(
    pendingSecondsLeft % 60,
  ).padStart(2, '0')}`;
  const pendingKeyLabel = pending
    ? keys.find((k) => k.id === pending.keyId)?.label ?? shortName(pending.name)
    : '';

  const shopTxs = txs
    .filter((t) => t.type === 'shop_sale')
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  const hasFirstSale = txs.some((t) => t.type === 'shop_sale' && t.status === 'settled');
  const dailyRemaining = Math.max(0, round2(shop.dailyLimitUsd - shopSalesTodayUsd));

  const checklist = [
    { id: 'opened', label: 'Shop opened', done: true },
    { id: 'phone', label: 'Phone paired', done: shop.terminals.length > 0 },
    { id: 'stall', label: 'Stall open', done: shop.stallOpen },
    { id: 'sale', label: 'First payment', done: hasFirstSale },
  ];
  const doneCount = checklist.filter((c) => c.done).length;

  const tabs: Array<{ id: ShopTab; label: string }> =
    role === 'owner'
      ? [
          { id: 'today', label: 'Today' },
          { id: 'sales', label: 'Sales' },
          { id: 'charge', label: 'Charge' },
          { id: 'stall', label: 'Stall' },
          { id: 'more', label: 'More' },
        ]
      : [
          { id: 'today', label: 'Today' },
          { id: 'sales', label: 'Sales' },
          { id: 'charge', label: 'Charge' },
          { id: 'stall', label: 'Stall' },
        ];

  const amountNum = Number(amount);
  const chargeValid = Number.isFinite(amountNum) && amountNum > 0;
  const withdrawNum = Number(withdrawAmount);
  const withdrawValid = Number.isFinite(withdrawNum) && withdrawNum > 0;
  const terminalSpentToday = terminal ? shopTerminalSalesToday(txs, terminal.keyId) : 0;
  const terminalDailyLeft = terminal
    ? Math.max(0, round2(terminal.dailyLimitUsd - terminalSpentToday))
    : 0;

  function pressKey(key: string) {
    setChargeError(null);
    if (key === 'del') {
      setAmount((prev) => prev.slice(0, -1));
      return;
    }
    setAmount((prev) => {
      if (key === '.') {
        if (prev.includes('.')) return prev;
        return prev === '' ? '0.' : `${prev}.`;
      }
      if (prev === '0') return key;
      if (prev.replace('.', '').length >= 8) return prev;
      if (prev.includes('.') && prev.split('.')[1].length >= 2) return prev;
      return `${prev}${key}`;
    });
  }

  function handleCharge() {
    setChargeError(null);
    if (!chargeValid) {
      setChargeError('Enter an amount greater than $0.00.');
      return;
    }
    const res = recordShopSale({ amountUsd: amountNum, note });
    if (!res.ok) {
      setChargeError(res.reason ?? res.error ?? 'Could not record the sale.');
      return;
    }
    setAmount('');
    setNote('');
  }

  async function copyStall() {
    if (!stallLink) return;
    try {
      await navigator.clipboard.writeText(stallLink);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setShareNote('Could not copy automatically, select the stall link text and copy it manually.');
    }
  }

  async function shareStall() {
    if (!stallLink || !shop) return;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `${shop.name} stall`,
          text: `Order from ${shop.name} on Kivo: ${stallLink}`,
        });
      } catch {
        /* user dismissed share */
      }
    } else {
      setShareNote('Sharing is not available in this browser, copy the stall link instead.');
    }
  }

  async function copyAddress() {
    if (!shop) return;
    try {
      await navigator.clipboard.writeText(shop.address);
      setAddressCopied(true);
      window.setTimeout(() => setAddressCopied(false), 1600);
    } catch {
      /* clipboard unavailable */
    }
  }

  function openWithdraw() {
    setWithdrawAmount(String(round2(shop?.balanceUsd ?? 0)));
    setWithdrawError(null);
    setWithdrawOpen(true);
  }

  function handleWithdrawSubmit(event: FormEvent) {
    event.preventDefault();
    setWithdrawError(null);
    if (!withdrawValid) {
      setWithdrawError('Enter an amount greater than $0.00.');
      return;
    }
    const res = withdrawShopBalance(withdrawNum);
    if (!res.ok) {
      setWithdrawError(res.error ?? 'Could not withdraw the shop balance.');
      return;
    }
    setWithdrawOpen(false);
  }

  function handleAddProduct(event: FormEvent) {
    event.preventDefault();
    setProductError(null);
    const res = addShopProduct({ name: productName, priceUsd: Number(productPrice) });
    if (!res.ok) {
      setProductError(res.error ?? 'Could not add that item.');
      return;
    }
    setProductName('');
    setProductPrice('');
  }

  function openStallSheet() {
    if (!shop) return;
    setStallName(shop.name);
    setStallTagline(shop.tagline);
    setStallSheetError(null);
    setStallSheetOpen(true);
  }

  function handleOpenStallSubmit(event: FormEvent) {
    event.preventDefault();
    setStallSheetError(null);
    const res = openShopStall({ name: stallName, tagline: stallTagline });
    if (!res.ok) {
      setStallSheetError(res.error ?? 'Could not open the stall.');
      return;
    }
    setStallSheetOpen(false);
  }

  function openPairForm() {
    const first = availableKeys[0];
    setPairKeyId(first?.id ?? '');
    setPairName(first ? `${shortName(first.label)}’s phone` : '');
    setPairPerSale(String(shop?.perSaleLimitUsd ?? ''));
    setPairDaily(String(shop?.dailyLimitUsd ?? ''));
    setPairError(null);
    setPairStep('form');
  }

  function handlePairKeyChange(keyId: string) {
    setPairKeyId(keyId);
    setPairError(null);
    const key = keys.find((k) => k.id === keyId);
    if (key) setPairName(`${shortName(key.label)}’s phone`);
  }

  function handleCreatePairing(event: FormEvent) {
    event.preventDefault();
    setPairError(null);
    const res = createShopPairing({
      keyId: pairKeyId,
      name: pairName,
      perSaleLimitUsd: Number(pairPerSale),
      dailyLimitUsd: Number(pairDaily),
    });
    if (!res.ok) {
      setPairError(res.error ?? 'Could not create a pairing code.');
      return;
    }
    setPairTick(Date.now());
    setPairStep('code');
  }

  function handleNewCode() {
    setPairError(null);
    if (!pending) {
      openPairForm();
      return;
    }
    const res = createShopPairing({
      keyId: pending.keyId,
      name: pending.name,
      perSaleLimitUsd: pending.perSaleLimitUsd,
      dailyLimitUsd: pending.dailyLimitUsd,
    });
    if (!res.ok) {
      setPairError(res.error ?? 'Could not create a new code.');
      return;
    }
    setPairTick(Date.now());
  }

  function handleOpenHelperProfileToPair() {
    if (!pending) return;
    const ok = openDependent(pending.keyId);
    if (!ok) {
      setPairError('That family profile is no longer available.');
      return;
    }
    setTerminalsOpen(false);
    router.push('/shop');
  }

  function handleSaveSettings(event: FormEvent) {
    event.preventDefault();
    setSettingsError(null);
    const res = updateShopSettings({ name: settingsName, tagline: settingsTagline });
    if (!res.ok) setSettingsError(res.error ?? 'Could not save shop details.');
  }

  function handleSaveLimits(event: FormEvent) {
    event.preventDefault();
    setLimitsError(null);
    const res = updateShopSettings({
      perSaleLimitUsd: Number(limitsPerSale),
      dailyLimitUsd: Number(limitsDaily),
    });
    if (!res.ok) setLimitsError(res.error ?? 'Could not save limits.');
  }

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Shop"
        subtitle={
          role === 'helper'
            ? `Paired terminal${terminal ? ` · ${terminal.name}` : ''} for ${shop.name}.`
            : `${shop.name} · take payments with limits.`
        }
        backHref="/"
        right={<ModeBadge />}
      />

      {/* Shop identity */}
      <section className="card flex items-center justify-between gap-3 p-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-butter/25 bg-butter/10 text-butter-300">
            <Store className="h-6 w-6" />
          </span>
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-butter-300">
              {role === 'helper' ? 'Shop terminal · own key' : 'Kivo Shop · Test shop'}
            </p>
            <h2 className="mt-0.5 truncate text-[18px] font-extrabold leading-tight tracking-[-0.02em] text-cream">
              {shop.name}
            </h2>
            <p className="mt-0.5 truncate text-[11px] text-cream-mute">
              {shop.tagline || `Opened ${formatOpened(shop.openedAt)}`}
            </p>
          </div>
        </div>
        <span
          className={cn(
            'chip shrink-0',
            shop.paused
              ? 'border-warn/30 bg-warn/10 text-warn'
              : 'border-mint/25 bg-mint/10 text-mint',
          )}
        >
          <span
            className={cn('h-1.5 w-1.5 rounded-full', shop.paused ? 'bg-warn' : 'bg-mint')}
          />
          {shop.paused ? 'Paused' : 'Open'}
        </span>
      </section>

      {/* Section tabs */}
      <div
        role="tablist"
        aria-label="Shop sections"
        className={cn(
          'mt-4 grid gap-1 rounded-full border border-black/[0.08] bg-black/[0.045] p-1',
          role === 'owner' ? 'grid-cols-5' : 'grid-cols-4',
        )}
      >
        {tabs.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setTab(item.id);
                setChargeError(null);
              }}
              className={cn(
                'rounded-full px-1 py-2.5 text-[11.5px] font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/60',
                active
                  ? 'bg-butter text-[#211905] shadow-glowButter'
                  : 'text-cream-dim hover:text-cream',
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {shop.paused ? (
        <p className="mt-3 flex items-start gap-2 rounded-2xl border border-warn/30 bg-warn/10 px-3.5 py-2.5 text-[11.5px] font-semibold leading-relaxed text-warn">
          <Pause className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            {role === 'owner'
              ? 'Shop paused, charging is blocked. Reopen it in More.'
              : `Shop paused by ${ownerName}, charging is blocked until the owner reopens it.`}
          </span>
        </p>
      ) : null}

      {/* ------------------------------------------------------------ */}
      {/* TODAY                                                         */}
      {/* ------------------------------------------------------------ */}
      {tab === 'today' ? (
        <>
          <section className="card mt-4 p-4" aria-label="Shop takings today">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[12px] font-semibold text-cream-dim">Taken today</p>
                <p className="tabular mt-1 text-[40px] font-extrabold leading-none tracking-[-0.045em] text-cream">
                  {formatUsd(shopSalesTodayUsd)}
                </p>
              </div>
              <span className="chip shrink-0 border-black/[0.08] bg-black/[0.045] text-cream-dim">
                Test Dollars
              </span>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2">
              <div className="rounded-2xl border border-black/[0.06] bg-black/[0.035] px-3 py-2.5">
                <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-cream-mute">
                  Payments
                </p>
                <p className="tabular mt-1 text-[16px] font-bold text-cream">
                  {shopSalesTodayCount}
                </p>
              </div>
              <div className="rounded-2xl border border-black/[0.06] bg-black/[0.035] px-3 py-2.5">
                <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-cream-mute">
                  Average
                </p>
                <p className="tabular mt-1 text-[16px] font-bold text-cream">
                  {formatUsd(shopSalesTodayAverageUsd)}
                </p>
              </div>
              <div className="rounded-2xl border border-black/[0.06] bg-black/[0.035] px-3 py-2.5">
                <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-cream-mute">
                  Fees
                </p>
                <p className="tabular mt-1 text-[16px] font-bold text-mint">$0.00</p>
              </div>
            </div>
            <p className="mt-2 text-[10px] text-cream-mute">
              Fees $0.00 on the test shop, real acquiring is coming soon.
            </p>
          </section>

          {role === 'owner' ? (
            <section className={`${TEAL_CARD_CLASS} mt-3 p-4`} aria-label="Shop balance">
              <TealRings />
              <div className="relative flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#0A241F]/65">
                    Shop balance
                  </p>
                  <p className="tabular mt-1 text-[27px] font-extrabold leading-none tracking-[-0.04em] text-[#0A241F]">
                    {formatUsd(shop.balanceUsd)}
                  </p>
                  <p className="mt-1.5 text-[11px] leading-snug text-[#0A241F]/70">
                    Till sales land here first. Withdraw to your main Kivo balance anytime.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openWithdraw}
                  disabled={round2(shop.balanceUsd) <= 0}
                  className={cn(TEAL_DARK_BUTTON_CLASS, 'h-11 shrink-0 px-4 text-[12.5px]')}
                >
                  <ArrowRight className="h-4 w-4" /> Withdraw to Kivo
                </button>
              </div>
            </section>
          ) : null}

          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setTab('charge')}
              className="btn-primary h-11 px-2.5 text-[12.5px]"
            >
              <Plus className="h-4 w-4" /> Start a charge
            </button>
            <button
              type="button"
              onClick={() => setTab('stall')}
              className="btn-secondary h-11 px-2.5 text-[12.5px]"
            >
              <QrCode className="h-4 w-4" /> Stall &amp; QR
            </button>
          </div>

          {/* Setup checklist */}
          <section className="card mt-3 p-4" aria-labelledby="shop-setup-title">
            <div className="flex items-center justify-between gap-2">
              <h2 id="shop-setup-title" className="text-[13px] font-bold text-cream">
                {doneCount} of {checklist.length} set up
              </h2>
              <span className="text-[10.5px] font-semibold text-cream-mute">Shop checklist</span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {checklist.map((item) =>
                item.done ? (
                  <span
                    key={item.id}
                    className="inline-flex items-center gap-1.5 rounded-full border border-butter/35 bg-butter/10 px-3 py-1.5 text-[11.5px] font-bold text-butter-300"
                  >
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-butter text-[#211905]">
                      <Check className="h-3 w-3" strokeWidth={3} />
                    </span>
                    {item.label}
                  </span>
                ) : (
                  <span
                    key={item.id}
                    className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-black/[0.12] px-3 py-1.5 text-[11.5px] font-semibold text-cream-mute"
                  >
                    <span className="h-3.5 w-3.5 rounded-full border border-black/[0.14]" />
                    {item.label}
                  </span>
                ),
              )}
            </div>
          </section>

          {/* First sale prompt / recent sales */}
          {shopSalesTodayCount === 0 && !hasFirstSale ? (
            <section className="card mt-3 px-4 py-6 text-center">
              <p className="text-[15px] font-bold text-cream">Your first sale lands right here</p>
              <p className="mx-auto mt-1.5 max-w-[300px] text-[11.5px] leading-relaxed text-cream-dim">
                Charge a customer at the till and it appears here the second it’s recorded,
                credited straight to your shop balance.
              </p>
              <button
                type="button"
                onClick={() => setTab('charge')}
                className="btn-primary mt-4 h-11 px-5 text-[12.5px]"
              >
                <Plus className="h-4 w-4" /> Start a charge
              </button>
            </section>
          ) : shopTxs.length > 0 ? (
            <section className="mt-4" aria-labelledby="shop-recent-title">
              <div className="mb-2.5 flex items-center justify-between">
                <h2 id="shop-recent-title" className="section-title">
                  Recent sales
                </h2>
                <button
                  type="button"
                  onClick={() => setTab('sales')}
                  className="text-[12px] font-bold text-butter-300 transition-colors hover:text-butter-300"
                >
                  See all
                </button>
              </div>
              <div className="card divide-y divide-black/[0.07] overflow-hidden py-1">
                {shopTxs.slice(0, 3).map((tx) => (
                  <TxRow key={tx.id} tx={tx} currency={currency} onOpen={openReceipt} />
                ))}
              </div>
            </section>
          ) : null}

          {/* Limits summary */}
          <section className="card mt-3 p-4" aria-label="Shop limits">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-cream-mute">
                  Shop limits
                </p>
                <p className="mt-1 text-[12.5px] font-bold text-cream">
                  {formatUsd(shop.perSaleLimitUsd)} max per sale · {formatUsd(shop.dailyLimitUsd)}{' '}
                  max per day
                </p>
                <p className="mt-0.5 text-[11px] text-cream-mute">
                  {formatUsd(dailyRemaining)} left today · checked before every sale
                </p>
                {terminal ? (
                  <p className="mt-2 rounded-xl border border-butter/20 bg-butter/[0.06] px-3 py-2 text-[11px] font-semibold leading-relaxed text-butter-300">
                    Your terminal · {terminal.name}: ≤ {formatUsd(terminal.perSaleLimitUsd)} per sale · ≤{' '}
                    {formatUsd(terminal.dailyLimitUsd)} per day ({formatUsd(terminalDailyLeft)} left today)
                  </p>
                ) : null}
              </div>
              {role === 'owner' ? (
                <button
                  type="button"
                  onClick={() => setTab('more')}
                  className="shrink-0 rounded-full border border-black/[0.08] bg-black/[0.045] px-3 py-1.5 text-[11px] font-bold text-cream-dim transition-colors hover:bg-black/[0.07] hover:text-cream"
                >
                  Edit
                </button>
              ) : null}
            </div>
          </section>

          {/* Shop fiber address */}
          <section className={`${TEAL_CARD_CLASS} mt-3 p-4`} aria-label="Shop address">
            <TealRings />
            <div className="relative flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#0A241F]/65">
                  Shop address on Fiber
                </p>
                <span className="chip mt-1.5 border-[#0A241F]/25 bg-[#0A241F]/[0.07] text-[#0A241F]">
                  Fiber Testnet
                </span>
                <p
                  className="mt-1.5 break-all font-mono text-[16px] font-extrabold tracking-[-0.01em] text-[#0A241F]"
                  title={shop.address}
                >
                  {shortAddress(shop.address)}
                </p>
                <button
                  type="button"
                  onClick={() => void copyAddress()}
                  aria-label="Copy shop address"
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
              <div
                className="shrink-0 rounded-2xl bg-white p-2 shadow-[0_12px_28px_-16px_rgba(0,0,0,0.5)]"
                aria-label={`QR code for shop address ${shortAddress(shop.address)}`}
              >
                <QRCodeSVG
                  value={shop.address}
                  size={88}
                  level="M"
                  bgColor="#FFFFFF"
                  fgColor="#0B100E"
                />
              </div>
            </div>
            <p className="relative mt-3 text-[10.5px] leading-relaxed text-[#0A241F]/65">
              Where customers pay into on Fiber · test address for this shop. Till and stall
              payments on this device credit your shop balance, real per-shop Fiber receiving is
              coming soon.
            </p>
          </section>

          {role === 'helper' ? (
            <p className="mt-4 flex items-start gap-2 rounded-2xl border border-black/[0.06] bg-black/[0.025] px-3.5 py-3 text-[10.5px] leading-relaxed text-cream-mute">
              <KeyRound className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                You’re using a paired terminal{terminal ? ` (${terminal.name})` : ''} for {shop.name}. You can
                take payments and see sales, only {ownerName} can change limits, products or
                terminals, pause the shop or withdraw. Money lands in the owner’s shop balance,
                never on this profile.
              </span>
            </p>
          ) : null}
        </>
      ) : null}

      {/* ------------------------------------------------------------ */}
      {/* SALES                                                         */}
      {/* ------------------------------------------------------------ */}
      {tab === 'sales' ? (
        <section className="mt-4" aria-label="Shop sales">
          <div className="card flex items-center justify-between gap-3 p-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-cream-mute">
                Shop sales · today
              </p>
              <p className="tabular mt-1 text-[20px] font-extrabold text-cream">
                {formatUsd(shopSalesTodayUsd)}
              </p>
            </div>
            <span className="text-right text-[11px] font-semibold leading-relaxed text-cream-mute">
              {shopSalesTodayCount} settled · {formatUsd(shopSalesTodayAverageUsd)} avg
              <br />
              refused attempts show too
            </span>
          </div>

          {shopTxs.length > 0 ? (
            <div className="card mt-3 divide-y divide-black/[0.07] overflow-hidden py-1">
              {shopTxs.map((tx) => (
                <TxRow key={tx.id} tx={tx} currency={currency} onOpen={openReceipt} />
              ))}
            </div>
          ) : (
            <div className="card mt-3 px-4 py-8 text-center">
              <p className="text-[13.5px] font-bold text-cream">No sales yet</p>
              <p className="mx-auto mt-1 max-w-[260px] text-[11.5px] leading-relaxed text-cream-dim">
                Every settled sale and refused attempt at the till will appear here.
              </p>
              <button
                type="button"
                onClick={() => setTab('charge')}
                className="btn-primary mt-3 h-10 px-4 text-[12px]"
              >
                <Plus className="h-4 w-4" /> Start a charge
              </button>
            </div>
          )}
        </section>
      ) : null}

      {/* ------------------------------------------------------------ */}
      {/* CHARGE (TILL)                                                 */}
      {/* ------------------------------------------------------------ */}
      {tab === 'charge' ? (
        <section className="mt-4" aria-label="Shop till">
          <div className="rounded-[26px] border border-black/[0.07] bg-surface p-4 shadow-card">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-butter-300">
                Till · test sale
              </p>
              <span className="text-[10.5px] font-semibold text-cream-mute">
                {role === 'helper' ? terminal?.name ?? 'Terminal' : 'Owner till'}
              </span>
            </div>

            <div className="mt-3 text-center">
              <p className="tabular text-[48px] font-extrabold leading-none tracking-[-0.05em] text-cream">
                ${amount || '0.00'}
              </p>
              <p className="mt-2 text-[11.5px] font-medium text-cream-mute">
                Customer pays {formatUsd(chargeValid ? amountNum : 0)} in Test Dollars · simulated
              </p>
            </div>

            {shop.products.length > 0 && shop.stallOpen ? (
              <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                {shop.products.slice(0, 6).map((product) => (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => {
                      setAmount(String(product.priceUsd));
                      setNote(product.name);
                      setChargeError(null);
                    }}
                    className="rounded-full border border-black/[0.08] bg-black/[0.035] px-3 py-1.5 text-[11px] font-semibold text-cream-dim transition-colors hover:bg-black/[0.065] hover:text-cream"
                  >
                    {product.name} · {formatUsd(product.priceUsd)}
                  </button>
                ))}
              </div>
            ) : null}

            <div className="mt-3">
              <label htmlFor="shop-note" className="sr-only">
                What’s it for? (optional)
              </label>
              <input
                id="shop-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="What’s it for? (optional)"
                maxLength={80}
                autoComplete="off"
                className="field h-11 rounded-full bg-black/[0.045] text-center text-[12.5px]"
              />
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2.5" role="group" aria-label="Amount keypad">
              {KEYPAD_KEYS.map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => pressKey(key)}
                  aria-label={key === 'del' ? 'Backspace' : key}
                  className="flex h-[52px] items-center justify-center rounded-full border border-black/[0.08] bg-black/[0.045] text-[20px] font-bold text-cream transition-all hover:bg-black/[0.07] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/60"
                >
                  {key === 'del' ? '⌫' : key}
                </button>
              ))}
            </div>

            {chargeError ? <ErrorAlert>{chargeError}</ErrorAlert> : null}

            <button
              type="button"
              onClick={handleCharge}
              disabled={!chargeValid}
              className="btn-primary mt-4 h-[54px] w-full text-[15px]"
            >
              {chargeValid ? `Charge ${formatUsd(amountNum)}` : 'Enter a price'}
            </button>
            <p className="mt-2.5 text-center text-[10.5px] leading-relaxed text-cream-mute">
              Test till, records a simulated Test Dollar sale into {shop.name}’s shop balance
              (withdraw it to your main Kivo balance in Today). Checks: shop open, ≤{' '}
              {formatUsd(shop.perSaleLimitUsd)} per sale, ≤ {formatUsd(dailyRemaining)} left today
              {terminal
                ? `; your terminal ≤ ${formatUsd(terminal.perSaleLimitUsd)} per sale, ≤ ${formatUsd(
                    terminalDailyLeft,
                  )} left today`
                : ''}
              . No real customer payment or Fiber dispatch.
            </p>
          </div>
        </section>
      ) : null}

      {/* ------------------------------------------------------------ */}
      {/* STALL                                                         */}
      {/* ------------------------------------------------------------ */}
      {tab === 'stall' ? (
        shop.stallOpen ? (
          <section className="mt-4 space-y-4" aria-label="Shop stall">
            <div className="card p-4">
              <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-butter-300">
                Your stall
              </p>
              <h3 className="mt-1 text-[19px] font-extrabold leading-tight tracking-[-0.02em] text-cream">
                {shop.name}
              </h3>
              <p className="mt-1 text-[12px] leading-relaxed text-cream-dim">
                A stall is your shop menu on a link. Share it on WhatsApp or print its QR for the
                table, customers pick an item and pay from their own phones with Kivo.
              </p>

              <div className="mt-3 flex justify-center">
                <div className="rounded-[20px] bg-white p-2.5 shadow-[0_16px_40px_-20px_rgba(0,0,0,0.8)]">
                  {stallLink ? (
                    <QRCodeSVG value={stallLink} size={148} level="M" bgColor="#FFFFFF" fgColor="#0B100E" />
                  ) : (
                    <div className="h-[148px] w-[148px] animate-soft-pulse rounded-xl bg-gray-200" />
                  )}
                </div>
              </div>

              <p className="mt-3 max-h-[70px] overflow-y-auto overscroll-contain break-all rounded-xl border border-black/[0.06] bg-black/[0.035] px-3 py-2 font-mono text-[10px] leading-relaxed text-cream-dim">
                {stallLink || 'Building stall link…'}
              </p>

              <div className="mt-2.5 flex gap-2">
                <button
                  type="button"
                  onClick={() => void shareStall()}
                  disabled={!stallLink}
                  className="btn-secondary h-10 flex-1 text-[12.5px]"
                >
                  <Share2 className="h-3.5 w-3.5" /> Share
                </button>
                <button
                  type="button"
                  onClick={() => void copyStall()}
                  disabled={!stallLink}
                  className="btn-primary h-10 flex-1 text-[12.5px]"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied' : 'Copy link'}
                </button>
              </div>
              {shareNote ? (
                <p className="mt-2 text-[11px] leading-relaxed text-cream-mute">{shareNote}</p>
              ) : null}
            </div>

            <div className="card p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[13px] font-bold text-cream">
                  Menu · {shop.products.length} item{shop.products.length === 1 ? '' : 's'}
                </h3>
                <span className="text-[10.5px] text-cream-mute">
                  {role === 'helper' ? 'Read-only for terminals' : 'Shown on the stall link'}
                </span>
              </div>

              {shop.products.length > 0 ? (
                <div className="mt-3 space-y-2">
                  {shop.products.map((product) => (
                    <div
                      key={product.id}
                      className="flex items-center gap-3 rounded-2xl border border-black/[0.07] bg-black/[0.035] px-3.5 py-2.5"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-butter/20 bg-butter/10 text-butter-300">
                        <ShoppingBag className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-bold text-cream">
                          {product.name}
                        </span>
                        <span className="block text-[10.5px] text-cream-mute">
                          Menu item · Test Dollars
                        </span>
                      </span>
                      <span className="tabular shrink-0 text-[13px] font-bold text-cream">
                        {formatUsd(product.priceUsd)}
                      </span>
                      {role === 'owner' ? (
                        <button
                          type="button"
                          onClick={() => removeShopProduct(product.id)}
                          aria-label={`Remove ${product.name}`}
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-black/[0.08] bg-black/[0.035] text-cream-mute transition-colors hover:border-danger/30 hover:bg-danger/10 hover:text-danger"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      ) : null}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-[11.5px] leading-relaxed text-cream-dim">
                  Nothing for sale yet.{' '}
                  {role === 'owner'
                    ? 'Add what you sell below, customers will see it on the stall link.'
                    : 'Ask the owner to add items to the menu.'}
                </p>
              )}

              {role === 'owner' ? (
                <form onSubmit={handleAddProduct} className="mt-3 space-y-2.5" noValidate>
                  <div className="grid grid-cols-[1fr_112px] gap-2">
                    <div>
                      <label htmlFor="product-name" className="sr-only">
                        Item name
                      </label>
                      <input
                        id="product-name"
                        value={productName}
                        onChange={(e) => {
                          setProductName(e.target.value);
                          setProductError(null);
                        }}
                        placeholder="Item e.g. Jollof rice"
                        maxLength={40}
                        autoComplete="off"
                        className="field h-11 rounded-xl text-[13px]"
                      />
                    </div>
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[13px] text-cream-mute">
                        $
                      </span>
                      <label htmlFor="product-price" className="sr-only">
                        Item price in Test Dollars
                      </label>
                      <input
                        id="product-price"
                        value={productPrice}
                        onChange={(e) => {
                          setProductPrice(e.target.value.replace(/[^0-9.]/g, ''));
                          setProductError(null);
                        }}
                        inputMode="decimal"
                        placeholder="8.50"
                        className="field h-11 rounded-xl pl-7 text-[13px]"
                      />
                    </div>
                  </div>
                  {productError ? <ErrorAlert>{productError}</ErrorAlert> : null}
                  <button type="submit" className="btn-secondary h-10 w-full text-[12.5px]">
                    <Plus className="h-4 w-4" /> Add to menu
                  </button>
                </form>
              ) : null}
            </div>

            <p className="flex items-start gap-2 rounded-2xl border border-black/[0.06] bg-black/[0.025] px-3.5 py-3 text-[10.5px] leading-relaxed text-cream-mute">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                Stall links open Kivo Pay on the customer’s phone (Interactive Sandbox, or Live
                Fiber Testnet when local nodes are reachable). External stall orders don’t sync
                back into this test shop ledger yet, coming with a backend; till sales on this
                device are recorded instantly.
              </span>
            </p>
          </section>
        ) : role === 'owner' ? (
          <section className="relative mt-4 overflow-hidden rounded-[28px] border border-butter/25 bg-gradient-to-b from-butter/[0.13] via-butter/[0.04] to-transparent p-4">
            <p className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-butter-300">
              Your stall
            </p>
            <h3 className="mt-1 flex items-center gap-2.5 text-[26px] font-extrabold leading-[1.05] tracking-[-0.04em] text-cream">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-butter text-[#211905] shadow-glowButter">
                <Store className="h-5 w-5" />
              </span>
              Open your first stall
            </h3>
            <p className="mt-2.5 text-[12.5px] leading-relaxed text-cream-dim">
              A stall is your shop menu on a link. Share it on WhatsApp, tape its QR to your table,
              and people pay from their own phones with Kivo.
            </p>
            <ol className="mt-4 space-y-3">
              {[
                'Add what you sell, names and Test Dollar prices.',
                'Share the stall link, or print its QR for the table.',
                'Customers pick an item and pay from their phones with Kivo. Till sales land here instantly; external stall order sync is coming soon.',
              ].map((step, index) => (
                <li key={step} className="flex items-start gap-3 text-[12.5px] leading-snug text-cream">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-butter text-[11px] font-extrabold text-[#211905]">
                    {index + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
            <button
              type="button"
              onClick={openStallSheet}
              className="btn-primary mt-5 h-[54px] w-full text-[15px]"
            >
              Open a stall <ArrowRight className="h-4 w-4" />
            </button>
            <p className="mt-3 px-1 text-center text-[10.5px] leading-relaxed text-cream-mute">
              The stall menu is a link + QR carrying your shop name, tagline and products. You can
              change all of this later.
            </p>
          </section>
        ) : (
          <div className="card mt-4 px-4 py-6 text-center">
            <p className="text-[13.5px] font-bold text-cream">Stall isn’t open yet</p>
            <p className="mx-auto mt-1 max-w-[280px] text-[11.5px] leading-relaxed text-cream-dim">
              Ask {ownerName} to open the stall from the owner wallet. Once it’s open, the menu and
              QR appear here read-only.
            </p>
          </div>
        )
      ) : null}

      {/* ------------------------------------------------------------ */}
      {/* MORE (owner only)                                             */}
      {/* ------------------------------------------------------------ */}
      {tab === 'more' && role === 'owner' ? (
        <div className="mt-4 space-y-4" aria-label="Shop settings">
          {/* Menu list like the reference More screen */}
          <section className="card overflow-hidden p-1.5" aria-label="Shop menu">
            <MenuRow
              icon={ShoppingBag}
              title="Products"
              subtitle={
                shop.products.length > 0
                  ? `${shop.products.length} item${shop.products.length === 1 ? '' : 's'} · names and Test Dollar prices`
                  : 'What you sell: names and prices'
              }
              onClick={() => setTab('stall')}
            />
            <MenuRow
              icon={Smartphone}
              title="Terminals"
              subtitle={
                shop.terminals.length > 0
                  ? `${shop.terminals.length} phone${shop.terminals.length === 1 ? '' : 's'} paired · take payments with limits`
                  : 'Pair a phone to hand over the till'
              }
              badge={shop.terminals.length > 0 ? String(shop.terminals.length) : undefined}
              onClick={() => {
                setPairStep('list');
                setPairError(null);
                setTerminalsOpen(true);
              }}
            />
            <MenuRow
              icon={Code2}
              title="Developers"
              subtitle="Secret keys and webhooks for your own systems"
              onClick={() => setDevelopersOpen(true)}
            />
            <MenuRow
              icon={Wallet}
              title="Back to my wallet"
              subtitle="Your money, and everyone you pay"
              onClick={() => router.push('/')}
            />
          </section>

          <h2 className="section-title px-1">Settings</h2>

          {/* Details */}
          <form onSubmit={handleSaveSettings} className="card p-4" noValidate>
            <h3 className="text-[13px] font-bold text-cream">Shop details</h3>
            <div className="mt-3">
              <label htmlFor="shop-settings-name" className="label">
                Shop name
              </label>
              <input
                id="shop-settings-name"
                value={settingsName}
                onChange={(e) => {
                  setSettingsName(e.target.value);
                  setSettingsError(null);
                }}
                maxLength={40}
                className="field h-11 text-[13px]"
              />
            </div>
            <div className="mt-3">
              <label htmlFor="shop-settings-tagline" className="label">
                A line about it
              </label>
              <input
                id="shop-settings-tagline"
                value={settingsTagline}
                onChange={(e) => {
                  setSettingsTagline(e.target.value);
                  setSettingsError(null);
                }}
                maxLength={80}
                placeholder="Optional"
                className="field h-11 text-[13px]"
              />
            </div>
            {settingsError ? <ErrorAlert>{settingsError}</ErrorAlert> : null}
            <button type="submit" className="btn-secondary mt-3 h-10 w-full text-[12.5px]">
              Save shop details
            </button>
          </form>

          {/* Limits */}
          <form onSubmit={handleSaveLimits} className="card p-4" noValidate>
            <h3 className="text-[13px] font-bold text-cream">Limits</h3>
            <p className="mt-1 text-[11px] leading-relaxed text-cream-mute">
              Checked before every till sale. Refused attempts move $0.00 and are logged in
              Activity. A paired phone can be given tighter limits than these.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="shop-per-sale" className="label">
                  Per-sale limit
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[14px] text-cream-mute">
                    $
                  </span>
                  <input
                    id="shop-per-sale"
                    value={limitsPerSale}
                    onChange={(e) => {
                      setLimitsPerSale(e.target.value.replace(/[^0-9.]/g, ''));
                      setLimitsError(null);
                    }}
                    inputMode="decimal"
                    className="field h-11 rounded-xl pl-7 text-[13px]"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="shop-daily" className="label">
                  Daily sales limit
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[14px] text-cream-mute">
                    $
                  </span>
                  <input
                    id="shop-daily"
                    value={limitsDaily}
                    onChange={(e) => {
                      setLimitsDaily(e.target.value.replace(/[^0-9.]/g, ''));
                      setLimitsError(null);
                    }}
                    inputMode="decimal"
                    className="field h-11 rounded-xl pl-7 text-[13px]"
                  />
                </div>
              </div>
            </div>
            {limitsError ? <ErrorAlert>{limitsError}</ErrorAlert> : null}
            <button type="submit" className="btn-secondary mt-3 h-10 w-full text-[12.5px]">
              Save limits
            </button>
          </form>

          {/* Status & pause */}
          <section className="card p-4">
            <h3 className="text-[13px] font-bold text-cream">Shop status &amp; payouts</h3>
            <dl className="mt-3 space-y-2 text-[12px]">
              <div className="flex justify-between gap-3">
                <dt className="text-cream-mute">Shop balance</dt>
                <dd className="tabular font-semibold text-cream">{formatUsd(shop.balanceUsd)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-cream-mute">Withdrawals</dt>
                <dd className="text-right font-semibold text-cream">
                  To your main Kivo balance · Test Dollars
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-cream-mute">Mode</dt>
                <dd className="text-right font-semibold text-cream">Test shop · simulated</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-cream-mute">Fees</dt>
                <dd className="font-semibold text-cream">$0.00 (test shop)</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-cream-mute">Shop address</dt>
                <dd className="font-mono text-[11px] text-cream-dim">{shortAddress(shop.address)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-cream-mute">Shop ID</dt>
                <dd className="truncate font-mono text-[11px] text-cream-dim">{shop.id}</dd>
              </div>
            </dl>
            <button
              type="button"
              onClick={() => setShopPaused(!shop.paused)}
              className="btn-secondary mt-3 h-11 w-full text-[12.5px]"
            >
              {shop.paused ? (
                <>
                  <Play className="h-4 w-4" /> Reopen shop
                </>
              ) : (
                <>
                  <Pause className="h-4 w-4" /> Pause shop (block charging)
                </>
              )}
            </button>
            <p className="mt-2 text-[10.5px] leading-relaxed text-cream-mute">
              One tap blocks every till sale until you reopen, every refused attempt is logged
              and moves $0.00.
            </p>
          </section>

          {/* This browser */}
          <section className="card p-4">
            <h3 className="text-[13px] font-bold text-cream">This browser</h3>
            <p className="mt-1.5 text-[11px] leading-relaxed text-cream-dim">
              You’re signed in to {shop.name} on this browser’s shared ledger. Lock Kivo in Me to
              lock the wallet; removing a terminal revokes its till instantly.
            </p>
          </section>

          <p className="flex items-start gap-2 rounded-2xl border border-black/[0.06] bg-black/[0.025] px-3.5 py-3 text-[10.5px] leading-relaxed text-cream-mute">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-mint" />
            <span>
              Test shop, demo &amp; live: till sales are simulated Test Dollar ledger credits to
              your shop balance (withdrawn to your main Kivo balance as a test move), not real
              customer payments and never Fiber payments. Real merchant acquiring, per-shop Fiber
              receiving and cross-device phone pairing are coming soon.
            </span>
          </p>
        </div>
      ) : null}

      {/* ------------------------------------------------------------ */}
      {/* Sheet: withdraw shop balance                                  */}
      {/* ------------------------------------------------------------ */}
      {role === 'owner' ? (
        <Sheet
          open={withdrawOpen}
          onClose={() => setWithdrawOpen(false)}
          title="Withdraw to Kivo balance"
        >
          <form onSubmit={handleWithdrawSubmit} className="space-y-4 pb-1" noValidate>
            <div className="grid grid-cols-2 gap-2 text-center">
              <div className="rounded-2xl border border-black/[0.06] bg-black/[0.035] px-3 py-2.5">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-cream-mute">
                  Shop balance
                </p>
                <p className="tabular mt-1 text-[16px] font-bold text-cream">
                  {formatUsd(shop.balanceUsd)}
                </p>
              </div>
              <div className="rounded-2xl border border-butter/20 bg-butter/[0.07] px-3 py-2.5">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-butter-300">
                  Main Kivo balance
                </p>
                <p className="tabular mt-1 text-[16px] font-bold text-cream">
                  {formatUsd(balanceUsd)}
                </p>
              </div>
            </div>

            <div>
              <label htmlFor="shop-withdraw-amount" className="label">
                Amount to withdraw (Test Dollars)
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[22px] font-semibold text-cream-mute">
                  $
                </span>
                <input
                  id="shop-withdraw-amount"
                  value={withdrawAmount}
                  onChange={(e) => {
                    setWithdrawAmount(e.target.value.replace(/[^0-9.]/g, ''));
                    setWithdrawError(null);
                  }}
                  inputMode="decimal"
                  placeholder="0.00"
                  className="field h-14 pl-9 pr-4 text-[24px] font-bold tracking-[-0.02em]"
                />
              </div>
              <div className="mt-2 flex items-center justify-between gap-2">
                <p className="text-[11px] text-cream-mute">
                  Main Kivo balance after:{' '}
                  <span className="font-bold text-cream">
                    {formatUsd(round2(balanceUsd + (withdrawValid ? withdrawNum : 0)))}
                  </span>
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setWithdrawAmount(String(round2(shop.balanceUsd)));
                    setWithdrawError(null);
                  }}
                  className="shrink-0 text-[10.5px] font-bold text-butter-300 underline decoration-dotted underline-offset-2"
                >
                  Use full balance
                </button>
              </div>
            </div>

            <p className="flex items-start gap-2 rounded-2xl border border-black/[0.07] bg-black/[0.035] px-3.5 py-2.5 text-[11px] leading-relaxed text-cream-dim">
              <Wallet className="mt-0.5 h-3.5 w-3.5 shrink-0 text-butter-300" />
              <span>
                Moves Test Dollars from {shop.name}’s shop balance to your main Kivo balance to
                spend, save or send. Test shop move only, not a bank payout or Fiber payment.
              </span>
            </p>

            {withdrawError ? <ErrorAlert>{withdrawError}</ErrorAlert> : null}

            <button
              type="submit"
              disabled={!withdrawValid}
              className="btn-primary h-[52px] w-full text-[14px]"
            >
              <ArrowRight className="h-4 w-4" />
              {withdrawValid
                ? `Withdraw ${formatUsd(round2(withdrawNum))} to Kivo balance`
                : 'Withdraw to Kivo balance'}
            </button>
          </form>
        </Sheet>
      ) : null}

      {/* ------------------------------------------------------------ */}
      {/* Sheet: open a stall                                           */}
      {/* ------------------------------------------------------------ */}
      {role === 'owner' ? (
        <Sheet open={stallSheetOpen} onClose={() => setStallSheetOpen(false)} title="Open a stall">
          <form onSubmit={handleOpenStallSubmit} className="space-y-4 pb-1" noValidate>
            <div className="text-center">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-butter/30 bg-butter/10 text-butter-300">
                <Store className="h-7 w-7" strokeWidth={1.9} />
              </span>
              <h2 className="mt-3 text-[21px] font-bold tracking-[-0.02em] text-cream">
                Open a stall
              </h2>
              <p className="mx-auto mt-1.5 max-w-[310px] text-[12px] leading-relaxed text-cream-dim">
                You can change all of this later. Next you’ll add what it sells.
              </p>
            </div>

            <div>
              <label htmlFor="stall-name" className="label">
                Stall name
              </label>
              <input
                id="stall-name"
                value={stallName}
                onChange={(e) => {
                  setStallName(e.target.value);
                  setStallSheetError(null);
                }}
                placeholder="e.g. Ada’s Bakery"
                maxLength={40}
                autoComplete="off"
                className="field h-12 text-[14px]"
              />
            </div>
            <div>
              <label htmlFor="stall-tagline" className="label">
                A line about it optional
              </label>
              <input
                id="stall-tagline"
                value={stallTagline}
                onChange={(e) => setStallTagline(e.target.value)}
                placeholder="Fresh every morning, round the corner"
                maxLength={80}
                autoComplete="off"
                className="field h-12 text-[13.5px]"
              />
            </div>

            {stallSheetError ? <ErrorAlert>{stallSheetError}</ErrorAlert> : null}

            <button type="submit" className="btn-primary h-[52px] w-full text-[14px]">
              Open my stall <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setStallSheetOpen(false)}
              className="btn-ghost h-11 w-full text-[13px]"
            >
              Not now
            </button>
          </form>
        </Sheet>
      ) : null}

      {/* ------------------------------------------------------------ */}
      {/* Sheet: Terminals + phone pairing (code + QR)                  */}
      {/* ------------------------------------------------------------ */}
      {role === 'owner' ? (
        <Sheet
          open={terminalsOpen}
          onClose={() => {
            setTerminalsOpen(false);
            setPairStep('list');
            setPairError(null);
          }}
          title="Terminals"
        >
          {pairStep === 'list' ? (
            <div className="space-y-4 pb-1">
              <div className="flex items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-butter/25 bg-butter/10 text-butter-300">
                  <Smartphone className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <h2 className="text-[19px] font-bold leading-tight tracking-[-0.02em] text-cream">
                    Hand over the till, with limits
                  </h2>
                  <p className="mt-1 text-[12px] leading-relaxed text-cream-dim">
                    Pair a phone with a one-time code + QR. A terminal can take payments up to the
                    limits you set and nothing else: it can’t pair phones, change settings, edit
                    products or withdraw. Money lands in your shop balance. Remove it any time,
                    access stops instantly.
                  </p>
                </div>
              </div>

              {pending ? (
                <div className="rounded-2xl border border-butter/25 bg-butter/[0.06] px-3.5 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-butter-300">
                        Pairing code pending
                      </p>
                      <p className="mt-0.5 truncate text-[13px] font-bold text-cream">
                        {pending.name} · {pendingKeyLabel}
                      </p>
                      <p className="mt-0.5 text-[11px] text-cream-mute">
                        ≤ {formatUsd(pending.perSaleLimitUsd)} / sale · ≤{' '}
                        {formatUsd(pending.dailyLimitUsd)} / day
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setPairTick(Date.now());
                        setPairStep('code');
                      }}
                      className="btn-secondary h-9 shrink-0 px-3.5 text-[11.5px]"
                    >
                      View code
                    </button>
                  </div>
                </div>
              ) : null}

              {shop.terminals.length > 0 ? (
                <div className="space-y-2">
                  {shop.terminals.map((t) => {
                    const key = keys.find((k) => k.id === t.keyId);
                    return (
                      <div
                        key={t.id}
                        className="rounded-2xl border border-black/[0.07] bg-black/[0.035] px-3.5 py-3"
                      >
                        <div className="flex items-center gap-3">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-butter/25 bg-butter/10 text-butter-300">
                            <Smartphone className="h-[18px] w-[18px]" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[13.5px] font-bold text-cream">{t.name}</p>
                            <p className="mt-0.5 truncate text-[11px] text-cream-mute">
                              {key?.label ?? 'Allowance key'} · ≤ {formatUsd(t.perSaleLimitUsd)} / sale · ≤{' '}
                              {formatUsd(t.dailyLimitUsd)} / day
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeShopTerminal(t.id)}
                            className="shrink-0 rounded-full border border-black/[0.08] bg-black/[0.045] px-3 py-1.5 text-[11px] font-bold text-cream-dim transition-colors hover:border-danger/30 hover:bg-danger/10 hover:text-danger"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-[22px] border border-dashed border-black/[0.12] bg-black/[0.025] px-4 py-5 text-center">
                  <p className="text-[13px] font-bold text-cream">No terminals yet</p>
                  <p className="mx-auto mt-1 max-w-[280px] text-[11.5px] leading-relaxed text-cream-mute">
                    Pair a phone to hand over the till with its own limits. The paired profile
                    gets a Shop terminal card on Me and can only take payments.
                  </p>
                </div>
              )}

              {availableKeys.length > 0 ? (
                <button type="button" onClick={openPairForm} className="btn-primary h-12 w-full text-[13.5px]">
                  <Plus className="h-4 w-4" /> Pair a phone
                </button>
              ) : (
                <p className="rounded-2xl border border-dashed border-black/[0.12] bg-black/[0.025] px-3.5 py-3 text-[11.5px] leading-relaxed text-cream-dim">
                  {allowanceKeys.length === 0
                    ? 'Create a Family Allowance key first (like Sam), then pair that profile as a phone terminal.'
                    : 'All of your Family Allowance profiles are already paired as terminals.'}{' '}
                  {allowanceKeys.length === 0 ? (
                    <Link
                      href="/keys"
                      onClick={() => setTerminalsOpen(false)}
                      className="font-bold text-butter-300 underline decoration-dotted underline-offset-2"
                    >
                      Go to Keys
                    </Link>
                  ) : null}
                </p>
              )}

              <p className="flex items-start gap-2 text-[10.5px] leading-relaxed text-cream-mute">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>
                  Each phone is bound to a Family Allowance profile with its own tighter limits.
                  In this build pairing works on this browser’s shared ledger; cross-device phone
                  pairing is coming soon.
                </span>
              </p>
            </div>
          ) : pairStep === 'form' ? (
            <form onSubmit={handleCreatePairing} className="space-y-4 pb-1" noValidate>
              <button
                type="button"
                onClick={() => {
                  setPairStep('list');
                  setPairError(null);
                }}
                className="inline-flex items-center gap-1.5 text-[11.5px] font-bold text-cream-dim hover:text-cream"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Terminals
              </button>

              <div>
                <h2 className="text-[20px] font-bold leading-tight tracking-[-0.02em] text-cream">
                  Pair a phone
                </h2>
                <p className="mt-1 text-[12px] leading-relaxed text-cream-dim">
                  Hand over the till with limits. We’ll create a one-time 6-character code + QR
                  that {pairName.trim() || 'the helper'} enters on their Kivo profile to become a
                  terminal.
                </p>
              </div>

              <div>
                <label htmlFor="terminal-key" className="label">
                  Family member’s key
                </label>
                <select
                  id="terminal-key"
                  value={pairKeyId}
                  onChange={(e) => handlePairKeyChange(e.target.value)}
                  className="field h-12 text-[13px] [color-scheme:dark]"
                >
                  {availableKeys.map((key) => (
                    <option key={key.id} value={key.id}>
                      {key.label}
                    </option>
                  ))}
                </select>
                <p className="mt-1.5 text-[10.5px] leading-relaxed text-cream-mute">
                  The person holding this phone opens their own Kivo profile (e.g. Open Sam’s
                  wallet → Me → Shop terminal) and enters the code there.
                </p>
              </div>

              <div>
                <label htmlFor="terminal-name" className="label">
                  Phone name
                </label>
                <input
                  id="terminal-name"
                  value={pairName}
                  onChange={(e) => {
                    setPairName(e.target.value);
                    setPairError(null);
                  }}
                  placeholder="e.g. Sam’s phone"
                  maxLength={40}
                  autoComplete="off"
                  className="field h-12 text-[14px]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="terminal-per-sale" className="label">
                    Per-sale limit
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[15px] font-semibold text-cream-mute">
                      $
                    </span>
                    <input
                      id="terminal-per-sale"
                      value={pairPerSale}
                      onChange={(e) => {
                        setPairPerSale(e.target.value.replace(/[^0-9.]/g, ''));
                        setPairError(null);
                      }}
                      inputMode="decimal"
                      className="field h-12 pl-8 text-[15px] font-bold"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="terminal-daily" className="label">
                    Daily limit
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[15px] font-semibold text-cream-mute">
                      $
                    </span>
                    <input
                      id="terminal-daily"
                      value={pairDaily}
                      onChange={(e) => {
                        setPairDaily(e.target.value.replace(/[^0-9.]/g, ''));
                        setPairError(null);
                      }}
                      inputMode="decimal"
                      className="field h-12 pl-8 text-[15px] font-bold"
                    />
                  </div>
                </div>
              </div>
              <p className="rounded-2xl border border-black/[0.07] bg-black/[0.035] px-3.5 py-2.5 text-[11px] leading-relaxed text-cream-dim">
                Terminal limits must be inside the shop limits ({formatUsd(shop.perSaleLimitUsd)}{' '}
                per sale · {formatUsd(shop.dailyLimitUsd)} per day). Tighten them for a helper
                phone, every till sale is checked against both.
              </p>

              {pairError ? <ErrorAlert>{pairError}</ErrorAlert> : null}

              <button type="submit" className="btn-primary h-[52px] w-full text-[14px]">
                <KeyRound className="h-[18px] w-[18px]" /> Create pairing code
              </button>
              <button
                type="button"
                onClick={() => setPairStep('list')}
                className="btn-ghost h-11 w-full text-[13px]"
              >
                Cancel
              </button>
            </form>
          ) : (
            <div className="space-y-4 pb-1">
              {pending ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setPairStep('list');
                      setPairError(null);
                    }}
                    className="inline-flex items-center gap-1.5 text-[11.5px] font-bold text-cream-dim hover:text-cream"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" /> Terminals
                  </button>

                  <div className="text-center">
                    <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-butter/30 bg-butter/10 text-butter-300">
                      <Smartphone className="h-6 w-6" />
                    </span>
                    <h2 className="mt-3 text-[21px] font-bold leading-tight tracking-[-0.02em] text-cream">
                      Pair {pending.name}
                    </h2>
                    <p className="mx-auto mt-1.5 max-w-[310px] text-[12px] leading-relaxed text-cream-dim">
                      On the helper’s Kivo profile: open Me → Shop terminal (or Shop) and enter
                      this one-time code. They become a till for {shop.name} with limits ≤{' '}
                      {formatUsd(pending.perSaleLimitUsd)} / sale and ≤{' '}
                      {formatUsd(pending.dailyLimitUsd)} / day.
                    </p>
                  </div>

                  <div className="flex justify-center gap-2" aria-label={`Pairing code for ${pending.name}`}>
                    {pending.code.split('').map((ch, index) => (
                      <span
                        key={`${ch}-${index}`}
                        className="flex h-[52px] w-[42px] items-center justify-center rounded-2xl border border-black/[0.12] bg-black/[0.045] font-mono text-[22px] font-extrabold text-cream"
                      >
                        {ch}
                      </span>
                    ))}
                  </div>

                  <p className="text-center text-[11.5px] font-medium text-cream-mute">
                    Works once, for {pendingCountdown}.{' '}
                    <button
                      type="button"
                      onClick={handleNewCode}
                      className="font-bold text-butter-300 underline decoration-dotted underline-offset-2"
                    >
                      New code
                    </button>
                  </p>

                  <div className="flex justify-center">
                    <div className="rounded-[20px] bg-white p-2.5 shadow-[0_16px_40px_-20px_rgba(0,0,0,0.8)]">
                      {origin ? (
                        <QRCodeSVG
                          value={`${origin}/shop?pair=${pending.code}`}
                          size={144}
                          level="M"
                          bgColor="#FFFFFF"
                          fgColor="#0B100E"
                        />
                      ) : (
                        <div className="h-[144px] w-[144px] animate-soft-pulse rounded-xl bg-gray-200" />
                      )}
                    </div>
                  </div>

                  {pairError ? <ErrorAlert>{pairError}</ErrorAlert> : null}

                  <div className="rounded-2xl border border-black/[0.07] bg-black/[0.035] px-3.5 py-2.5 text-[11px] leading-relaxed text-cream-dim">
                    <p className="font-bold text-cream">
                      {pendingKeyLabel} · terminal limits
                    </p>
                    <p className="mt-0.5">
                      ≤ {formatUsd(pending.perSaleLimitUsd)} per sale · ≤{' '}
                      {formatUsd(pending.dailyLimitUsd)} per day. It can take payments and nothing
                      else: no settings, no pairing phones, no menu editing, no withdrawals.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleOpenHelperProfileToPair}
                    className="btn-secondary h-12 w-full text-[13px]"
                  >
                    <UserRound className="h-4 w-4" /> Open {shortName(pendingKeyLabel)}’s wallet to
                    enter code
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTerminalsOpen(false);
                      setPairStep('list');
                    }}
                    className="btn-primary h-11 w-full text-[13px]"
                  >
                    Done
                  </button>

                  <p className="flex items-start gap-2 text-[10.5px] leading-relaxed text-cream-mute">
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>
                      Test pairing on this browser’s shared ledger: the code binds {pendingKeyLabel}’s
                      profile as a terminal with its own limits. Cross-device phone pairing is
                      coming soon.
                    </span>
                  </p>
                </>
              ) : (
                <div className="pb-1 text-center">
                  <p className="text-[13px] font-bold text-cream">No active pairing code</p>
                  <button
                    type="button"
                    onClick={() => setPairStep('list')}
                    className="btn-secondary mt-3 h-11 w-full text-[13px]"
                  >
                    Back to terminals
                  </button>
                </div>
              )}
            </div>
          )}
        </Sheet>
      ) : null}

      {/* ------------------------------------------------------------ */}
      {/* Sheet: Developers (coming soon)                               */}
      {/* ------------------------------------------------------------ */}
      {role === 'owner' ? (
        <Sheet open={developersOpen} onClose={() => setDevelopersOpen(false)} title="Developers">
          <div className="space-y-4 pb-1">
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-butter/25 bg-butter/10 text-butter-300">
                <Code2 className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <h2 className="text-[20px] font-bold leading-tight tracking-[-0.02em] text-cream">
                  Developers, coming soon
                </h2>
                <p className="mt-1 text-[12px] leading-relaxed text-cream-dim">
                  Take Kivo shop payments from your own website, app or till software.
                </p>
              </div>
            </div>

            {[
              {
                title: 'Secret keys',
                text: 'For your servers. Anyone with one can charge for your shop, never put one in an app or web page.',
              },
              {
                title: 'Webhooks',
                text: 'Kivo posts each event to your URL, signed, and retries for up to a day if your server is down.',
              },
              {
                title: 'Recent events',
                text: 'What happened, and whether your endpoints heard about it.',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="flex items-start justify-between gap-3 rounded-2xl border border-black/[0.07] bg-black/[0.035] px-3.5 py-3"
              >
                <div className="min-w-0">
                  <p className="text-[13px] font-bold text-cream">{item.title}</p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-cream-dim">{item.text}</p>
                </div>
                <span className="chip shrink-0 border-black/[0.08] bg-black/[0.045] text-cream-mute">
                  Soon
                </span>
              </div>
            ))}

            <p className="flex items-start gap-2 rounded-2xl border border-black/[0.06] bg-black/[0.025] px-3.5 py-3 text-[10.5px] leading-relaxed text-cream-mute">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                This test shop doesn’t issue API keys, webhooks or developer events yet, nothing is
                stored or sent. Real developer tools arrive with the merchant acquiring backend.
              </span>
            </p>

            <button
              type="button"
              onClick={() => setDevelopersOpen(false)}
              className="btn-secondary h-11 w-full text-[13px]"
            >
              Close
            </button>
          </div>
        </Sheet>
      ) : null}

      <p className="mt-5 px-2 text-center text-[10.5px] leading-relaxed text-cream-mute">
        Kivo Shop is a test shop in demo and live mode · no real merchant acquiring yet.
        <br />
        Test Dollars are demo USD units, not real money.
      </p>
    </div>
  );
}

export default function ShopPage() {
  const { profile, shop, isShopHelper } = useWallet();
  if (profile.role === 'dependent') {
    if (!shop || !isShopHelper) return <HelperGuard />;
    return <ShopWorkspace role="helper" />;
  }
  if (!shop) return <OwnerShopLanding />;
  return <ShopWorkspace role="owner" />;
}
