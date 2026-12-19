'use client';

import { KeyRound, ShieldCheck } from 'lucide-react';
import { useWallet } from '@/context/WalletContext';
import KivoMark from './KivoMark';
import { RecoveryKitActions, RecoveryWordGrid } from './RecoveryKit';

/**
 * Post-onboarding backup gate (real wallets): shown once right after a new wallet is
 * created so every new user sees their 12-word recovery phrase and can download the
 * encrypted backup before reaching Home. Confirm or "Do this later in Me" closes it.
 */
export default function RecoveryBackup() {
  const { ownerName, recoveryPhrase, confirmRecoveryPhrase, skipRecoveryForNow } = useWallet();
  const words = (recoveryPhrase ?? '').split(' ').filter(Boolean);

  return (
    <div className="relative z-10 flex min-h-dvh flex-1 animate-fade-up flex-col px-6 pb-[max(env(safe-area-inset-bottom),1.5rem)] pt-7">
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <KivoMark className="h-9 w-9" />
          <span className="text-[22px] font-extrabold tracking-[-0.04em] text-cream">kivo</span>
        </div>
        <span className="chip">
          <ShieldCheck className="h-3 w-3 text-butter-300" />
          Recovery phrase
        </span>
      </header>

      <div className="mt-6">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-butter-300">
          Back up your wallet
        </p>
        <h1 className="mt-1.5 text-[34px] font-extrabold leading-[1.03] tracking-[-0.045em] text-cream">
          Lose your phone,
          <br />
          <span className="text-butter-300">keep your wallet.</span>
        </h1>
        <p className="mt-3 text-[13px] leading-relaxed text-cream-dim">
          Write down these 12 words in order and keep them somewhere safe. With them and your
          encrypted backup file, {ownerName}’s wallet comes back on a new phone at the same
          address, with your balance, keys and receipts.
        </p>
      </div>

      <div className="card mt-5 p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-cream-mute">
            Your recovery phrase
          </p>
          <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-cream-mute">
            <KeyRound className="h-3 w-3" /> 12 words
          </span>
        </div>
        <RecoveryWordGrid words={words} className="mt-3" />
        <RecoveryKitActions className="mt-4" />
      </div>

      <button
        type="button"
        onClick={confirmRecoveryPhrase}
        className="btn-primary mt-4 h-[52px] w-full text-[14.5px]"
      >
        I’ve saved my recovery phrase
      </button>
      <button
        type="button"
        onClick={skipRecoveryForNow}
        className="btn-ghost mt-2 h-11 w-full text-[12.5px]"
      >
        Do this later in Me
      </button>

      <p className="mt-4 px-2 text-[11px] leading-relaxed text-cream-mute">
        Your recovery phrase and encrypted backup file are the only way to bring the wallet back if
        you lose this device. There is no account recovery or backend database: anyone with both
        can open the wallet, so keep them somewhere safe and apart from this phone.
      </p>
    </div>
  );
}
