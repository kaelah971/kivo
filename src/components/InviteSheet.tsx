'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowRight,
  Check,
  Copy,
  Info,
  QrCode,
  Share2,
  ShieldCheck,
  Smartphone,
  UserRound,
} from 'lucide-react';
import { useWallet } from '@/context/WalletContext';
import { formatUsd } from '@/lib/currency';
import { avatarFor, formatDateOnly, initials, shortName } from '@/lib/format';
import { buildInviteLink, buildInvitePayload } from '@/lib/invite';
import type { SpendingKey } from '@/lib/fiber/types';
import { Sheet } from './ui';

export default function InviteSheet({
  open,
  spendingKey,
  onClose,
}: {
  open: boolean;
  spendingKey: SpendingKey;
  onClose: () => void;
}) {
  const { ownerName, rules, openDependent, notify } = useWallet();
  const router = useRouter();
  const [origin, setOrigin] = useState('');
  const [copied, setCopied] = useState(false);
  const [shareNote, setShareNote] = useState<string | null>(null);

  const familyName = shortName(spendingKey.label) || spendingKey.label;
  const palette = avatarFor(spendingKey.label);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  useEffect(() => {
    if (!open) {
      setCopied(false);
      setShareNote(null);
    }
  }, [open]);

  const link = useMemo(() => {
    if (!open || !origin) return '';
    const payload = buildInvitePayload({ ownerName, key: spendingKey, rules });
    return buildInviteLink(payload, origin);
  }, [open, origin, ownerName, spendingKey, rules]);

  async function copyLink() {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setShareNote('Could not copy automatically, select the link text and copy it manually.');
    }
  }

  async function shareLink() {
    if (!link) return;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `Kivo invite for ${familyName}`,
          text: `${ownerName} invited you to Kivo with a ${formatUsd(spendingKey.periodLimitUsd)} / ${
            spendingKey.period === 'weekly' ? 'week' : 'day'
          } allowance: ${link}`,
        });
      } catch {
        /* user dismissed share */
      }
    } else {
      setShareNote('Sharing is not available in this browser, copy the invite link instead.');
    }
  }

  function handleOpenHere() {
    const ok = openDependent(spendingKey.id);
    if (!ok) {
      notify('That allowance key no longer exists.');
      return;
    }
    onClose();
    router.push('/');
  }

  const allowlist =
    rules.restrictToAllowlist && rules.allowedPayees.length > 0
      ? rules.allowedPayees.slice(0, 5).join(', ') +
        (rules.allowedPayees.length > 5 ? ` +${rules.allowedPayees.length - 5} more` : '')
      : null;

  return (
    <Sheet open={open} onClose={onClose} title={`Invite ${familyName}`}>
      <div className="space-y-4 pb-1">
        <div className="flex items-start gap-3">
          <span
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-[14px] font-extrabold"
            style={{ backgroundColor: palette.bg, color: palette.fg }}
          >
            {initials(spendingKey.label)}
          </span>
          <div className="min-w-0">
            <h2 className="text-[20px] font-bold leading-tight tracking-[-0.02em] text-cream">
              Give {familyName} a wallet of their own
            </h2>
            <p className="mt-1 text-[12.5px] leading-relaxed text-cream-dim">
              {familyName} gets their own Kivo wallet limited to this allowance key, never your
              balance, other keys or passkey.
            </p>
          </div>
        </div>

        {/* Key snapshot */}
        <div className="rounded-2xl border border-butter/25 bg-butter/[0.06] px-3.5 py-3">
          <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-butter-300">
            Allowance on this invite
          </p>
          <p className="mt-1 text-[13px] font-bold text-cream">
            {formatUsd(spendingKey.periodLimitUsd)} / {spendingKey.period === 'weekly' ? 'week' : 'day'}{' '}
            · {formatUsd(spendingKey.maxPerTapUsd)} max / tap · ends{' '}
            {formatDateOnly(spendingKey.expiresAt)}
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-cream-mute">
            {allowlist ? `Allowlist on: ${allowlist}.` : 'No payee allowlist on this key.'}
          </p>
        </div>

        {/* QR + link */}
        <div className="rounded-2xl border border-black/[0.07] bg-black/[0.04] p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-cream-mute">
              <QrCode className="h-3.5 w-3.5 text-butter-300" /> Invite link &amp; QR
            </span>
            <span className="text-[10px] font-semibold text-cream-mute">
              {origin ? origin.replace(/^https?:\/\//, '') : ''}
            </span>
          </div>

          <div className="mt-3 flex justify-center">
            <div className="rounded-[20px] bg-white p-2.5 shadow-[0_16px_40px_-20px_rgba(0,0,0,0.8)]">
              {link ? (
                <QRCodeSVG value={link} size={148} level="M" bgColor="#FFFFFF" fgColor="#0B100E" />
              ) : (
                <div className="h-[148px] w-[148px] animate-soft-pulse rounded-xl bg-gray-200" />
              )}
            </div>
          </div>

          <p className="mt-3 max-h-[84px] overflow-y-auto overscroll-contain break-all rounded-xl border border-black/[0.06] bg-black/[0.035] px-3 py-2 font-mono text-[10px] leading-relaxed text-cream-dim">
            {link || 'Building invite link…'}
          </p>

          <div className="mt-2.5 flex gap-2">
            <button
              type="button"
              onClick={() => void shareLink()}
              disabled={!link}
              className="btn-secondary h-10 flex-1 text-[12.5px]"
            >
              <Share2 className="h-3.5 w-3.5" /> Share
            </button>
            <button
              type="button"
              onClick={() => void copyLink()}
              disabled={!link}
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

        {/* How it works on each device */}
        <div className="space-y-2.5">
          <div className="flex items-start gap-2.5 rounded-2xl border border-black/[0.07] bg-black/[0.035] px-3.5 py-3">
            <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-butter-300" />
            <div className="min-w-0">
              <p className="text-[12.5px] font-bold text-cream">On this browser</p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-cream-dim">
                Opens {familyName}’s wallet from your ledger, you stay in control and can switch
                back. Spending updates immediately.
              </p>
              <button
                type="button"
                onClick={handleOpenHere}
                className="btn-secondary mt-2.5 h-10 w-full text-[12.5px]"
              >
                <UserRound className="h-4 w-4" />
                Open {familyName}’s wallet now
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-2xl border border-black/[0.07] bg-black/[0.035] px-3.5 py-3">
            <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-mint" />
            <div className="min-w-0">
              <p className="text-[12.5px] font-bold text-cream">On {familyName}’s own device</p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-cream-dim">
                The link opens a fresh onboarding: {familyName} creates a passkey and gets a
                scoped allowance wallet with these caps, expiry and allowlist enforced on every
                spend.
              </p>
            </div>
          </div>
        </div>

        <p className="flex items-start gap-2 rounded-2xl border border-black/[0.07] bg-black/[0.025] px-3.5 py-2.5 text-[10.5px] leading-relaxed text-cream-mute">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            The invite carries only this key’s public rules, never your balance or passkey. Live
            cross-device sync (freezing or live spending updates between devices) needs a shared
            backend, which isn’t built yet: on another device the caps snapshot is enforced
            locally.
          </span>
        </p>

        <p className="flex items-start gap-2 px-1 text-[10.5px] leading-relaxed text-cream-mute">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-mint" />
          <span>
            You can freeze this key or change its rules anytime from your own wallet; on this
            browser {familyName}’s wallet reflects it instantly.
          </span>
        </p>
      </div>
    </Sheet>
  );
}
