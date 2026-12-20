'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { useWallet } from '@/context/WalletContext';
import AppTourChip from './AppTourChip';
import BottomNav from './BottomNav';
import JudgeTip from './JudgeTip';
import KivoMark from './KivoMark';
import PasskeyGate from './PasskeyGate';
import ReceiptModal from './ReceiptModal';
import RecoveryBackup from './RecoveryBackup';
import LandingPage from './landing/LandingPage';

function Splash() {
  return (
    <div className="relative z-10 flex min-h-dvh flex-1 flex-col items-center justify-center gap-4">
      <KivoMark className="h-14 w-14 animate-pop-in" />
      <p className="shimmer-text text-[12.5px] font-bold uppercase tracking-[0.2em]">
        Opening your vault
      </p>
    </div>
  );
}

export default function MobileShell({ children }: { children: ReactNode }) {
  const { hydrated, unlocked, toast, pendingRecoveryOnboarding, isDemo } = useWallet();
  const pathname = usePathname();
  const isPublicRoute =
    pathname === '/join' ||
    pathname === '/stall' ||
    pathname.startsWith('/stall/') ||
    pathname === '/restore';
  const isLandingRoute = pathname === '/';
  // Judge tour chip lives inside the unlocked demo wallet only, never on
  // public invite / stall / restore flows.
  const showTourChip =
    isDemo &&
    pathname !== '/restore' &&
    pathname !== '/join' &&
    pathname !== '/stall' &&
    !pathname.startsWith('/stall/');

  if (hydrated && !unlocked && isLandingRoute) {
    return (
      <div className="relative min-h-dvh w-full">
        <LandingPage />
      </div>
    );
  }

  return (
    <div className="relative min-h-dvh w-full">
      <div className="relative mx-auto flex min-h-dvh w-full max-w-[430px] flex-col bg-shell md:border-x md:border-black/[0.06] md:shadow-phone">
        {/* Ambient playful color blobs */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
          <div className="absolute -right-20 -top-24 h-64 w-64 rounded-full bg-butter/50 blur-[64px]" />
          <div className="absolute -left-24 top-[36%] h-60 w-60 rounded-full bg-[#B7E54A]/35 blur-[70px]" />
          <div className="absolute -right-24 bottom-[8%] h-56 w-56 rounded-full bg-[#FF6A1A]/10 blur-[70px]" />
        </div>

        {!hydrated ? (
          <Splash />
        ) : !unlocked ? (
          isPublicRoute ? (
            <main className="relative z-10 flex-1 px-5 pb-10 pt-5">
              <JudgeTip />
              {children}
            </main>
          ) : (
            <PasskeyGate />
          )
        ) : pendingRecoveryOnboarding ? (
          <RecoveryBackup />
        ) : (
          <>
            <main className="relative z-10 flex-1 px-5 pb-32 pt-5">
              {showTourChip ? <AppTourChip /> : null}
              <JudgeTip />
              {children}
            </main>
            <BottomNav />
          </>
        )}

        {toast ? (
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-none fixed inset-x-0 bottom-[106px] z-[70] flex justify-center px-4"
          >
            <div className="max-w-full animate-fade-up rounded-full border border-black/[0.06] bg-[#16130F] px-4 py-2 text-center text-[12.5px] font-bold leading-snug text-[#FFFDF9] shadow-[0_14px_30px_-12px_rgba(22,19,15,0.5)]">
              {toast}
            </div>
          </div>
        ) : null}

        <ReceiptModal />
      </div>
    </div>
  );
}
