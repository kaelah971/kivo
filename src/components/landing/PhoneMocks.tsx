'use client';

import type { ReactNode } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowRight,
  ArrowUpFromLine,
  Check,
  Fingerprint,
  Plus,
  QrCode,
  Send,
} from 'lucide-react';

/**
 * Decorative phone mockups for the landing page. They are handcrafted HTML
 * previews of the real light Kivo app (not screenshots), marked aria-hidden
 * so they never add buttons or fake form controls to the accessibility tree.
 */
export function PhoneFrame({
  children,
  className = 'w-[230px]',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={`relative select-none overflow-hidden rounded-[38px] border border-white/10 bg-[#080706] p-[7px] shadow-[0_46px_90px_-34px_rgba(0,0,0,0.95)] ${className}`}
    >
      <div className="relative overflow-hidden rounded-[31px] bg-[#F6F2EA] text-[#16130F]">
        <div className="pointer-events-none absolute left-1/2 top-[8px] z-10 h-[13px] w-[62px] -translate-x-1/2 rounded-full bg-[#0B0A08]" />
        {children}
      </div>
    </div>
  );
}

function TinyBar({ pct, color = '#FF6A1A' }: { pct: number; color?: string }) {
  return (
    <div className="h-[3px] w-full overflow-hidden rounded-full bg-black/[0.08]">
      <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: color }} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Home                                                                */
/* ------------------------------------------------------------------ */

