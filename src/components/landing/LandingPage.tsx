'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Bot,
  Check,
  ChevronDown,
  Globe2,
  KeyRound,
  LayoutGrid,
  Loader2,
  Menu,
  Play,
  QrCode,
  ReceiptText,
  Send,
  Smartphone,
  Sparkles,
  Store,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useWallet } from '@/context/WalletContext';
import DemoLink from '@/components/DemoLink';
import JudgeModeTag from '@/components/JudgeModeTag';
import JudgeTour from '@/components/JudgeTour';
import KivoMark from '@/components/KivoMark';
import PasskeyGate from '@/components/PasskeyGate';
import { cn } from '@/lib/format';
import {
  SCREEN_MAP,
  SCREEN_MAP_APP_COUNT,
  TOUR_STEPS,
  parseTourSearch,
  resolveDemoEntry,
  resolveTourStepId,
  tourUrl,
  getDemoSurface,
  type ScreenMapCard,
} from '@/lib/judge-tour';
import {
  ActivityMock,
  AgentKeyMock,
  AllowanceDetailMock,
  CorridorMock,
  HomeMock,
  KeysMock,
  PaidReceiptMock,
  PhoneFrame,
  RequestMock,
  ShopTodayMock,
  SoldMock,
  TillMock,
} from './PhoneMocks';

/* ------------------------------------------------------------------ */
/* Kivo brand tokens (warm paper, ink, butter, orange, lime, teal)     */
/* ------------------------------------------------------------------ */

const EYEBROW = 'text-[13px] font-bold text-[#C2410C]';
const H2 =
  'mt-3 text-[38px] font-semibold leading-[0.98] tracking-[-0.045em] text-[#16130F] sm:text-[48px] md:text-[62px]';
const BODY = 'mt-5 max-w-[470px] text-[15px] leading-relaxed text-[#57534B] md:text-[16px]';
const PRIMARY_PILL =
  'inline-flex h-[54px] items-center gap-2 rounded-full bg-[#FFC531] pl-6 pr-2 text-[15px] font-extrabold text-[#1A1408] shadow-[0_18px_40px_-16px_rgba(240,169,10,0.8)] transition-all hover:bg-[#FFD25A] active:scale-[0.98] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC531]/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#F3EFE8]';
const SECONDARY_PILL =
  'inline-flex h-[54px] items-center rounded-full bg-[#16130F] px-7 text-[14.5px] font-bold text-[#F5F0E6] transition-colors hover:bg-[#2A241C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16130F]/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[#F3EFE8]';
const STAGE_SHADOW = 'shadow-[0_46px_90px_-52px_rgba(70,45,10,0.5)]';
const TOUR_PILL =
  'group inline-flex min-h-[54px] items-center gap-2.5 rounded-full border border-black/[0.10] bg-white pl-2 pr-6 text-[15px] font-extrabold text-[#16130F] shadow-[0_16px_34px_-22px_rgba(70,45,10,0.5)] transition-all hover:border-black/[0.16] hover:bg-[#FFF8E6] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC531]/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#F3EFE8]';

/** The five stops of the 60-second route (each opens the tour at that step). */
const FAST_PATH: Array<{ stepId: string; label: string }> = [
  { stepId: 'keys', label: 'Keys & limits' },
  { stepId: 'within-cap', label: '$1.50 settles' },
  { stepId: 'refusal', label: '$12.00 refused' },
  { stepId: 'rules', label: 'Freeze everything' },
  { stepId: 'film', label: 'Fiber Testnet film' },
];

function TourPlayBadge() {
  return (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FFC531] text-[#1A1408] shadow-[0_8px_16px_-8px_rgba(240,169,10,0.9)]">
      <Play className="ml-0.5 h-4 w-4 fill-current" aria-hidden="true" />
    </span>
  );
}

function ScreenMapCardView({ card }: { card: ScreenMapCard }) {
  const surface = card.surfaceId ? getDemoSurface(card.surfaceId) : undefined;
  const isFilm = card.mode === 'film';
  const isRoadmap = card.mode === 'roadmap';
  return (
    <article
      data-testid={`screen-card-${card.id}`}
      data-mode={card.mode}
      className={cn(
        'flex min-w-0 flex-col overflow-hidden rounded-[28px] border border-black/[0.06] bg-white shadow-[0_26px_50px_-38px_rgba(70,45,10,0.5)]',
        isRoadmap && 'md:col-span-2',
        isFilm && 'md:col-span-2 lg:col-span-1',
      )}
    >
      {card.image ? (
        <div
          className={cn(
            'relative flex items-center justify-center overflow-hidden px-4',
            isFilm ? 'bg-[#12100D] py-5' : 'bg-[#F3EFE8] pt-5',
          )}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(340px_220px_at_50%_0%,rgba(255,197,49,0.32),transparent_72%)]"
          />
          {isFilm ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={card.image}
              alt={card.alt ?? ''}
              width={960}
              height={540}
              loading="lazy"
              decoding="async"
              className="relative w-full max-w-[440px] rounded-2xl border border-white/10 object-cover"
            />
          ) : (
            <div className="relative flex h-[312px] w-full items-start justify-center overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={card.image}
                alt={card.alt ?? ''}
                width={780}
                height={1688}
                loading="lazy"
                decoding="async"
                className="h-[460px] w-auto max-w-full rounded-t-[22px] border-x-[5px] border-t-[5px] border-[#16130F] bg-[#16130F] object-cover object-top shadow-[0_26px_44px_-26px_rgba(22,19,15,0.6)]"
              />
            </div>
          )}
        </div>
      ) : null}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center gap-2">
          <JudgeModeTag mode={card.mode} />
        </div>
        <h3 className="mt-3 text-[20px] font-extrabold leading-[1.08] tracking-[-0.03em] text-[#16130F]">
          {card.title}
        </h3>
        <p className="mt-2 text-[13px] leading-relaxed text-[#57534B]">{card.blurb}</p>
        {card.roadmap ? (
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {card.roadmap.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2 rounded-2xl border border-black/[0.06] bg-[#F8F5EF] px-3 py-2.5 text-[12.5px] font-semibold leading-snug text-[#3F3B35]"
              >
                <span
                  aria-hidden="true"
                  className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#8C867C]"
                />
                {item}
              </li>
            ))}
          </ul>
        ) : null}
        {card.modeNote ? (
          <p className="mt-3 rounded-2xl border border-black/[0.05] bg-[#F8F5EF] px-3 py-2 text-[11.5px] font-semibold leading-relaxed text-[#57534B]">
            {card.modeNote}
          </p>
        ) : null}
        <div className="mt-auto pt-4">
          {surface ? (
            <DemoLink
              surfaceId={card.surfaceId ?? ''}
              data-testid={`screen-open-${card.id}`}
              data-surface-id={surface.id}
              data-target={surface.path}
              className="inline-flex h-11 items-center gap-1.5 rounded-full bg-[#16130F] pl-5 pr-4 text-[12.5px] font-extrabold text-[#F5F0E6] transition-colors hover:bg-[#2A241C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC531] focus-visible:ring-offset-2"
            >
              Open this screen
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </DemoLink>
          ) : card.externalHref ? (
            <a
              href={card.externalHref}
              target="_blank"
              rel="noreferrer"
              data-testid={`screen-open-${card.id}`}
              className="inline-flex h-11 items-center gap-1.5 rounded-full bg-[#FFC531] pl-5 pr-4 text-[12.5px] font-extrabold text-[#1A1408] transition-colors hover:bg-[#FFD25A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16130F]/40 focus-visible:ring-offset-2"
            >
              Play the film
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
          ) : null}
        </div>
      </div>
    </article>
  );
}

/* ------------------------------------------------------------------ */
/* Content                                                             */
/* ------------------------------------------------------------------ */

const NAV: Array<{ label: string; items: Array<{ label: string; href: string }> }> = [
  {
    label: 'Personal',
    items: [
      { label: 'Keys with limits', href: '#keys' },
      { label: 'Pay a shop', href: '#pay' },
      { label: 'Every way to move money', href: '#more' },
      { label: 'Security', href: '#security' },
    ],
  },
  {
    label: 'Shops',
    items: [
      { label: 'Your phone is the till', href: '#business' },
      { label: 'How the till works', href: '#shop-steps' },
      { label: 'Open a shop', href: '/shop' },
    ],
  },
  {
    label: 'Developers',
    items: [
      { label: 'One POST to pay', href: '#developers' },
      { label: 'Receive on Fiber', href: '#developers' },
      { label: 'GitHub', href: 'https://github.com/kaelah971/kivo' },
    ],
  },
];

const CURRENCY_TILES = [
  { badge: '$', title: 'US dollars', sub: 'Dollars, just as they are' },
  { badge: '€', title: 'Euros', sub: 'Every amount in euros' },
  { badge: '£', title: 'British pounds', sub: 'Every amount in pounds' },
  { badge: '₦', title: 'Naira', sub: 'Every amount in naira' },
  { badge: 'KSh', title: 'Kenyan shillings', sub: 'Every amount in shillings' },
  { badge: 'Rp', title: 'Indonesian rupiah', sub: 'Every amount in rupiah' },
  { badge: 'S$', title: 'Singapore dollars', sub: 'Every amount in Singapore dollars' },
  { badge: '✦', title: 'Reference rates', sub: 'Display only. Switch anytime in Me' },
  { badge: '≈', title: 'Shown, not exchanged', sub: 'Payments always settle in Test Dollars' },
];

const SETTLE_TILES = [
  { badge: 'TD', title: 'Test Dollars', sub: 'Demo USD units. Not real money' },
  { badge: '⚡', title: 'Fiber channel', sub: '1 Test Dollar = 1 test CKB in live mode' },
  { badge: '🛡', title: 'Policy Layer', sub: 'Caps, expiry, freeze and allowlist checked first' },
  { badge: '▣', title: 'One-time invoices', sub: 'Single-use Fiber invoices, valid 15 minutes' },
  { badge: '0x', title: 'Real payment hash', sub: 'Returned by the node on live settlement' },
  { badge: '◐', title: 'Live / Sandbox', sub: 'Hosted link runs in clearly-labelled Interactive Sandbox' },
];

const SECURITY_POINTS = [
  {
    title: 'Passkey unlock, plus a recovery phrase',
    text: 'Your wallet opens with a passkey you already carry. A 12-word phrase and encrypted backup bring it back on a new phone.',
  },
  {
    title: 'Rules checked before dispatch',
    text: 'Over-limit, frozen, expired and off-list spends are refused by the server Policy Layer and move $0.00. Policy state comes from the sealed wallet session, not the payment request.',
  },
  {
    title: 'Checked before every tap',
    text: 'The Policy Layer runs on the server before any Fiber RPC call; a refused spend dispatches nothing.',
  },
  {
    title: 'One configured recipient in this build',
    text: 'In live mode every payment settles to the single configured recipient Fiber node. The payee is a policy label, not a routed destination. Multi-payee routing is roadmap.',
  },
];

const SHOP_FEATURES: Array<{ icon: LucideIcon; title: string; text: string }> = [
  {
    icon: Smartphone,
    title: 'Staff phones',
    text: 'Pair a phone with a one-time code and tighter limits. It can only take payments.',
  },
  {
    icon: QrCode,
    title: 'Your stall online',
    text: 'A menu with a shareable link and QR, so customers can pick an item and pay from their phone.',
  },
  {
    icon: LayoutGrid,
    title: 'Every sale, listed',
    text: 'Sales land in the shop balance as they happen, with a receipt in Activity.',
  },
  {
    icon: ReceiptText,
    title: 'Straight to your Kivo',
    text: 'The owner withdraws the shop balance to the main Kivo wallet whenever they like.',
  },
];

const FILM_URL = 'https://github.com/kaelah971/kivo/releases/download/demo-v2/kivo-demo.mp4';
const FILM_RELEASE_URL = 'https://github.com/kaelah971/kivo/releases/tag/demo-v2';

const CODE_TABS = [
  {
    id: 'charge',
    label: 'Charge',
    code: `$ curl $KIVO_URL/api/fiber/pay \\
    -H "Content-Type: application/json" \\
    -H "Cookie: kivo_session=..." \\
    -d '{"payee":"Campus Cafe","amountUsd":1.50,
         "keyId":"key_sam","memo":"Lunch"}'

// Example from a local two-node Fiber Testnet run.
// The request carries intent only: limits, freeze, allowlist and
// spent totals come from the sealed wallet session, never the body.
// The hosted demo runs in Interactive Sandbox and returns "mode": "sandbox".
{
  "status": "settled",
  "mode": "live",
  "paymentHash": "0xb3ff2c7b6aa81761e999c2f9011d0bea895fff2fbb408d469e25397a3b8eea3e",
  "latencyMs": 205,
  "routingFeeUsd": 0,
  "recipientMode": "single_configured_demo_node"
}`,
  },
  {
    id: 'receive',
    label: 'Receive',
    code: `$ curl -X POST $KIVO_URL/api/fiber/receive \\
    -H "Content-Type: application/json" \\
    -H "Cookie: kivo_session=..." \\
    -d '{"amountUsd":0.50}'

// Live Fiber Testnet only: needs an owner-authorized session.
// The hosted sandbox does not create receive invoices.
{
  "mode": "live",
  "invoice": "fibt1...",
  "amountUsd": 0.50,
  "expirySeconds": 900
}`,
  },
  {
    id: 'status',
    label: 'Status',
    code: `$ curl "$KIVO_URL/api/fiber/receive?paymentHash=0x..." \\
    -H "Cookie: kivo_session=..."

// Live Fiber Testnet only; reads the invoice on the recipient node.
{
  "mode": "live",
  "status": "Paid",
  "paid": true
}`,
  },
];

const FAQS = [
  {
    q: 'What is Kivo?',
    a: 'Kivo is a passkey family wallet on Fiber Network. One owner funds the wallet and gives each person a key with its own limit. The hosted demo at this link runs in Interactive Sandbox. Live mode is a local two-node Fiber Testnet setup, shown in the 4:15 film and the docs.',
  },
  {
    q: 'Does the hosted demo send real payments?',
    a: 'No. The hosted link runs in Interactive Sandbox: the server checks the same Policy Layer, keeps policy state in an opaque HttpOnly session, and returns clearly-labelled sandbox receipts. Live dispatch needs local Fiber nodes plus an owner-authorized session; without it the payment route returns 401 or 403 and sends nothing.',
  },
  {
    q: 'Is testnet a limitation?',
    a: 'No. Testnet is the hackathon’s expected environment. The hosted demo stays in Interactive Sandbox because no public Fiber node or LSP is hosted; live mode uses two local fnn v0.10.1 CKB testnet nodes. Kivo has been used by a small group of real testnet users (owner-reported). Testnet only; no real funds.',
  },
  {
    q: 'What is a key?',
    a: 'A scoped spending credential for an allowance, an AI agent or a paired shop phone. You set a per-tap cap, a weekly or daily limit, an end date and optional allowed payees. One switch freezes any key. The server enforces these rules before dispatch, using the key kind stored in the session; a payment request cannot set its own kind or limits.',
  },
  {
    q: 'Where does my money sit?',
    a: 'In live mode, funds sit in a Fiber channel on Nervos CKB testnet, with 1 Test Dollar mapped 1:1 to 1 test CKB. The CKB page shows the real channel position. The hosted sandbox holds no funds or channel; Test Dollars are demo USD units with no real value.',
  },
  {
    q: 'What is real and what is a preview?',
    a: 'Real in the hosted sandbox: passkey UI, encrypted recovery backup and restore, server-side policy decisions and sandbox receipts. Live on the local two-node Fiber Testnet (film and docs, not hosted): Fiber invoices, send_payment, real payment hashes, measured latency and fee, channel view. Simulated previews in Test Dollars: Dollar Card, savings, Kivo Shop, stall, cash out, and cross-border FX/payout. In this build every live payment settles to the single configured recipient node; the payee is a policy label, not a routed destination. Multi-payee routing is roadmap.',
  },
  {
    q: 'What does it cost?',
    a: 'Nothing on the direct testnet channel: the recorded runs show a $0.00 measured routing fee. The traditional remittance line in the corridor preview is an illustrative estimate, not a live quote.',
  },
  {
    q: 'What if I get a new phone?',
    a: 'Your passkey can sync through iCloud Keychain or Google Password Manager, and you can add a backup passkey in Me. Every wallet also gets a 12-word recovery phrase: enter it with your encrypted backup file on the Restore page and the wallet comes back at the same address, with a new passkey for that device. Live cross-device sync of changes is on the roadmap.',
  },
  {
    q: 'Is Kivo a bank?',
    a: 'No. Kivo is a hackathon prototype on Fiber testnet. Real card issuing, fiat on/off-ramps and payouts need licensed partners and are on the roadmap.',
  },
];

const FOOTER_COLS: Array<{
  title: string;
  links: Array<{ label: string; href: string; external?: boolean }>;
}> = [
  {
    title: 'Personal',
    links: [
      { label: 'Keys with limits', href: '#keys' },
      { label: 'Pay a shop', href: '#pay' },
      { label: 'Every way to move money', href: '#more' },
      { label: 'Security', href: '#security' },
    ],
  },
  {
    title: 'Shops',
    links: [
      { label: 'Open a shop', href: '/shop' },
      { label: 'How the till works', href: '#business' },
      { label: 'Family allowances', href: '#keys' },
    ],
  },
  {
    title: 'Developers',
    links: [
      { label: 'Payment route', href: '#developers' },
      { label: 'Receive on Fiber', href: '#developers' },
      { label: 'GitHub', href: 'https://github.com/kaelah971/kivo', external: true },
    ],
  },
  {
    title: 'Kivo',
    links: [
      { label: 'Screen map', href: '#app-map' },
      { label: '60-second tour', href: '/?tour=1' },
      { label: 'Help', href: '#faq' },
      { label: 'Get started', href: '#start' },
      { label: 'Restore a wallet', href: '/restore' },
      { label: 'Back to top', href: '#top' },
    ],
  },
];

type View = 'landing' | 'onboard' | 'onboard-legacy';

/* ------------------------------------------------------------------ */
/* Small pieces                                                        */
/* ------------------------------------------------------------------ */