export function HomeMock() {
  return (
    <div className="px-3 pb-4 pt-8">
      <div className="flex items-center justify-between gap-1">
        <div className="flex items-center gap-1.5">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#FFC531] text-[13px] leading-none">
            🦊
          </span>
          <div>
            <p className="text-[6.5px] font-bold leading-none text-[#8C867C]">Friday, December 18</p>
            <p className="mt-0.5 text-[10px] font-extrabold leading-none">Hi, Amara</p>
          </div>
        </div>
        <span className="rounded-full bg-white px-1.5 py-0.5 text-[7px] font-extrabold shadow-[0_2px_6px_rgba(70,45,10,0.12)]">
          $ USD
        </span>
      </div>

      <p className="mt-3 text-[6.5px] font-extrabold uppercase tracking-[0.14em] text-[#8C867C]">
        Available balance
      </p>
      <p className="mt-0.5 flex items-baseline font-extrabold leading-[0.85] tracking-[-0.05em]">
        <span className="text-[31px]">$65</span>
        <span className="text-[15px]">.00</span>
      </p>
      <p className="mt-1.5 inline-flex rounded-full bg-white px-2 py-[3px] text-[7px] font-semibold text-[#57534B] shadow-[0_3px_8px_rgba(70,45,10,0.08)]">
        <span className="font-extrabold text-[#16130F]">$65.00 Test Dollars</span>
        <span className="mx-1 text-[#8C867C]">·</span>Fiber Channel
      </p>

      <div className="mt-2.5 grid grid-cols-4 gap-1">
        <div className="flex flex-col items-center gap-0.5">
          <span className="flex h-[22px] w-full items-center justify-center rounded-full bg-[#FF6A1A] text-white">
            <Plus className="h-3 w-3" strokeWidth={3} />
          </span>
          <span className="text-[6px] font-extrabold text-[#16130F]">Add money</span>
        </div>
        <div className="flex flex-col items-center gap-0.5">
          <span className="flex h-[22px] w-full items-center justify-center rounded-full bg-white text-[#16130F] shadow-[0_3px_8px_rgba(70,45,10,0.1)]">
            <Send className="h-2.5 w-2.5" strokeWidth={2.5} />
          </span>
          <span className="text-[6px] font-extrabold text-[#57534B]">Send</span>
        </div>
        <div className="flex flex-col items-center gap-0.5">
          <span className="flex h-[22px] w-full items-center justify-center rounded-full bg-white text-[#16130F] shadow-[0_3px_8px_rgba(70,45,10,0.1)]">
            <QrCode className="h-2.5 w-2.5" strokeWidth={2.5} />
          </span>
          <span className="text-[6px] font-extrabold text-[#57534B]">Receive</span>
        </div>
        <div className="flex flex-col items-center gap-0.5">
          <span className="flex h-[22px] w-full items-center justify-center rounded-full bg-white text-[#16130F] shadow-[0_3px_8px_rgba(70,45,10,0.1)]">
            <ArrowUpFromLine className="h-2.5 w-2.5" strokeWidth={2.5} />
          </span>
          <span className="text-[6px] font-extrabold text-[#57534B]">Cash out</span>
        </div>
      </div>

      <div
        className="relative mt-3 overflow-hidden rounded-[16px] bg-[#FF6A1A] p-2.5 text-white"
        style={{
          backgroundImage: 'radial-gradient(rgba(255,255,255,0.22) 1.2px, transparent 1.3px)',
          backgroundSize: '8px 8px',
        }}
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[6px] font-extrabold uppercase tracking-[0.13em] text-white/85">
              Savings · test yield
            </p>
            <p className="text-[11px] font-extrabold leading-tight tracking-[-0.02em]">
              Saved for later
            </p>
          </div>
          <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-white/25 text-[17px] leading-none">
            🐷
          </span>
        </div>
        <p className="mt-1.5 text-[21px] font-extrabold leading-none tracking-[-0.04em]">
          $5.00 <span className="text-[7px] font-bold tracking-normal text-white/85">saved in Test Dollars</span>
        </p>
        <div className="mt-2 flex h-6 items-center rounded-full bg-white/25 px-1">
          <span className="flex h-[18px] w-[18px] items-center justify-center rounded-full bg-white text-[9px] leading-none">
            🪙
          </span>
          <span className="flex-1 text-center text-[7px] font-extrabold">Slide to save $5</span>
        </div>
      </div>

      <div className="mt-2 flex items-center gap-2 rounded-[16px] bg-[#BFE84E] p-2.5 text-[#17320A]">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-white/70 text-[17px] leading-none">
          🔑
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[6px] font-extrabold uppercase tracking-[0.12em] text-[#17320A]/60">
            Active allowances
          </p>
          <p className="text-[10px] font-extrabold leading-tight">Sam</p>
          <p className="truncate text-[6.5px] font-bold text-[#17320A]/75">
            $28.50 left this weekly · $10.00 max / tap
          </p>
        </div>
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#17320A] text-white">
          <ArrowRight className="h-2.5 w-2.5" strokeWidth={3} />
        </span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Keys                                                                */
/* ------------------------------------------------------------------ */

export function KeysMock() {
  return (
    <div className="px-3 pb-4 pt-8">
      <p className="text-[6.5px] font-extrabold uppercase tracking-[0.14em] text-[#8C867C]">Keys</p>
      <p className="text-[15px] font-extrabold leading-tight tracking-[-0.02em]">Your keys</p>

      <div className="mt-2 grid grid-cols-2 gap-1.5">
        <div className="rounded-[14px] bg-[#16130F] p-2 text-white">
          <p className="text-[7px] font-extrabold">+ New agent key</p>
          <p className="mt-0.5 text-[6px] leading-snug text-white/60">For Claude or any AI agent</p>
        </div>
        <div className="rounded-[14px] bg-[#FF6A1A] p-2 text-[#1F0F02]">
          <p className="text-[7px] font-extrabold">Give an allowance</p>
          <p className="mt-0.5 text-[6px] leading-snug text-[#1F0F02]/70">A weekly limit for someone</p>
        </div>
      </div>

      <p className="mt-2.5 text-[6.5px] font-extrabold uppercase tracking-[0.12em] text-[#8C867C]">
        Your keys
      </p>

      <div className="mt-1.5 flex items-center gap-2 rounded-[12px] border border-black/[0.05] bg-white px-2 py-1.5">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#16130F] text-white">
          <Fingerprint className="h-3 w-3" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[8px] font-extrabold leading-tight">Your passkey</p>
          <p className="text-[6px] text-[#8C867C]">Full access. Only you hold it.</p>
        </div>
        <span className="rounded-full border border-black/10 px-1.5 py-px text-[6px] font-extrabold text-[#57534B]">
          You
        </span>
      </div>

      <div className="mt-1.5 rounded-[12px] border border-black/[0.05] bg-white px-2 py-1.5">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#FFC531] text-[7.5px] font-extrabold">
            S
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[8px] font-extrabold leading-tight">Sam</p>
            <p className="text-[6px] text-[#8C867C]">$28.50 left this week · ends Dec 31</p>
          </div>
          <div className="text-right">
            <p className="text-[8px] font-extrabold leading-tight">$30.00</p>
            <p className="text-[6px] text-[#8C867C]">a week</p>
          </div>
        </div>
        <div className="mt-1.5">
          <TinyBar pct={5} />
        </div>
      </div>

      <div className="mt-1.5 rounded-[12px] border border-black/[0.05] bg-white px-2 py-1.5">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#BFE84E] text-[9px] font-extrabold">
            ✳
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[8px] font-extrabold leading-tight">Claude</p>
            <p className="text-[6px] text-[#8C867C]">$20.00 left today · ends Dec 13</p>
          </div>
          <div className="text-right">
            <p className="text-[8px] font-extrabold leading-tight">$20.00</p>
            <p className="text-[6px] text-[#8C867C]">a day</p>
          </div>
        </div>
        <div className="mt-1.5">
          <TinyBar pct={4} color="#7AB800" />
        </div>
      </div>

      <p className="mt-2 text-center text-[6px] font-semibold text-[#8C867C]">
        Policy checks run before every Fiber payment
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Activity                                                            */
/* ------------------------------------------------------------------ */

export function ActivityMock() {
  return (
    <div className="px-3 pb-4 pt-8">
      <p className="text-[6.5px] font-extrabold uppercase tracking-[0.14em] text-[#8C867C]">
        Activity
      </p>
      <p className="text-[15px] font-extrabold leading-tight tracking-[-0.02em]">This month</p>

      <div className="mt-2 rounded-[14px] bg-white p-2.5 shadow-[0_4px_12px_rgba(70,45,10,0.06)]">
        <div className="flex items-center justify-between">
          <p className="text-[6.5px] font-extrabold uppercase tracking-[0.12em] text-[#8C867C]">
            December net
          </p>
          <span className="rounded-full bg-black/[0.04] px-1.5 py-0.5 text-[6px] font-extrabold text-[#57534B]">
            Test Dollars
          </span>
        </div>
        <p className="mt-1 text-[22px] font-extrabold leading-none tracking-[-0.04em]">+$44.50</p>
        <div className="mt-2.5 flex h-9 items-end gap-1">
          {[18, 24, 12, 30, 16, 22, 34].map((h, i) => (
            <span
              key={i}
              className={`flex-1 rounded-[3px] ${i === 6 ? 'bg-[#FF6A1A]' : 'bg-black/[0.08]'}`}
              style={{ height: `${h}px` }}
            />
          ))}
        </div>
      </div>

      <div className="mt-2 flex gap-1">
        <span className="rounded-full bg-[#16130F] px-2 py-0.5 text-[6px] font-extrabold text-white">
          All
        </span>
        <span className="rounded-full bg-black/[0.05] px-2 py-0.5 text-[6px] font-extrabold text-[#57534B]">
          My Spend
        </span>
        <span className="rounded-full bg-black/[0.05] px-2 py-0.5 text-[6px] font-extrabold text-[#57534B]">
          Refused
        </span>
      </div>

      <div className="mt-1.5 space-y-1">
        <div className="flex items-center gap-2 rounded-[10px] bg-white px-2 py-1.5">
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#FFC531]/50 text-[8px]">
            ☕
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[7.5px] font-extrabold leading-tight">Sam → Campus Cafe</p>
            <p className="text-[6px] text-[#8C867C]">just now · Sandbox</p>
          </div>
          <p className="text-[7.5px] font-extrabold">-$1.50</p>
        </div>
        <div className="flex items-center gap-2 rounded-[10px] bg-white px-2 py-1.5">
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#BFE84E]/60 text-[8px]">
            🪙
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[7.5px] font-extrabold leading-tight">Test Dollars faucet</p>
            <p className="text-[6px] text-[#8C867C]">just now · Sandbox</p>
          </div>
          <p className="text-[7.5px] font-extrabold text-[#16A34A]">+$50.00</p>
        </div>
        <div className="flex items-center gap-2 rounded-[10px] bg-white px-2 py-1.5">
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#BFE84E]/60 text-[8px]">
            🐷
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[7.5px] font-extrabold leading-tight">
              Kivo balance → Personal savings
            </p>
            <p className="text-[6px] text-[#8C867C]">just now · Savings</p>
          </div>
          <p className="text-[7.5px] font-extrabold">-$5.00</p>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Paid receipt (pay section)                                          */
/* ------------------------------------------------------------------ */

export function PaidReceiptMock() {
  return (
    <div className="px-3 pb-5 pt-9 text-center">
      <p className="text-[6.5px] font-extrabold uppercase tracking-[0.16em] text-[#8C867C]">
        Receipt
      </p>
      <div className="mx-auto mt-2 flex h-11 w-11 items-center justify-center rounded-full border border-[#16A34A]/30 bg-[#16A34A]/10 text-[#16A34A]">
        <Check className="h-5 w-5" strokeWidth={2.6} />
      </div>
      <p className="mt-2 text-[20px] font-extrabold leading-none tracking-[-0.03em]">Paid!</p>
      <p className="mt-1 text-[9px] font-bold text-[#57534B]">$1.50 to Campus Cafe</p>

      <div className="mt-3 grid grid-cols-3 gap-1.5">
        <div className="rounded-[12px] bg-white px-1 py-1.5 shadow-[0_3px_8px_rgba(70,45,10,0.06)]">
          <p className="text-[10px] font-extrabold leading-none">0.4s</p>
          <p className="mt-0.5 text-[5.5px] font-bold uppercase tracking-[0.08em] text-[#8C867C]">
            Took
          </p>
        </div>
        <div className="rounded-[12px] bg-white px-1 py-1.5 shadow-[0_3px_8px_rgba(70,45,10,0.06)]">
          <p className="text-[10px] font-extrabold leading-none">$0.00</p>
          <p className="mt-0.5 text-[5.5px] font-bold uppercase tracking-[0.08em] text-[#8C867C]">
            Fee
          </p>
        </div>
        <div className="rounded-[12px] bg-white px-1 py-1.5 shadow-[0_3px_8px_rgba(70,45,10,0.06)]">
          <p className="text-[10px] font-extrabold leading-none">Sam</p>
          <p className="mt-0.5 text-[5.5px] font-bold uppercase tracking-[0.08em] text-[#8C867C]">
            Key
          </p>
        </div>
      </div>

      <div className="mt-2.5 flex items-center justify-between rounded-full bg-[#16130F] px-3 py-1.5 text-white">
        <span className="text-[8px] font-extrabold">Done</span>
        <Check className="h-3 w-3" strokeWidth={3} />
      </div>
      <p className="mt-2 inline-flex items-center gap-1 rounded-full border border-[#16A34A]/30 bg-[#16A34A]/10 px-2 py-0.5 text-[6.5px] font-extrabold text-[#15803D]">
        <span className="h-1 w-1 rounded-full bg-[#16A34A]" /> Live Fiber Testnet · film
      </p>
      <p className="mt-1 font-mono text-[6px] text-[#8C867C]">0xb3ff…eea3e · measured by the node</p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Carousel mocks                                                      */
/* ------------------------------------------------------------------ */

export function AllowanceDetailMock() {
  return (
    <div className="px-3 pb-4 pt-8">
      <div className="flex items-center justify-between">
        <span className="text-[7px] font-bold text-[#57534B]">‹ Sam</span>
        <span className="rounded-full bg-[#16A34A]/10 px-1.5 py-0.5 text-[6px] font-extrabold text-[#15803D]">
          Active
        </span>
      </div>
      <div className="mt-2 rounded-[16px] bg-[#16130F] p-3 text-white">
        <p className="text-[6px] font-extrabold uppercase tracking-[0.14em] text-[#FFC531]">
          Allowance
        </p>
        <p className="mt-1 flex items-baseline font-extrabold leading-none tracking-[-0.04em]">
          <span className="text-[24px]">$30</span>
          <span className="text-[12px]">.00</span>
        </p>
        <p className="mt-1 text-[6.5px] font-semibold text-white/65">left of $30.00 this week</p>
        <div className="mt-2">
          <TinyBar pct={6} color="#FFC531" />
        </div>
      </div>
      <div className="mt-2 space-y-1 rounded-[14px] bg-white px-2.5 py-2">
        {[
          ['Limit', '$10.00 a tap'],
          ['Ends', 'Dec 31, 2026'],
          ['Payees', 'Campus Cafe, Mia’s'],
        ].map(([k, v]) => (
          <div key={k} className="flex items-center justify-between text-[7px]">
            <span className="font-semibold text-[#8C867C]">{k}</span>
            <span className="font-extrabold text-[#16130F]">{v}</span>
          </div>
        ))}
      </div>
      <div className="mt-2 rounded-full border border-black/10 bg-white py-1 text-center text-[7px] font-extrabold text-[#16130F]">
        Freeze this key
      </div>
    </div>
  );
}

export function AgentKeyMock() {
  return (
    <div className="px-3 pb-4 pt-8">
      <div className="flex items-center justify-between">
        <span className="text-[7px] font-bold text-[#57534B]">‹ Claude</span>
        <span className="rounded-full bg-[#16A34A]/10 px-1.5 py-0.5 text-[6px] font-extrabold text-[#15803D]">
          Active
        </span>
      </div>
      <div className="mt-2 rounded-[16px] bg-[#16130F] p-3 text-white">
        <p className="text-[6px] font-extrabold uppercase tracking-[0.14em] text-[#BFE84E]">
          Agent
        </p>
        <p className="mt-1 flex items-baseline font-extrabold leading-none tracking-[-0.04em]">
          <span className="text-[24px]">$20</span>
          <span className="text-[12px]">.00</span>
          <span className="ml-1 text-[7px] font-bold text-white/65">a day</span>
        </p>
        <p className="mt-1 text-[6.5px] font-semibold text-white/65">left of $20.00 today</p>
        <div className="mt-2">
          <TinyBar pct={8} color="#BFE84E" />
        </div>
      </div>
      <div className="mt-2 space-y-1 rounded-[14px] bg-white px-2.5 py-2">
        {[
          ['Most per payment', '$5.00'],
          ['Asks you above', '$1.00'],
          ['Ends', 'Dec 31, 2026'],
        ].map(([k, v]) => (
          <div key={k} className="flex items-center justify-between text-[7px]">
            <span className="font-semibold text-[#8C867C]">{k}</span>
            <span className="font-extrabold text-[#16130F]">{v}</span>
          </div>
        ))}
      </div>
      <p className="mt-2 text-center text-[6px] font-semibold text-[#8C867C]">
        A budget for an AI agent, checked before every call
      </p>
    </div>
  );
}

export function CorridorMock() {
  return (
    <div className="px-3 pb-4 pt-8">
      <p className="text-[6px] font-extrabold uppercase tracking-[0.14em] text-[#8C867C]">
        Pay · Send
      </p>
      <p className="text-[13px] font-extrabold leading-tight tracking-[-0.02em]">
        Cross-border corridor
      </p>
      <div className="mt-2 rounded-[16px] bg-[#16130F] p-2.5 text-white">
        <div className="flex items-center justify-between">
          <span className="text-[6px] font-extrabold uppercase tracking-[0.12em] text-white/55">
            You send
          </span>
          <span className="rounded-full border border-[#FFC531]/40 bg-[#FFC531]/15 px-1.5 py-0.5 text-[6px] font-extrabold text-[#FFC531]">
            USD → NGN
          </span>
        </div>
        <p className="mt-1 text-[20px] font-extrabold leading-none tracking-[-0.04em]">$30.00</p>
        <div className="mt-2 rounded-[12px] bg-white/[0.07] p-2">
          <div className="flex items-center justify-between text-[5.5px] font-extrabold uppercase tracking-[0.1em] text-white/55">
            <span>They receive</span>
            <span>₦ NGN</span>
          </div>
          <p className="mt-1 text-[17px] font-extrabold leading-none tracking-[-0.03em] text-[#BFE84E]">
            ≈ ₦48,000
          </p>
          <p className="mt-1 text-[6px] font-semibold text-white/55">
            1 USD = ₦1,600 · Kivo reference rate
          </p>
        </div>
        <div className="mt-2 rounded-full bg-[#FFC531] py-1.5 text-center text-[7.5px] font-extrabold text-[#211905]">
          Send $30.00 → ₦48,000
        </div>
      </div>
      <div className="mt-1.5 flex items-center justify-between rounded-[12px] border border-black/[0.05] bg-white px-2 py-1.5">
        <span className="text-[7px] font-extrabold">Ada</span>
        <span className="text-[6px] font-semibold text-[#8C867C]">Bank · GTBank · •••• 6789</span>
      </div>
    </div>
  );
}

export function RequestMock() {
  return (
    <div className="px-3 pb-4 pt-8 text-center">
      <p className="text-[6px] font-extrabold uppercase tracking-[0.14em] text-[#8C867C]">
        Kivo Code · Request
      </p>
      <p className="mt-2 text-[6.5px] font-extrabold uppercase tracking-[0.12em] text-[#8C867C]">
        Sam requested
      </p>
      <p className="text-[20px] font-extrabold leading-none tracking-[-0.03em]">₦16,000</p>
      <p className="text-[7px] font-semibold text-[#57534B]">for “Textbooks” · ≈ $10.00 Test Dollars</p>
      <div className="mx-auto mt-2.5 w-fit rounded-[14px] bg-white p-2 shadow-[0_6px_16px_rgba(70,45,10,0.1)]">
        <QRCodeSVG
          value="https://kivo.local/pay?to=Sam&amount=10.00&memo=Textbooks&cur=NGN&local=16000"
          size={66}
          level="M"
          bgColor="#FFFFFF"
          fgColor="#0B100E"
        />
      </div>
      <div className="mt-2.5 inline-flex items-center gap-1 rounded-full bg-[#16130F] px-2.5 py-1 text-[7px] font-extrabold text-white">
        Pay $10.00 from Wallet
      </div>
      <p className="mt-1.5 text-[6px] font-semibold text-[#8C867C]">
        Shown at Kivo reference rate · settles in Test Dollars over Fiber
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Shop mocks                                                          */
/* ------------------------------------------------------------------ */

export function TillMock() {
  return (
    <div className="px-3 pb-4 pt-8">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[6px] font-extrabold uppercase tracking-[0.12em] text-[#8C867C]">
            Test shop
          </p>
          <p className="text-[11px] font-extrabold leading-tight">Blos shop</p>
        </div>
        <span className="rounded-full bg-[#FF6A1A]/15 px-1.5 py-0.5 text-[6px] font-extrabold text-[#C2410C]">
          Till
        </span>
      </div>
      <p className="mt-2 text-center text-[6px] font-extrabold uppercase tracking-[0.12em] text-[#8C867C]">
        Charge
      </p>
      <p className="text-center text-[26px] font-extrabold leading-none tracking-[-0.04em]">
        $12.50
      </p>
      <div className="mt-2 flex justify-center gap-1">
        <span className="rounded-full bg-[#FFC531]/50 px-1.5 py-0.5 text-[6px] font-extrabold">
          Jollof rice
        </span>
        <span className="rounded-full bg-black/[0.05] px-1.5 py-0.5 text-[6px] font-extrabold text-[#57534B]">
          Chicken
        </span>
      </div>
      <div className="mt-2 grid grid-cols-3 gap-1">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '⌫'].map((k) => (
          <span
            key={k}
            className="flex h-5 items-center justify-center rounded-[8px] bg-white text-[7.5px] font-extrabold text-[#16130F] shadow-[0_2px_5px_rgba(70,45,10,0.06)]"
          >
            {k}
          </span>
        ))}
      </div>
      <div className="mt-2 rounded-full bg-[#FFC531] py-1.5 text-center text-[8px] font-extrabold text-[#211905]">
        Charge $12.50
      </div>
    </div>
  );
}

export function SoldMock() {
  return (
    <div className="px-3 pb-4 pt-9 text-center">
      <p className="text-[6px] font-extrabold uppercase tracking-[0.14em] text-[#8C867C]">
        Receipt
      </p>
      <div className="mx-auto mt-2 flex h-9 w-9 items-center justify-center rounded-full border border-[#16A34A]/30 bg-[#16A34A]/10 text-[#16A34A]">
        <Check className="h-4 w-4" strokeWidth={2.6} />
      </div>
      <p className="mt-1.5 text-[13px] font-extrabold leading-tight tracking-[-0.02em]">
        Shop sale recorded
      </p>
      <p className="text-[18px] font-extrabold leading-none tracking-[-0.03em] text-[#16A34A]">
        +$12.50
      </p>
      <p className="mt-1 text-[6.5px] font-semibold text-[#57534B]">Blos shop · by Sam’s phone</p>
      <div className="mt-2.5 space-y-1 rounded-[12px] bg-white px-2.5 py-2 text-left">
        <div className="flex justify-between text-[6.5px]">
          <span className="font-semibold text-[#8C867C]">Type</span>
          <span className="font-extrabold">Shop sale</span>
        </div>
        <div className="flex justify-between text-[6.5px]">
          <span className="font-semibold text-[#8C867C]">Mode</span>
          <span className="rounded-full bg-[#B45309]/10 px-1.5 py-px font-extrabold text-[#B45309]">
            Shop · test (simulated)
          </span>
        </div>
      </div>
      <div className="mt-2 rounded-full bg-[#FFC531] py-1.5 text-center text-[8px] font-extrabold text-[#211905]">
        Done
      </div>
    </div>
  );
}

export function ShopTodayMock() {
  return (
    <div className="px-3 pb-4 pt-8">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[6px] font-extrabold uppercase tracking-[0.12em] text-[#8C867C]">
            Test shop
          </p>
          <p className="text-[11px] font-extrabold leading-tight">Blos shop</p>
        </div>
        <span className="rounded-full bg-[#B45309]/10 px-1.5 py-0.5 text-[6px] font-extrabold text-[#B45309]">
          Test shop
        </span>
      </div>
      <p className="mt-2 text-[6px] font-extrabold uppercase tracking-[0.12em] text-[#8C867C]">
        Taken today
      </p>
      <p className="mt-0.5 text-[26px] font-extrabold leading-none tracking-[-0.04em]">$100.00</p>
      <div className="mt-2 grid grid-cols-3 gap-1">
        {[
          ['5', 'Payments'],
          ['$25.00', 'Average'],
          ['$0.00', 'Fees'],
        ].map(([v, k]) => (
          <div key={k} className="rounded-[10px] border border-black/[0.05] bg-white px-1 py-1.5 text-center">
            <p className="text-[8px] font-extrabold leading-none">{v}</p>
            <p className="mt-0.5 text-[5.5px] font-bold uppercase tracking-[0.06em] text-[#8C867C]">
              {k}
            </p>
          </div>
        ))}
      </div>
      <div className="mt-2 rounded-[12px] border border-black/[0.05] bg-white px-2.5 py-2">
        <p className="text-[6px] font-extrabold uppercase tracking-[0.1em] text-[#8C867C]">
          Setup
        </p>
        <div className="mt-1 flex flex-wrap gap-1">
          {['Shop opened', 'Phone paired', 'Stall open', 'First payment'].map((s) => (
            <span
              key={s}
              className="inline-flex items-center gap-0.5 rounded-full bg-[#BFE84E]/40 px-1.5 py-0.5 text-[5.5px] font-extrabold text-[#17320A]"
            >
              <span className="h-1 w-1 rounded-full bg-[#17320A]" /> {s}
            </span>
          ))}
        </div>
      </div>
      <div className="mt-2 rounded-full bg-[#16130F] py-1.5 text-center text-[7.5px] font-extrabold text-white">
        Withdraw to Kivo · $100.00
      </div>
    </div>
  );
}