function CheckLine({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-3 text-[14.5px] font-medium text-[#2B2722]">
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#FFC531] text-[#1A1408]">
        <Check className="h-3.5 w-3.5" strokeWidth={3} />
      </span>
      {children}
    </li>
  );
}

const COIN_TONES: Record<string, string> = {
  butter: 'bg-[#FFC531] text-[#1A1408] border-[#1A1408]/15',
  teal: 'bg-[#7CC7BA] text-[#0A241F] border-[#0A241F]/15',
  orange: 'bg-[#FF6A1A] text-[#1F0F02] border-[#1F0F02]/15',
  lime: 'bg-[#BFE84E] text-[#17320A] border-[#17320A]/15',
};

function Coin({
  label,
  tone,
  className,
  delay = 0,
}: {
  label: string;
  tone: 'butter' | 'teal' | 'orange' | 'lime';
  className?: string;
  delay?: number;
}) {
  return (
    <span
      aria-hidden="true"
      style={{ animationDelay: `${delay}s` }}
      className={cn(
        'landing-float absolute hidden select-none items-center justify-center rounded-full border-[3px] font-extrabold shadow-[0_22px_40px_-20px_rgba(70,45,10,0.5)] lg:flex',
        COIN_TONES[tone],
        className,
      )}
    >
      {label}
    </span>
  );
}

function PlusIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
      <path d="M8 3v10M3 8h10" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Landing                                                             */
/* ------------------------------------------------------------------ */

export default function LandingPage() {
  const {
    hasRealWallet,
    passkeyInfo,
    backupPasskeyInfo,
    unlockWithWebAuthn,
    unlockWithDemo,
    fiberMode,
  } = useWallet();
  const router = useRouter();

  const hasPasskey = !!passkeyInfo || !!backupPasskeyInfo;

  const [view, setView] = useState<View>('landing');
  const [busy, setBusy] = useState<'passkey' | 'demo' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [detailTab, setDetailTab] = useState<'show' | 'settle'>('show');
  const [codeTab, setCodeTab] = useState('charge');
  const [openFaq, setOpenFaq] = useState(0);
  const [carouselPct, setCarouselPct] = useState(18);
  const [carouselEdges, setCarouselEdges] = useState({ start: true, end: false });
  const [tour, setTour] = useState<{ open: boolean; stepId: string; nonce: number }>({
    open: false,
    stepId: TOUR_STEPS[0].id,
    nonce: 0,
  });
  const carouselRef = useRef<HTMLDivElement>(null);

  /* Judge entry points: /?demo=<screen> boots the demo and /?tour=1[&step=<id>] opens the tour. */
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    const demo = resolveDemoEntry(params.get('demo'));
    if (demo) {
      if (demo.external) {
        window.location.href = demo.path;
        return;
      }
      unlockWithDemo();
      window.scrollTo(0, 0);
      if (demo.path === '/') {
        window.history.replaceState(null, '', '/');
      } else {
        router.replace(demo.path);
      }
      return;
    }

    const parsed = parseTourSearch(window.location.search);
    if (parsed.open) {
      setTour((prev) => ({ open: true, stepId: parsed.stepId, nonce: prev.nonce + 1 }));
    }

    const onPop = () => {
      const next = parseTourSearch(window.location.search);
      setTour((prev) => {
        if (!next.open) return prev.open ? { ...prev, open: false } : prev;
        if (prev.open && prev.stepId === next.stepId) return prev;
        return { open: true, stepId: next.stepId, nonce: prev.nonce + 1 };
      });
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
    // Read once on mount; openTour/closeTour keep the URL in sync afterwards.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!openMenu) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpenMenu(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openMenu]);

  const updateCarousel = useCallback(() => {
    const el = carouselRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    const pct = max > 0 ? el.scrollLeft / max : 0;
    setCarouselPct(Math.max(18, Math.round(pct * 100)));
    setCarouselEdges({ start: el.scrollLeft <= 4, end: el.scrollLeft >= max - 4 });
  }, []);

  useEffect(() => {
    updateCarousel();
    window.addEventListener('resize', updateCarousel);
    return () => window.removeEventListener('resize', updateCarousel);
  }, [updateCarousel]);

  async function handleUnlock() {
    setError(null);
    if (!hasRealWallet) {
      setView('onboard-legacy');
      return;
    }
    setBusy('passkey');
    const res = await unlockWithWebAuthn();
    setBusy(null);
    if (!res.ok) setError(res.error ?? 'Could not open your wallet.');
  }

  function handlePrimary() {
    setError(null);
    setMobileOpen(false);
    if (hasPasskey) void handleUnlock();
    else setView('onboard');
  }

  function handleDemo() {
    setError(null);
    setBusy('demo');
    window.scrollTo(0, 0);
    unlockWithDemo();
  }

  function openTour(stepId?: string | null) {
    const id = resolveTourStepId(stepId ?? null);
    setMobileOpen(false);
    setOpenMenu(null);
    setError(null);
    setTour((prev) => ({ open: true, stepId: id, nonce: prev.nonce + 1 }));
    window.history.replaceState(null, '', tourUrl(id));
  }

  function closeTour() {
    setTour((prev) => (prev.open ? { ...prev, open: false } : prev));
    const url = new URL(window.location.href);
    if (url.searchParams.has('tour') || url.searchParams.has('step')) {
      url.searchParams.delete('tour');
      url.searchParams.delete('step');
      const query = url.searchParams.toString();
      window.history.replaceState(null, '', `/${query ? `?${query}` : ''}${url.hash}`);
    }
  }

  function handleTourStepChange(stepId: string) {
    if (window.location.search.includes('tour=1')) {
      window.history.replaceState(null, '', tourUrl(stepId));
    }
  }

  function scrollCarousel(dir: 1 | -1) {
    const el = carouselRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.min(el.clientWidth * 0.85, 400), behavior: 'smooth' });
    window.setTimeout(updateCarousel, 450);
  }

  /* Signing up or unlocking happens on the light onboarding screen. */
  if (view !== 'landing') {
    return (
      <div className="min-h-dvh bg-shell">
        <div className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col">
          <PasskeyGate
            startStep="onboard"
            startIntent={view === 'onboard-legacy' ? 'legacy' : 'create'}
            onBackToWelcome={() => {
              setView('landing');
              setError(null);
            }}
          />
        </div>
      </div>
    );
  }

  const CARDS: Array<{
    label: string;
    icon: LucideIcon;
    title: string;
    bg: string;
    note?: string;
    mock: React.ReactNode;
  }> = [
    {
      label: 'Allowances',
      icon: Users,
      title: 'Give someone an allowance, not your wallet.',
      bg: 'bg-[#FFC531] text-[#1A1408]',
      mock: <AllowanceDetailMock />,
    },
    {
      label: 'AI agents',
      icon: Bot,
      title: 'Give an AI agent a budget.',
      bg: 'bg-[#BFE84E] text-[#17320A]',
      mock: <AgentKeyMock />,
    },
    {
      label: 'Cross-border',
      icon: Globe2,
      title: 'Send home in two currencies.',
      bg: 'bg-[#FF6A1A] text-[#1F0F02]',
      note: 'Preview · FX shown, not paid out',
      mock: <CorridorMock />,
    },
    {
      label: 'Get paid',
      icon: QrCode,
      title: 'One code. One invoice. Paid on Fiber.',
      bg: 'bg-[#7CC7BA] text-[#0A241F]',
      mock: <RequestMock />,
    },
    {
      label: 'Family shop',
      icon: Store,
      title: 'Your phone is the till.',
      bg: 'bg-[#A9DBFF] text-[#0C2A3E]',
      note: 'Test-mode preview',
      mock: <ShopTodayMock />,
    },
  ];

  const STEPS: Array<{ n: string; title: string; mock: React.ReactNode }> = [
    { n: '01', title: 'Ring it up', mock: <TillMock /> },
    { n: '02', title: 'Paid in a second', mock: <SoldMock /> },
    { n: '03', title: 'See your day at a glance', mock: <ShopTodayMock /> },
  ];

  const activeCode = CODE_TABS.find((t) => t.id === codeTab) ?? CODE_TABS[0];
  const primaryLabel = hasPasskey ? 'Open my wallet' : 'Create my wallet';

  return (
    <div
      id="top"
      className="relative min-h-dvh overflow-x-clip scroll-smooth bg-[#F3EFE8] font-sans text-[#16130F] selection:bg-[#FFC531] selection:text-[#16130F]"
    >
      {/* Soft brand glows behind the hero */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[900px] overflow-hidden">
        <div className="absolute -right-32 -top-40 h-[520px] w-[520px] rounded-full bg-[#FFC531]/40 blur-[110px]" />
        <div className="absolute -left-40 top-24 h-[460px] w-[460px] rounded-full bg-[#FF6A1A]/[0.12] blur-[110px]" />
        <div className="absolute left-1/3 top-[520px] h-[360px] w-[360px] rounded-full bg-[#BFE84E]/30 blur-[110px]" />
      </div>

      {/* ============================== Header ============================== */}
      <header
        className={cn(
          'sticky top-0 z-50 transition-colors duration-300',
          scrolled
            ? 'border-b border-black/[0.06] bg-[#F3EFE8]/85 backdrop-blur-xl'
            : 'border-b border-transparent bg-transparent',
        )}
      >
        <div className="mx-auto flex h-[68px] max-w-[1240px] items-center justify-between gap-3 px-5 md:px-8">
          <a
            href="#top"
            className="flex shrink-0 items-center gap-2.5 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC531]/70"
            aria-label="Kivo home"
          >
            <KivoMark className="h-9 w-9" />
            <span className="text-[23px] font-extrabold tracking-[-0.04em] text-[#16130F]">kivo</span>
          </a>

          <nav
            aria-label="Landing sections"
            className="hidden items-center gap-0.5 rounded-full border border-black/[0.07] bg-white/85 p-1 shadow-[0_12px_30px_-20px_rgba(70,45,10,0.4)] backdrop-blur lg:flex"
          >
            {NAV.map((menu) => (
              <div
                key={menu.label}
                className="relative"
                onMouseEnter={() => setOpenMenu(menu.label)}
                onMouseLeave={() => setOpenMenu((m) => (m === menu.label ? null : m))}
              >
                <button
                  type="button"
                  aria-expanded={openMenu === menu.label}
                  aria-haspopup="true"
                  onClick={() => setOpenMenu(openMenu === menu.label ? null : menu.label)}
                  className="inline-flex items-center gap-1 rounded-full px-4 py-2 text-[13.5px] font-semibold text-[#3F3B35] transition-colors hover:bg-black/[0.04] hover:text-[#16130F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC531]/70"
                >
                  {menu.label}
                  <ChevronDown
                    className={cn(
                      'h-3.5 w-3.5 transition-transform',
                      openMenu === menu.label && 'rotate-180',
                    )}
                  />
                </button>
                {openMenu === menu.label ? (
                  <div className="absolute left-1/2 top-full z-50 w-60 -translate-x-1/2 pt-2">
                    <div className="rounded-2xl border border-black/[0.07] bg-white p-2 shadow-[0_30px_60px_-24px_rgba(70,45,10,0.45)]">
                      {menu.items.map((item) => {
                        const external = item.href.startsWith('http');
                        return (
                          <a
                            key={item.label}
                            href={item.href}
                            target={external ? '_blank' : undefined}
                            rel={external ? 'noreferrer' : undefined}
                            onClick={() => setOpenMenu(null)}
                            className="block rounded-xl px-3 py-2 text-[13px] font-semibold text-[#3F3B35] transition-colors hover:bg-black/[0.045] hover:text-[#16130F]"
                          >
                            {item.label}
                          </a>
                        );
                      })}
                    </div>
                  </div>
                ) : null}
              </div>
            ))}
            <a
              href="#app-map"
              className="rounded-full px-4 py-2 text-[13.5px] font-semibold text-[#3F3B35] transition-colors hover:bg-black/[0.04] hover:text-[#16130F]"
            >
              Screen map
            </a>
            <a
              href="#faq"
              className="rounded-full px-4 py-2 text-[13.5px] font-semibold text-[#3F3B35] transition-colors hover:bg-black/[0.04] hover:text-[#16130F]"
            >
              Help
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => openTour()}
              data-testid="tour-cta-header"
              className="hidden h-11 items-center gap-2 rounded-full border border-black/[0.08] bg-white/85 px-4 text-[13px] font-extrabold text-[#16130F] shadow-[0_10px_22px_-16px_rgba(70,45,10,0.4)] transition-colors hover:bg-white md:inline-flex focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC531]/70"
            >
              <Play className="h-3.5 w-3.5 fill-[#C2410C] text-[#C2410C]" aria-hidden="true" />
              60-sec tour
            </button>
            {hasPasskey ? (
              <button
                type="button"
                onClick={() => void handleUnlock()}
                disabled={busy !== null}
                className="hidden rounded-full px-3 py-2 text-[13.5px] font-semibold text-[#57534B] transition-colors hover:text-[#16130F] disabled:opacity-50 sm:inline-flex"
              >
                Log in
              </button>
            ) : null}
            <button
              type="button"
              onClick={handlePrimary}
              disabled={busy === 'passkey'}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-[#FFC531] pl-5 pr-1.5 text-[13.5px] font-extrabold text-[#1A1408] shadow-[0_12px_26px_-14px_rgba(240,169,10,0.85)] transition-all hover:bg-[#FFD25A] active:scale-[0.98] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC531]/70"
            >
              {busy === 'passkey' ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Open Kivo
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1A1408]/10">
                <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
              </span>
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileOpen}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-black/[0.08] bg-white text-[#16130F] shadow-[0_10px_22px_-16px_rgba(70,45,10,0.4)] lg:hidden"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileOpen ? (
          <div className="max-h-[70dvh] overflow-y-auto border-t border-black/[0.06] bg-[#F8F4ED]/98 px-5 pb-6 pt-4 backdrop-blur-xl lg:hidden">
            {NAV.map((menu) => (
              <div key={menu.label} className="border-b border-black/[0.07] py-3">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#8C867C]">
                  {menu.label}
                </p>
                <div className="mt-2 grid grid-cols-2 gap-1">
                  {menu.items.map((item) => (
                    <a
                      key={item.label}
                      href={item.href}
                      target={item.href.startsWith('http') ? '_blank' : undefined}
                      rel={item.href.startsWith('http') ? 'noreferrer' : undefined}
                      onClick={() => setMobileOpen(false)}
                      className="rounded-xl px-2 py-2 text-[13.5px] font-semibold text-[#2B2722] hover:bg-black/[0.04]"
                    >
                      {item.label}
                    </a>
                  ))}
                </div>
              </div>
            ))}
            <a
              href="#faq"
              onClick={() => setMobileOpen(false)}
              className="mt-3 block rounded-xl px-2 py-2 text-[13.5px] font-semibold text-[#2B2722] hover:bg-black/[0.04]"
            >
              Help
            </a>
            <a
              href="#app-map"
              onClick={() => setMobileOpen(false)}
              className="mt-1 block rounded-xl px-2 py-2 text-[13.5px] font-semibold text-[#2B2722] hover:bg-black/[0.04]"
            >
              Screen map: see the whole app
            </a>
            <button
              type="button"
              onClick={() => openTour()}
              data-testid="tour-cta-mobile-menu"
              className="mt-1 flex w-full items-center gap-2 rounded-xl px-2 py-2 text-left text-[13.5px] font-extrabold text-[#16130F] hover:bg-black/[0.04]"
            >
              <Play className="h-3.5 w-3.5 fill-[#C2410C] text-[#C2410C]" aria-hidden="true" />
              Take the 60-second tour
            </button>
          </div>
        ) : null}
      </header>

      <main className="relative">
        {/* ============================== Hero ============================== */}
        <section className="relative px-5 pb-6 pt-8 md:pt-12">
          {/* Floating brand art (large screens) */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            <Coin label="$" tone="butter" className="left-[4%] top-[180px] h-[86px] w-[86px] -rotate-12 text-[40px]" />
            <Coin label="₦" tone="teal" className="left-[11%] top-[330px] h-[54px] w-[54px] rotate-6 text-[24px]" delay={1.2} />
            <Coin label="€" tone="lime" className="right-[5%] top-[152px] h-[64px] w-[64px] rotate-12 text-[28px]" delay={0.6} />
            <Coin label="🪙" tone="orange" className="right-[10%] top-[352px] h-[52px] w-[52px] -rotate-6 text-[25px]" delay={1.8} />
            <span className="landing-float absolute left-[15%] top-[92px] hidden h-[52px] w-[52px] -rotate-12 items-center justify-center rounded-full bg-[#A9DBFF] text-[26px] shadow-[0_20px_36px_-18px_rgba(70,45,10,0.45)] lg:flex">
              🦊
            </span>
            <span
              className="landing-float-slow absolute right-[14%] top-[430px] hidden h-[46px] w-[46px] rotate-6 items-center justify-center rounded-full bg-[#FFC531] text-[22px] shadow-[0_20px_36px_-18px_rgba(70,45,10,0.45)] lg:flex"
              style={{ animationDelay: '0.8s' }}
            >
              🔑
            </span>
            {/* Tilted Kivo card */}
            <div className="landing-float-slow absolute right-[3%] top-[212px] hidden h-[122px] w-[188px] rotate-[14deg] rounded-[22px] bg-gradient-to-br from-[#FF8A3D] to-[#FF5A0F] p-3.5 shadow-[0_30px_55px_-22px_rgba(120,50,0,0.55)] lg:block">
              <div className="flex items-center justify-between">
                <KeyRound className="h-6 w-6 text-[#1F0F02]" strokeWidth={2.4} />
                <span className="text-[11px] font-extrabold tracking-[-0.02em] text-[#1F0F02]/70">kivo</span>
              </div>
              <p className="mt-5 font-mono text-[11px] font-extrabold tracking-[0.16em] text-[#1F0F02]/75">
                •••• •••• 2026
              </p>
              <p className="mt-1 text-[8.5px] font-extrabold uppercase tracking-[0.14em] text-[#1F0F02]/65">
                Family key
              </p>
            </div>
            {/* Paper plane + sparkles */}
            <Send
              className="landing-float absolute left-[24%] top-[118px] hidden h-9 w-9 rotate-[18deg] text-[#16130F]/70 lg:block"
              strokeWidth={1.6}
            />
            <span className="landing-twinkle absolute left-[6%] top-[120px] text-[20px] text-[#FF6A1A]">✦</span>
            <span className="landing-twinkle absolute right-[6%] top-[94px] text-[16px] text-[#16130F]/40" style={{ animationDelay: '1.1s' }}>✦</span>
            <span className="landing-twinkle absolute left-[20%] top-[250px] hidden text-[12px] text-[#F0A90A] lg:block" style={{ animationDelay: '0.4s' }}>✦</span>
            <span className="landing-twinkle absolute right-[28%] top-[250px] hidden text-[14px] text-[#3E8F80] lg:block" style={{ animationDelay: '1.8s' }}>✦</span>
          </div>

          {/* Floating art on phones (Ren shows the mascot, card and coins above the fold on mobile) */}
          <div aria-hidden="true" className="pointer-events-none relative mx-auto mb-5 h-[150px] w-full max-w-[340px] lg:hidden">
            <span className="landing-float absolute left-0 top-4 flex h-[58px] w-[58px] -rotate-12 items-center justify-center rounded-full border-[3px] border-[#1A1408]/15 bg-[#FFC531] text-[27px] font-extrabold leading-none text-[#1A1408] shadow-[0_20px_34px_-18px_rgba(70,45,10,0.5)]">
              $
            </span>
            <span className="landing-float-slow absolute left-[50%] top-1 flex h-[88px] w-[88px] -translate-x-1/2 items-center justify-center rounded-full bg-gradient-to-br from-[#FFE08A] via-[#FFC531] to-[#FFA61F] text-[46px] leading-none shadow-[0_24px_40px_-20px_rgba(70,45,10,0.55)]">
              🦊
            </span>
            <div className="landing-float absolute right-0 top-6 flex h-[80px] w-[122px] rotate-[11deg] flex-col justify-between rounded-[17px] bg-gradient-to-br from-[#FF8A3D] to-[#FF5A0F] p-2.5 shadow-[0_24px_38px_-20px_rgba(120,50,0,0.55)]">
              <div className="flex items-center justify-between">
                <KeyRound className="h-4 w-4 text-[#1F0F02]" strokeWidth={2.5} />
                <span className="text-[9px] font-extrabold text-[#1F0F02]/70">kivo</span>
              </div>
              <p className="font-mono text-[8px] font-extrabold tracking-[0.14em] text-[#1F0F02]/75">
                •••• 2026
              </p>
            </div>
            <span className="landing-float-slow absolute bottom-0 left-[19%] flex h-[38px] w-[38px] rotate-6 items-center justify-center rounded-full border-2 border-[#0A241F]/15 bg-[#7CC7BA] text-[16px] font-extrabold leading-none text-[#0A241F] shadow-[0_16px_28px_-16px_rgba(70,45,10,0.5)]">
              ₦
            </span>
            <span className="landing-twinkle absolute right-[29%] top-1 text-[19px] text-[#FF6A1A]">✦</span>
            <span className="landing-twinkle absolute bottom-3 right-[34%] text-[13px] text-[#16130F]/40" style={{ animationDelay: '0.9s' }}>✦</span>
          </div>

          <div className="relative z-10 mx-auto max-w-[880px] text-center">
            <div className="flex flex-col items-center gap-2">
              <a
                href="#film"
                className="inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-black/[0.07] bg-white/85 py-1 pl-1 pr-3.5 text-[12px] font-semibold text-[#3F3B35] shadow-[0_12px_28px_-20px_rgba(70,45,10,0.4)] backdrop-blur transition-colors hover:bg-white"
              >
                <span className="rounded-full bg-[#16130F] px-2.5 py-0.5 text-[11px] font-extrabold text-[#F5F0E6]">
                  Testnet build
                </span>
                Hosted demo runs in Interactive Sandbox
                <ArrowRight className="h-3.5 w-3.5" />
              </a>
              <a
                href="#film"
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12.5px] font-bold text-[#C2410C] underline decoration-[#C2410C]/30 underline-offset-4 transition-colors hover:text-[#9A3412] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC531]/70"
              >
                See the live two-node Fiber Testnet run
                <ArrowRight className="h-3.5 w-3.5" />
              </a>
            </div>

            <h1 className="mt-6 text-[44px] font-semibold leading-[0.94] tracking-[-0.05em] text-[#16130F] sm:text-[64px] md:mt-7 md:text-[90px] lg:text-[104px]">
              Give out a key,
              <br />
              <span className="text-[#C2410C]">not your wallet.</span>
            </h1>

            <p className="mx-auto mt-5 max-w-[600px] text-[15px] leading-relaxed text-[#57534B] md:mt-6 md:text-[18px]">
              Kivo is a passkey-secured family wallet built for Fiber Network testnet. In the 4:15
              film, a live run on two local testnet nodes settles an allowance in about a second;
              the hosted demo here runs in Interactive Sandbox. Test Dollars only, no real money.
            </p>

            {error ? (
              <p
                role="alert"
                className="mx-auto mt-4 w-fit max-w-[420px] rounded-full border border-[#DC2626]/25 bg-[#DC2626]/[0.06] px-4 py-2 text-[12.5px] font-semibold text-[#B91C1C]"
              >
                {error}
              </p>
            ) : null}

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handlePrimary}
                disabled={busy === 'passkey'}
                className={cn(PRIMARY_PILL, 'group')}
              >
                {busy === 'passkey' ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {primaryLabel}
                <span className="ml-1 flex h-10 w-10 items-center justify-center rounded-full bg-[#1A1408]/10 transition-transform group-hover:translate-x-0.5">
                  <ArrowRight className="h-[18px] w-[18px]" strokeWidth={2.5} />
                </span>
              </button>
              <button
                type="button"
                onClick={() => openTour()}
                data-testid="tour-cta-hero"
                className={TOUR_PILL}
              >
                <TourPlayBadge />
                Take the 60-second tour
              </button>
              <Link href="/shop" className={SECONDARY_PILL}>
                Open a shop
              </Link>
            </div>
            <div className="mt-4 flex flex-col items-center gap-1.5">
              <button
                type="button"
                onClick={handleDemo}
                disabled={busy !== null}
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold text-[#57534B] transition-colors hover:text-[#16130F] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC531]/70"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#C2410C]" />
                Try the demo
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <Link
                href="/restore"
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12.5px] font-semibold text-[#57534B] underline decoration-black/20 underline-offset-4 transition-colors hover:text-[#16130F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC531]/70"
              >
                <KeyRound className="h-3.5 w-3.5 text-[#C2410C]" />
                Lost your device? Restore a wallet with your recovery phrase
              </Link>
            </div>

            {/* Fast path: five stops, each opens the judge tour at that step */}
            <div
              data-testid="fast-path"
              aria-label="60-second path through the demo"
              className="mt-5 flex flex-wrap items-center justify-center gap-2"
            >
              <span className="px-1 text-[10.5px] font-extrabold uppercase tracking-[0.16em] text-[#8C867C]">
                60-second path
              </span>
              {FAST_PATH.map((item, i) => (
                <span key={item.stepId} className="inline-flex items-center gap-2">
                  {i > 0 ? (
                    <ArrowRight aria-hidden="true" className="hidden h-3.5 w-3.5 text-[#B8B1A4] sm:block" />
                  ) : null}
                  <button
                    type="button"
                    onClick={() => openTour(item.stepId)}
                    data-testid={`fastpath-${item.stepId}`}
                    className="rounded-full border border-black/[0.08] bg-white/80 px-3 py-1.5 text-[12px] font-bold text-[#3F3B35] shadow-[0_10px_20px_-18px_rgba(70,45,10,0.5)] transition-colors hover:border-black/[0.16] hover:bg-white hover:text-[#16130F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC531]/70"
                  >
                    {item.label}
                  </button>
                </span>
              ))}
              <span className="inline-flex items-center gap-2">
                <ArrowRight aria-hidden="true" className="hidden h-3.5 w-3.5 text-[#B8B1A4] sm:block" />
                <a
                  href="#app-map"
                  data-testid="fastpath-all-screens"
                  className="rounded-full bg-[#16130F] px-3 py-1.5 text-[12px] font-extrabold text-[#F5F0E6] transition-colors hover:bg-[#2A241C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC531]/70"
                >
                  See all {SCREEN_MAP_APP_COUNT} screens ↓
                </a>
              </span>
            </div>
          </div>

          {/* Phone showcase panel */}
          <div className="relative mx-auto mt-10 max-w-[1160px] md:mt-14">
            <div className={cn('relative h-[440px] overflow-hidden rounded-[38px] border border-black/[0.06] bg-[#16130F] md:h-[600px] md:rounded-[46px]', STAGE_SHADOW)}>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(640px_360px_at_50%_0%,rgba(255,197,49,0.26),transparent_72%)]"
              />
              {/* Side phones */}
              <div className="absolute left-[7%] top-14 hidden w-[212px] -rotate-[7deg] lg:block xl:left-[11%]">
                <PhoneFrame className="w-[212px]">
                  <KeysMock />
                </PhoneFrame>
              </div>
              <div className="absolute right-[7%] top-14 hidden w-[212px] rotate-[7deg] lg:block xl:right-[11%]">
                <PhoneFrame className="w-[212px]">
                  <ActivityMock />
                </PhoneFrame>
              </div>
              {/* Center phone */}
              <div className="absolute left-1/2 top-9 w-[236px] -translate-x-1/2 md:top-11 md:w-[258px]">
                <PhoneFrame className="w-full">
                  <HomeMock />
                </PhoneFrame>
              </div>

              {/* Floating chips */}
              <div className="absolute left-3 top-5 z-20 flex items-center gap-2.5 rounded-2xl border border-black/[0.05] bg-white/95 px-3 py-2 shadow-[0_20px_40px_-20px_rgba(0,0,0,0.65)] backdrop-blur md:left-14 md:top-14">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FFC531] text-[15px] leading-none">
                  🦊
                </span>
                <div>
                  <p className="text-[11.5px] font-extrabold leading-tight text-[#16130F]">
                    Sam’s allowance
                  </p>
                  <p className="text-[10px] font-medium leading-tight text-[#57534B]">
                    $30.00 a week, from your dollars
                  </p>
                </div>
              </div>
              <div className="absolute bottom-5 right-3 z-20 flex items-center gap-2.5 rounded-2xl border border-black/[0.05] bg-white/95 px-3 py-2 shadow-[0_20px_40px_-20px_rgba(0,0,0,0.65)] backdrop-blur md:bottom-12 md:right-14">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#BFE84E] text-[15px] leading-none">
                  🏪
                </span>
                <div>
                  <p className="text-[11.5px] font-extrabold leading-tight text-[#16130F]">
                    4 sales at Blos shop
                  </p>
                  <p className="text-[10px] font-medium leading-tight text-[#57534B]">
                    $22.50 today · test-mode preview
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ============================== Screen map: see the whole app ============================== */}
        <section id="app-map" className="relative scroll-mt-24 px-5 py-16 md:py-24">
          <div className="mx-auto max-w-[1240px]">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-[760px]">
                <p className={EYEBROW}>See the whole app</p>
                <h2 className="mt-3 text-[38px] font-semibold leading-[0.98] tracking-[-0.045em] text-[#16130F] sm:text-[48px] md:text-[62px]">
                  Every screen, labelled and one tap away.
                </h2>
                <p className="mt-4 max-w-[640px] text-[15px] leading-relaxed text-[#57534B] md:text-[16px]">
                  {SCREEN_MAP_APP_COUNT} real app screens, the recorded Fiber Testnet film and the
                  roadmap. Tap any card to open it in the seeded demo wallet with no signup and no
                  passkey. Every card carries its own mode label, so a preview never reads as live.
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => openTour()}
                  data-testid="tour-cta-map"
                  className={TOUR_PILL}
                >
                  <TourPlayBadge />
                  Start the 60-second tour
                </button>
              </div>
            </div>

            {/* 60-second route */}
            <div
              data-testid="screen-map-route"
              aria-label="60-second route through the demo"
              className="mt-8 flex flex-wrap items-center gap-2 rounded-[24px] border border-black/[0.06] bg-white/75 p-3 md:p-4"
            >
              <span className="px-1 text-[10.5px] font-extrabold uppercase tracking-[0.16em] text-[#8C867C]">
                60-second route
              </span>
              {FAST_PATH.map((item, i) => {
                const step = TOUR_STEPS.find((s) => s.id === item.stepId);
                return (
                  <button
                    key={item.stepId}
                    type="button"
                    onClick={() => openTour(item.stepId)}
                    data-testid={`screen-map-stop-${item.stepId}`}
                    aria-label={`Open the tour at step ${step?.order ?? i + 1}: ${item.label}`}
                    className="inline-flex items-center gap-2 rounded-full border border-black/[0.08] bg-white px-3.5 py-2 text-[12.5px] font-bold text-[#16130F] transition-colors hover:bg-[#FFF8E6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC531]/70"
                  >
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#16130F] text-[10px] font-extrabold text-[#F5F0E6]">
                      {i + 1}
                    </span>
                    {item.label}
                  </button>
                );
              })}
              <span className="px-1 text-[11.5px] font-semibold text-[#8C867C]">
                or open the tour and let it play for 60 seconds.
              </span>
            </div>

            <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {SCREEN_MAP.map((card) => (
                <ScreenMapCardView key={card.id} card={card} />
              ))}
            </div>

            <p className="mt-6 max-w-[980px] text-[12px] leading-relaxed text-[#8C867C]">
              Mode labels: Interactive Sandbox = the hosted demo, simulated Test Dollars only.
              Local Fiber Testnet (film/recorded) = the recorded run on two local testnet nodes.
              Test preview and Simulated preview = test-mode surfaces that never touch Fiber or
              real money. Roadmap = not built in this build.
            </p>
          </div>
        </section>

        {/* ============================== Keys with limits ============================== */}
        <section id="keys" className="scroll-mt-24 px-5 py-20 md:py-28">
          <div className="mx-auto grid max-w-[1160px] items-center gap-12 md:grid-cols-2 md:gap-16">
            <div>
              <p className={EYEBROW}>Keys with limits</p>
              <h2 className={H2}>
                Give out a key,
                <br />
                not your wallet.
              </h2>
              <p className={BODY}>
                A family allowance, a helper’s till phone or an AI agent: each one spends with its
                own key. You set the limit, and Kivo’s Policy Layer checks every tap before
                anything is sent over Fiber.
              </p>
              <ul className="mt-7 space-y-3">
                <CheckLine>A limit for each day or each week</CheckLine>
                <CheckLine>An end date on every key</CheckLine>
                <CheckLine>Freeze any key with one switch</CheckLine>
              </ul>
            </div>
            <div className="relative">
              <div className={cn('relative mx-auto flex h-[440px] items-start justify-center overflow-hidden rounded-[44px] border border-black/[0.05] bg-white pt-10 md:h-[520px]', STAGE_SHADOW)}>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[radial-gradient(520px_320px_at_50%_0%,rgba(255,106,26,0.16),transparent_72%)]"
                />
                <div className="relative w-[240px] rotate-[-2deg]">
                  <PhoneFrame className="w-full">
                    <KeysMock />
                  </PhoneFrame>
                </div>
                {/* Floating family card */}
                <div
                  aria-hidden="true"
                  className="landing-float-slow absolute bottom-5 left-3 h-[100px] w-[152px] rotate-[10deg] rounded-[18px] bg-gradient-to-br from-[#FFD25A] to-[#FFB020] p-3 shadow-[0_26px_44px_-18px_rgba(120,70,0,0.55)] md:left-[16%]"
                >
                  <div className="flex items-center justify-between">
                    <KeyRound className="h-5 w-5 text-[#1A1408]" strokeWidth={2.4} />
                    <span className="text-[10px] font-extrabold text-[#1A1408]/70">kivo</span>
                  </div>
                  <p className="mt-5 font-mono text-[10px] font-extrabold tracking-[0.16em] text-[#1A1408]/70">
                    •••• •••• 2026
                  </p>
                  <p className="mt-1 text-[8px] font-extrabold uppercase tracking-[0.14em] text-[#1A1408]/60">
                    Family key
                  </p>
                </div>
                <span aria-hidden="true" className="landing-twinkle absolute right-8 top-8 text-[18px] text-[#FF6A1A]">✦</span>
                <span aria-hidden="true" className="landing-twinkle absolute left-8 top-20 text-[12px] text-[#16130F]/35" style={{ animationDelay: '1s' }}>✦</span>
              </div>
            </div>
          </div>
        </section>

        {/* ============================== Pay ============================== */}
        <section id="pay" className="scroll-mt-24 px-5 py-20 md:py-28">
          <div className="mx-auto grid max-w-[1160px] items-center gap-12 md:grid-cols-2 md:gap-16">
            <div className="order-2 md:order-1">
              <div className={cn('relative mx-auto flex h-[440px] items-start justify-center overflow-hidden rounded-[44px] border border-black/[0.05] bg-white pt-10 md:h-[520px]', STAGE_SHADOW)}>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[radial-gradient(520px_320px_at_50%_0%,rgba(191,232,78,0.34),transparent_72%)]"
                />
                <div className="relative w-[240px] rotate-[2deg]">
                  <PhoneFrame className="w-full">
                    <PaidReceiptMock />
                  </PhoneFrame>
                </div>
                <span
                  aria-hidden="true"
                  className="landing-float absolute left-6 top-10 hidden h-12 w-12 items-center justify-center rounded-full border-[3px] border-[#1A1408]/15 bg-[#FFC531] text-[22px] font-extrabold text-[#1A1408] shadow-[0_18px_30px_-18px_rgba(70,45,10,0.5)] md:flex"
                >
                  $
                </span>
                <span
                  aria-hidden="true"
                  className="landing-float absolute bottom-12 right-6 hidden h-11 w-11 items-center justify-center rounded-full border-[3px] border-[#0A241F]/15 bg-[#7CC7BA] text-[17px] font-extrabold text-[#0A241F] shadow-[0_18px_30px_-18px_rgba(70,45,10,0.5)] md:flex"
                  style={{ animationDelay: '1s' }}
                >
                  ₦
                </span>
                <span aria-hidden="true" className="landing-twinkle absolute right-10 top-10 text-[16px] text-[#FF6A1A]">✦</span>
              </div>
            </div>
            <div className="order-1 md:order-2">
              <p className={EYEBROW}>Pay</p>
              <h2 className={H2}>Pay a shop in about a second.</h2>
              <p className={BODY}>
                Tap, scan or share a Kivo Code, and say yes with your passkey. In the 4:15 film, a
                live run on two local Fiber Testnet nodes settles test CKB in about a second with
                a receipt the moment it lands. The hosted demo here runs in Interactive Sandbox,
                where payments settle in the sandbox ledger and are labelled that way.
              </p>
              <ul className="mt-7 space-y-3">
                <CheckLine>Kivo Codes: tap, scan, paste or share a link</CheckLine>
                <CheckLine>Policy checks run on the server before any payment is sent</CheckLine>
                <CheckLine>Live receipts show the real payment hash and measured latency (see the film)</CheckLine>
                <CheckLine>Every live payment settles to the single configured recipient node; the payee is a policy label</CheckLine>
              </ul>
            </div>
          </div>
        </section>

        {/* ============================== Film ============================== */}
        <section id="film" className="scroll-mt-24 px-5 py-10 md:py-16">
          <div className={cn('relative mx-auto max-w-[1160px] overflow-hidden rounded-[40px] border border-white/[0.06] bg-[#12100D] text-[#F5F0E6]', STAGE_SHADOW)}>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -left-24 -top-24 h-[360px] w-[360px] rounded-full bg-[#FFC531]/20 blur-[110px]"
            />
            <div className="relative grid gap-8 p-6 md:grid-cols-[1.05fr_0.95fr] md:items-center md:p-10">
              <a
                href={FILM_URL}
                target="_blank"
                rel="noreferrer"
                className="group relative block overflow-hidden rounded-[28px] border border-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC531]/70"
                aria-label="Play the 4:15 Kivo demo film on GitHub Releases"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/demo-poster.webp"
                  alt="Kivo demo film poster: Give out a key, not your wallet."
                  width={1920}
                  height={1080}
                  loading="lazy"
                  className="h-auto w-full"
                />
                <span className="absolute inset-0 flex items-center justify-center bg-black/15 transition-colors group-hover:bg-black/25">
                  <span className="inline-flex items-center gap-2 rounded-full bg-[#FFC531] px-5 py-3 text-[14px] font-extrabold text-[#1A1408] shadow-[0_18px_40px_-16px_rgba(0,0,0,0.8)]">
                    <span aria-hidden="true">▶</span>
                    Play the 4:15 film
                  </span>
                </span>
              </a>
              <div>
                <p className="text-[11.5px] font-extrabold uppercase tracking-[0.16em] text-[#FFC531]">
                  The live run · 4:15 film
                </p>
                <h2 className="mt-3 text-[34px] font-semibold leading-[1] tracking-[-0.04em] sm:text-[40px] md:text-[44px]">
                  See the live two-node Fiber Testnet run.
                </h2>
                <p className="mt-4 text-[14.5px] leading-relaxed text-[#C9C1B3]">
                  The film shows Kivo running locally against two fnn v0.10.1 CKB testnet nodes. A
                  $1.50 allowance spend settles in 205 ms with a $0.00 measured routing fee and a
                  real payment hash, and a $12.00 attempt is refused before dispatch. The hosted
                  demo on this page stays in Interactive Sandbox.
                </p>
                <ul className="mt-5 space-y-2 text-[13px] leading-relaxed text-[#E6DFD2]">
                  <li>Recorded payment hash 0xb3ff…eea3e on a 500 CKB ChannelReady testnet channel</li>
                  <li>Every live payment settles to the single configured recipient node</li>
                  <li>Hosted demo: Interactive Sandbox only. Test Dollars, no real money</li>
                </ul>
                <div className="mt-6 flex flex-wrap gap-3">
                  <a
                    href={FILM_URL}
                    target="_blank"
                    rel="noreferrer"
                    className={cn(PRIMARY_PILL, 'h-[48px] text-[14px]')}
                  >
                    Watch the film
                    <span className="ml-1 flex h-9 w-9 items-center justify-center rounded-full bg-[#1A1408]/10">
                      <ArrowUpRight className="h-4 w-4" strokeWidth={2.5} />
                    </span>
                  </a>
                  <a
                    href={FILM_RELEASE_URL}
                    target="_blank"
                    rel="noreferrer"
                    className={cn(SECONDARY_PILL, 'h-[48px] border border-white/15 bg-white/[0.06] px-6 text-[13.5px] text-[#F5F0E6] hover:bg-white/[0.12]')}
                  >
                    Film + captions
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ============================== Get to know Kivo (carousel) ============================== */}
        <section id="more" className="scroll-mt-24 py-20 md:py-28">
          <div className="mx-auto max-w-[1240px] px-5 md:px-8">
            <p className={EYEBROW}>Get to know Kivo</p>
            <h2 className="mt-3 max-w-[840px] text-[38px] font-semibold leading-[1] tracking-[-0.045em] text-[#16130F] sm:text-[48px] md:text-[64px]">
              One wallet. Every way you move money.
            </h2>
          </div>

          <div
            ref={carouselRef}
            onScroll={updateCarousel}
            className="no-scrollbar mt-10 flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-smooth px-5 pb-4 md:mt-12 md:px-[max(32px,calc((100vw-1160px)/2))]"
          >
            {CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <article
                  key={card.label}
                  className={cn(
                    'relative flex h-[540px] w-[85vw] max-w-[370px] shrink-0 snap-start flex-col overflow-hidden rounded-[36px] p-7 md:h-[580px] md:w-[380px]',
                    card.bg,
                  )}
                >
                  <div className="flex items-center gap-2 text-[12.5px] font-bold opacity-75">
                    <Icon className="h-4 w-4" /> {card.label}
                  </div>
                  <h3 className="mt-3 max-w-[280px] text-[27px] font-extrabold leading-[1.02] tracking-[-0.035em] md:text-[30px]">
                    {card.title}
                  </h3>
                  {card.note ? (
                    <span className="mt-2.5 inline-flex w-fit rounded-full bg-black/[0.10] px-2.5 py-1 text-[10.5px] font-extrabold">
                      {card.note}
                    </span>
                  ) : null}
                  <div aria-hidden="true" className="relative mt-auto flex justify-center pt-6">
                    <div className="w-[212px] translate-y-8 rounded-t-[30px] border-[6px] border-b-0 border-[#0B0A08] bg-[#0B0A08] shadow-[0_24px_44px_-22px_rgba(70,45,10,0.55)]">
                      <div className="overflow-hidden rounded-t-[24px] bg-[#F6F2EA] text-[#16130F]">
                        {card.mock}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="mx-auto mt-2 flex max-w-[1240px] items-center justify-between gap-4 px-5 md:px-8">
            <div className="h-[3px] w-full max-w-[300px] overflow-hidden rounded-full bg-black/[0.08]">
              <div
                className="h-full rounded-full bg-[#16130F] transition-[width] duration-300"
                style={{ width: `${carouselPct}%` }}
              />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                aria-label="Previous features"
                onClick={() => scrollCarousel(-1)}
                disabled={carouselEdges.start}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-black/[0.08] bg-white text-[#16130F] shadow-[0_10px_22px_-16px_rgba(70,45,10,0.4)] transition-colors hover:bg-[#FFC531] disabled:opacity-35 disabled:hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC531]/70"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Next features"
                onClick={() => scrollCarousel(1)}
                disabled={carouselEdges.end}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-black/[0.08] bg-white text-[#16130F] shadow-[0_10px_22px_-16px_rgba(70,45,10,0.4)] transition-colors hover:bg-[#FFC531] disabled:opacity-35 disabled:hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC531]/70"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>

        {/* ============================== Details / currency ============================== */}
        <section id="details" className="scroll-mt-24 px-5 py-20 text-center md:py-28">
          <div className="mx-auto max-w-[1040px]">
            <p className={EYEBROW}>Yours to read</p>
            <h2 className="mx-auto mt-3 max-w-[820px] text-[36px] font-semibold leading-[1] tracking-[-0.045em] text-[#16130F] sm:text-[46px] md:text-[60px]">
              Dollars, shown in your own money.
            </h2>
            <p className="mx-auto mt-5 max-w-[600px] text-[15px] leading-relaxed text-[#57534B] md:text-[16px]">
              Your balance lives in dollars and only the owner can withdraw it. Pick the currency
              you think in, and every balance, price and receipt shows in it.
            </p>

            <div
              className="mt-7 inline-flex rounded-full border border-black/[0.07] bg-white p-1 shadow-[0_14px_30px_-22px_rgba(70,45,10,0.4)]"
              role="tablist"
              aria-label="Details"
            >
              <button
                type="button"
                role="tab"
                aria-selected={detailTab === 'show'}
                onClick={() => setDetailTab('show')}
                className={cn(
                  'rounded-full px-5 py-2.5 text-[13px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC531]/70',
                  detailTab === 'show'
                    ? 'bg-[#16130F] text-[#F5F0E6]'
                    : 'text-[#57534B] hover:text-[#16130F]',
                )}
              >
                Show it in
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={detailTab === 'settle'}
                onClick={() => setDetailTab('settle')}
                className={cn(
                  'rounded-full px-5 py-2.5 text-[13px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC531]/70',
                  detailTab === 'settle'
                    ? 'bg-[#16130F] text-[#F5F0E6]'
                    : 'text-[#57534B] hover:text-[#16130F]',
                )}
              >
                How it settles
              </button>
            </div>

            <div className="mt-7 grid gap-3 text-left sm:grid-cols-2 lg:grid-cols-3">
              {(detailTab === 'show' ? CURRENCY_TILES : SETTLE_TILES).map((tile) => (
                <div
                  key={tile.title}
                  className="flex items-center gap-3.5 rounded-[22px] border border-black/[0.05] bg-white px-5 py-4 shadow-[0_14px_30px_-24px_rgba(70,45,10,0.4)]"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FFC531] text-[12px] font-extrabold text-[#1A1408]">
                    {tile.badge}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[14.5px] font-bold text-[#16130F]">
                      {tile.title}
                    </span>
                    <span className="mt-0.5 block text-[12px] leading-snug text-[#57534B]">
                      {tile.sub}
                    </span>
                  </span>
                </div>
              ))}
            </div>

            <p className="mt-6 text-[12px] text-[#8C867C]">
              Shown at Kivo’s reference rates. Payments always settle in Test Dollars.
            </p>
          </div>
        </section>

        {/* ============================== Security ============================== */}
        <section id="security" className="scroll-mt-24 px-5 py-20 md:py-28">
          <div className="mx-auto grid max-w-[1160px] items-center gap-12 md:grid-cols-[0.86fr_1.14fr] md:gap-16">
            <div className={cn('relative flex h-[380px] items-center justify-center overflow-hidden rounded-[44px] border border-black/[0.05] bg-white md:h-[520px]', STAGE_SHADOW)}>
              <div aria-hidden="true" className="absolute h-[280px] w-[280px] rounded-full border border-dashed border-black/[0.10] md:h-[400px] md:w-[400px]" />
              <div aria-hidden="true" className="absolute h-[200px] w-[200px] rounded-full border border-dashed border-black/[0.10] md:h-[280px] md:w-[280px]" />
              <div
                aria-hidden="true"
                className="landing-float-slow relative flex h-[128px] w-[128px] items-center justify-center rounded-full bg-gradient-to-br from-[#FFE08A] via-[#FFC531] to-[#FF9F2E] text-[64px] leading-none shadow-[0_34px_60px_-24px_rgba(200,120,0,0.6)] md:h-[156px] md:w-[156px] md:text-[80px]"
              >
                🦊
              </div>
              <span aria-hidden="true" className="landing-float absolute left-[22%] top-[24%] flex h-10 w-10 items-center justify-center rounded-full bg-[#7CC7BA] text-[18px] leading-none text-[#0A241F] shadow-[0_16px_28px_-16px_rgba(70,45,10,0.45)]">🔑</span>
              <span aria-hidden="true" className="landing-float absolute bottom-[24%] right-[20%] flex h-10 w-10 items-center justify-center rounded-full bg-[#BFE84E] text-[18px] leading-none text-[#17320A] shadow-[0_16px_28px_-16px_rgba(70,45,10,0.45)]" style={{ animationDelay: '1.2s' }}>🪙</span>
              <span aria-hidden="true" className="landing-twinkle absolute right-[28%] top-[22%] text-[18px] text-[#FF6A1A]">✦</span>
              <span aria-hidden="true" className="landing-twinkle absolute bottom-[22%] left-[24%] text-[14px] text-[#16130F]/35" style={{ animationDelay: '0.8s' }}>✦</span>
            </div>
            <div>
              <p className={EYEBROW}>Security</p>
              <h2 className={H2}>Your device, your passkey, your rules.</h2>
              <p className={BODY}>
                Face ID, Touch ID or Windows Hello unlocks the wallet on your device, and a 12-word
                phrase with an encrypted backup brings it back on a new phone. Threat model for
                this build: the hosted demo is sandbox only, policy state lives in an opaque
                server-side session, and production custody with client-side signing is still
                roadmap.
              </p>
              <div className="mt-8 grid gap-x-8 gap-y-6 sm:grid-cols-2">
                {SECURITY_POINTS.map((point) => (
                  <div key={point.title} className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#FFC531] text-[#1A1408]">
                      <Check className="h-3.5 w-3.5" strokeWidth={3} />
                    </span>
                    <div>
                      <p className="text-[14.5px] font-bold text-[#16130F]">{point.title}</p>
                      <p className="mt-1 text-[12.5px] leading-relaxed text-[#57534B]">
                        {point.text}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ============================== Kivo for shops ============================== */}
        <section id="business" className="scroll-mt-24 px-5 py-10 md:py-16">
          <div className={cn('relative mx-auto max-w-[1240px] overflow-hidden rounded-[44px] border border-black/[0.05] bg-white px-6 py-12 md:px-16 md:py-20', STAGE_SHADOW)}>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-24 -top-24 h-[420px] w-[420px] rounded-full bg-[#FFC531]/40 blur-[110px]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-32 -left-24 h-[360px] w-[360px] rounded-full bg-[#BFE84E]/30 blur-[110px]"
            />
            <div className="relative flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-[580px]">
                <p className={EYEBROW}>Kivo for shops</p>
                <h2 className="mt-3 text-[38px] font-semibold leading-[0.98] tracking-[-0.045em] text-[#16130F] sm:text-[48px] md:text-[64px]">
                  Your phone is the till.
                </h2>
                <p className="mt-4 max-w-[520px] text-[15px] leading-relaxed text-[#57534B]">
                  Customers pay by Kivo Code or a stall link. Sales land in one shop balance, and
                  the owner withdraws to their Kivo wallet anytime. A test-mode preview today:
                  shop, stall and till move Test Dollars in the local ledger and never call the
                  Fiber pay route.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link href="/shop" className={cn(PRIMARY_PILL, 'group')}>
                  Open a shop
                  <span className="ml-1 flex h-10 w-10 items-center justify-center rounded-full bg-[#1A1408]/10 transition-transform group-hover:translate-x-0.5">
                    <ArrowRight className="h-[18px] w-[18px]" strokeWidth={2.5} />
                  </span>
                </Link>
                <a href="#shop-steps" className={cn(SECONDARY_PILL, 'px-6')}>
                  See how the till works
                </a>
              </div>
            </div>

            <div id="shop-steps" className="relative mt-12 grid scroll-mt-28 gap-4 md:grid-cols-3">
              {STEPS.map((step) => (
                <div
                  key={step.n}
                  className="flex flex-col rounded-[30px] border border-black/[0.05] bg-[#F8F5EF] px-5 pt-6 md:px-6"
                >
                  <p className="text-[11px] font-bold tracking-[0.12em] text-[#8C867C]">{step.n}</p>
                  <h3 className="mt-1 text-[18px] font-bold text-[#16130F] md:text-[20px]">
                    {step.title}
                  </h3>
                  <div className="relative mt-6 flex h-[330px] justify-center overflow-hidden">
                    <PhoneFrame className="w-[214px]">{step.mock}</PhoneFrame>
                  </div>
                </div>
              ))}
            </div>

            <div className="relative mt-12 grid gap-8 border-t border-black/[0.07] pt-10 sm:grid-cols-2 lg:grid-cols-4">
              {SHOP_FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <div key={feature.title}>
                    <Icon className="h-[18px] w-[18px] text-[#C2410C]" />
                    <p className="mt-3 text-[14.5px] font-bold text-[#16130F]">{feature.title}</p>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-[#57534B]">
                      {feature.text}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ============================== Developers ============================== */}
        <section id="developers" className="scroll-mt-24 px-5 py-20 md:py-28">
          <div className="mx-auto grid max-w-[1160px] items-center gap-12 md:grid-cols-2 md:gap-16">
            <div>
              <p className={EYEBROW}>For developers</p>
              <h2 className={H2}>One POST to pay. A real hash back.</h2>
              <p className={BODY}>
                Kivo’s payment route runs the server Policy Layer first, then opens a Fiber invoice
                and sends the payment. The request carries intent only: limits, freeze, allowlist
                and spent totals come from the sealed wallet session. In live mode it returns the
                real payment hash, fee and measured latency; the hosted sandbox returns
                &ldquo;mode&rdquo;: &ldquo;sandbox&rdquo;. API keys, webhooks and machine payments are on the roadmap.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <a
                  href="https://github.com/kaelah971/kivo#routes--api"
                  target="_blank"
                  rel="noreferrer"
                  className={cn(PRIMARY_PILL, 'group')}
                >
                  Read the docs
                  <span className="ml-1 flex h-10 w-10 items-center justify-center rounded-full bg-[#1A1408]/10 transition-transform group-hover:translate-x-0.5">
                    <ArrowUpRight className="h-[18px] w-[18px]" strokeWidth={2.5} />
                  </span>
                </a>
                <a
                  href="https://github.com/kaelah971/kivo"
                  target="_blank"
                  rel="noreferrer"
                  className={cn(SECONDARY_PILL, 'px-6')}
                >
                  View on GitHub
                </a>
              </div>
            </div>

            <div className="rounded-[28px] border border-white/[0.08] bg-[#12100D] p-2 shadow-[0_40px_80px_-44px_rgba(70,45,10,0.65)]">
              <div
                className="flex items-center gap-1 border-b border-white/[0.06] px-1.5 py-2"
                role="tablist"
                aria-label="API examples"
              >
                {CODE_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={codeTab === tab.id}
                    onClick={() => setCodeTab(tab.id)}
                    className={cn(
                      'rounded-full px-4 py-1.5 text-[12.5px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC531]/70',
                      codeTab === tab.id
                        ? 'bg-[#2A241C] text-[#F5F0E6]'
                        : 'text-[#A8A093] hover:text-white',
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <pre className="max-h-[380px] overflow-auto px-4 pb-5 pt-4 font-mono text-[11px] leading-[1.8] text-[#D6CEBF] md:text-[12px]">
                <code>{activeCode.code}</code>
              </pre>
            </div>
          </div>
        </section>

        {/* ============================== Help / FAQ ============================== */}
        <section id="faq" className="scroll-mt-24 px-5 py-20 md:py-28">
          <div className="mx-auto grid max-w-[1160px] gap-12 md:grid-cols-[0.78fr_1.22fr] md:gap-16">
            <div>
              <p className={EYEBROW}>Help</p>
              <h2 className={H2}>
                Questions,
                <br />
                answered.
              </h2>
              <button
                type="button"
                onClick={handlePrimary}
                className="mt-7 flex w-full max-w-[340px] items-center gap-3.5 rounded-[26px] border border-black/[0.05] bg-white p-4 text-left shadow-[0_20px_44px_-32px_rgba(70,45,10,0.45)] transition-colors hover:bg-[#FBF8F3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC531]/70"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#FFC531] text-[22px] leading-none">
                  🪙
                </span>
                <span>
                  <span className="block text-[13.5px] font-bold text-[#16130F]">
                    The quickest answer
                  </span>
                  <span className="mt-0.5 block text-[12px] font-semibold text-[#57534B] underline decoration-[#FFC531] decoration-2 underline-offset-[3px]">
                    {hasPasskey ? 'Open the wallet' : 'Create a wallet'} and try it.
                  </span>
                </span>
              </button>
            </div>

            <div className="border-t border-black/[0.09]">
              {FAQS.map((item, index) => {
                const open = openFaq === index;
                return (
                  <div key={item.q} className="border-b border-black/[0.09]">
                    <button
                      type="button"
                      aria-expanded={open}
                      aria-controls={`faq-answer-${index}`}
                      onClick={() => setOpenFaq(open ? -1 : index)}
                      className="group flex w-full items-center justify-between gap-4 py-5 text-left focus-visible:outline-none"
                    >
                      <span className="text-[16px] font-semibold text-[#16130F] md:text-[18px]">
                        {item.q}
                      </span>
                      <span
                        className={cn(
                          'flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors',
                          open
                            ? 'bg-[#16130F] text-[#F5F0E6]'
                            : 'bg-black/[0.05] text-[#16130F] group-hover:bg-black/[0.09]',
                        )}
                      >
                        {open ? <X className="h-4 w-4" /> : <PlusIcon />}
                      </span>
                    </button>
                    {open ? (
                      <p
                        id={`faq-answer-${index}`}
                        className="max-w-[560px] pb-6 pr-6 text-[14px] leading-relaxed text-[#57534B]"
                      >
                        {item.a}
                      </p>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ============================== Get started ============================== */}
        <section id="start" className="relative scroll-mt-24 overflow-hidden px-5 py-20 text-center md:py-28">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[620px] max-w-[110vw] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#FFC531]/25 blur-[110px]"
          />
          <div className="relative mx-auto max-w-[920px]">
            <h2 className="text-[46px] font-semibold leading-[0.95] tracking-[-0.05em] sm:text-[64px] md:text-[92px]">
              <span className="block text-[#8C867C]">Get started.</span>
              <span className="mt-1 flex items-center justify-center gap-2.5 text-[#16130F] md:gap-4">
                Open
                <span
                  aria-hidden="true"
                  className="landing-float inline-flex h-[0.84em] w-[0.84em] items-center justify-center rounded-full bg-gradient-to-br from-[#FFE08A] to-[#FFB629] text-[0.6em] leading-none shadow-[0_18px_34px_-14px_rgba(200,120,0,0.6)]"
                >
                  🦊
                </span>
                Kivo.
              </span>
            </h2>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row sm:flex-wrap sm:items-start">
              <button
                type="button"
                onClick={handlePrimary}
                disabled={busy === 'passkey'}
                className="inline-flex w-full max-w-[300px] items-center gap-3 rounded-[22px] bg-[#FFC531] py-2.5 pl-4 pr-3 text-left text-[#1A1408] shadow-[0_18px_40px_-16px_rgba(240,169,10,0.8)] transition-all hover:bg-[#FFD25A] active:scale-[0.98] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC531]/70 sm:w-auto sm:max-w-none sm:rounded-full"
              >
                <Globe2 className="h-5 w-5 shrink-0" />
                <span className="flex-1">
                  <span className="block text-[10.5px] font-semibold opacity-70">
                    No download
                  </span>
                  <span className="block text-[14px] font-extrabold leading-tight">
                    Open Kivo on the web
                  </span>
                </span>
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1A1408]/10">
                  <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
                </span>
              </button>
              <Link
                href="/shop"
                className="inline-flex w-full max-w-[300px] items-center gap-3 rounded-[22px] bg-[#16130F] py-2.5 pl-4 pr-5 text-left text-[#F5F0E6] transition-colors hover:bg-[#2A241C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16130F]/40 sm:w-auto sm:max-w-none sm:rounded-full"
              >
                <Store className="h-5 w-5 shrink-0 text-[#FFC531]" />
                <span className="flex-1">
                  <span className="block text-[10.5px] font-semibold text-[#B5AD9F]">
                    Free to start
                  </span>
                  <span className="block text-[14px] font-extrabold leading-tight">Open a shop</span>
                </span>
              </Link>
              <button
                type="button"
                onClick={() => openTour()}
                data-testid="tour-cta-start"
                className="inline-flex w-full max-w-[300px] items-center gap-3 rounded-[22px] border border-black/[0.10] bg-white py-2.5 pl-4 pr-5 text-left text-[#16130F] shadow-[0_16px_34px_-22px_rgba(70,45,10,0.5)] transition-colors hover:bg-[#FFF8E6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC531]/70 sm:w-auto sm:max-w-none sm:rounded-full"
              >
                <Play className="h-5 w-5 shrink-0 fill-[#C2410C] text-[#C2410C]" aria-hidden="true" />
                <span className="flex-1">
                  <span className="block text-[10.5px] font-semibold text-[#8C867C]">
                    No signup, no passkey
                  </span>
                  <span className="block text-[14px] font-extrabold leading-tight">
                    Take the 60-second tour
                  </span>
                </span>
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* ============================== Footer ============================== */}
      <footer className="px-4 pb-4 md:px-8 md:pb-8">
        <div className="mx-auto max-w-[1240px] rounded-[40px] border border-white/[0.06] bg-[#12100D] px-6 pb-8 pt-12 md:px-12 md:pt-14">
          <div className="grid gap-10 lg:grid-cols-[1.35fr_repeat(4,1fr)]">
            <div className="max-w-[280px]">
              <a
                href="#top"
                className="inline-flex items-center gap-2.5 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC531]/70"
              >
                <KivoMark className="h-8 w-8" />
                <span className="text-[22px] font-extrabold tracking-[-0.04em] text-[#F5F0E6]">
                  kivo
                </span>
              </a>
              <p className="mt-4 text-[12.5px] leading-relaxed text-[#9A9385]">
                Your family’s money, your rules. A wallet that opens with a passkey, with a limit
                on every key that spends and a shop inside it.
              </p>
            </div>
            {FOOTER_COLS.map((col) => (
              <div key={col.title}>
                <p className="text-[11.5px] font-semibold text-[#8C8578]">{col.title}</p>
                <ul className="mt-3 space-y-2.5">
                  {col.links.map((link) => (
                    <li key={link.label}>
                      <a
                        href={link.href}
                        target={link.external ? '_blank' : undefined}
                        rel={link.external ? 'noreferrer' : undefined}
                        className="text-[13px] font-semibold text-[#F5F0E6] transition-colors hover:text-[#FFC531]"
                      >
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="mt-12 flex flex-col gap-2 border-t border-white/[0.08] pt-6 text-[11.5px] text-[#8C8578] sm:flex-row sm:items-center sm:justify-between">
            <p>© 2026 Kivo</p>
            <p>Built on Nervos CKB · Fiber Network testnet{fiberMode === 'live' ? ' · live' : ''}</p>
          </div>
          <p className="mt-3 max-w-[920px] text-[11px] leading-relaxed text-[#6F695D]">
            Kivo is a hackathon prototype on Fiber testnet, not a bank. Test Dollars are demo USD
            units with no real value. Kivo Shop, the stall, Savings, the Dollar Card, cash out and
            the cross-border FX/payout preview are clearly-labelled test-mode previews or roadmap,
            and FX or payout is not live. Live Fiber settlement runs on two local testnet nodes,
            and every live-mode payment settles to the single configured recipient node: the
            payee is a policy label, not a routed destination. Multi-payee routing is roadmap. The
            hosted link runs in Interactive Sandbox. Testnet is the hackathon’s expected
            environment.
          </p>
        </div>
      </footer>

      {/* Guided 10-step, 60-second judge tour (also opened by /?tour=1[&step=<id>]) */}
      <JudgeTour
        key={tour.nonce}
        open={tour.open}
        initialStepId={tour.stepId}
        onClose={closeTour}
        onStepChange={handleTourStepChange}
      />
    </div>
  );
}
