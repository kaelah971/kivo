'use client';

import { useState } from 'react';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';
import { ArrowUpRight, Check, Copy, Droplets, RotateCw } from 'lucide-react';
import ModeBadge from '@/components/ModeBadge';
import PageHeader from '@/components/PageHeader';
import { useWallet } from '@/context/WalletContext';
import { cn } from '@/lib/format';

const CKB_FAUCET_URL = 'https://faucet.nervos.org';

function formatCkb(value: number): string {
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.max(0, value));
}

function Stat({ label, value, dark = false }: { label: string; value: string; dark?: boolean }) {
  return (
    <div
      className={cn(
        'rounded-2xl px-3 py-2.5',
        dark ? 'bg-[#241A04]/[0.08]' : 'border border-black/[0.05] bg-surface-2',
      )}
    >
      <p
        className={cn(
          'text-[9.5px] font-extrabold uppercase tracking-[0.12em]',
          dark ? 'text-[#241A04]/55' : 'text-cream-mute',
        )}
      >
        {label}
      </p>
      <p className={cn('tabular mt-1 text-[13px] font-extrabold', dark ? 'text-[#241A04]' : 'text-cream')}>
        {value}
      </p>
    </div>
  );
}

function InfoRow({ emoji, title, text }: { emoji: string; title: string; text: string }) {
  return (
    <li className="flex items-start gap-3">
      <span
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-surface-2 text-[20px] leading-none"
        aria-hidden="true"
      >
        {emoji}
      </span>
      <span className="min-w-0">
        <span className="block text-[13px] font-extrabold text-cream">{title}</span>
        <span className="mt-0.5 block text-[11.5px] font-semibold leading-relaxed text-cream-dim">
          {text}
        </span>
      </span>
    </li>
  );
}

/**
 * CKB & Fiber channel: the real testnet coin underneath Test Dollars.
 * Live mode shows the owner node's real channel position (list_channels) and
 * its on-chain CKB funding address. Sandbox shows an honest explanation only.
 */
export default function CkbPage() {
  const { fiberStatus, fiberMode, fiberLoading, refreshFiberStatus, notify } = useWallet();
  const [copied, setCopied] = useState(false);

  const live = fiberMode === 'live';
  const channel = live ? fiberStatus?.channel ?? null : null;
  const address = live ? fiberStatus?.ownerCkbAddress ?? '' : '';

  async function copyAddress() {
    if (!address) return;
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1700);
    } catch {
      notify('Could not copy automatically. Select the address and copy it manually.');
    }
  }

  return (
    <div className="animate-fade-up space-y-4 pb-2">
      <PageHeader
        title="CKB"
        subtitle="The testnet coin under every Test Dollar."
        backHref="/me"
        right={<ModeBadge />}
      />

      {channel ? (
        <>
          {/* Gold CKB card */}
          <section
            aria-label="Your CKB channel balance"
            className="relative overflow-hidden rounded-[30px] bg-[#FFD64F] p-5 text-[#241A04] shadow-[0_26px_48px_-24px_rgba(240,169,10,0.7)]"
            style={{
              backgroundImage: 'radial-gradient(rgba(36,26,4,0.10) 1.5px, transparent 1.6px)',
              backgroundSize: '11px 11px',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#16130F] px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-[0.1em] text-[#FFD64F]">
                Testnet CKB
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/70 px-3 py-1 text-[10.5px] font-extrabold text-[#241A04]">
                <span className={cn('h-1.5 w-1.5 rounded-full', channel.ready ? 'bg-mint' : 'bg-warn')} />
                {channel.state}
              </span>
            </div>
            <p className="mt-4 text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#241A04]/60">
              Your side of the Fiber channel
            </p>
            <p className="mt-1 flex items-baseline gap-1.5">
              <span className="tabular text-[46px] font-extrabold leading-none tracking-[-0.05em] text-[#241A04]">
                {formatCkb(channel.localCkb)}
              </span>
              <span className="text-[17px] font-extrabold text-[#241A04]">CKB</span>
              <span className="sticker-float ml-auto text-[34px] leading-none" aria-hidden="true">
                🪙
              </span>
            </p>
            <p className="mt-2 text-[12px] font-bold text-[#241A04]/75">
              1 Test Dollar = 1 test CKB, moving over Fiber off-chain.
            </p>
            <div className="mt-4 grid grid-cols-3 gap-2">
              <Stat dark label="Your side" value={`${formatCkb(channel.localCkb)} CKB`} />
              <Stat dark label="Other side" value={`${formatCkb(channel.remoteCkb)} CKB`} />
              <Stat dark label="In channel" value={`${formatCkb(channel.totalCkb)} CKB`} />
            </div>
          </section>

          {/* What CKB does */}
          <section className="card p-4">
            <h2 className="text-[15px] font-extrabold tracking-[-0.01em] text-cream">
              What CKB is used for
            </h2>
            <ul className="mt-3 space-y-3.5">
              <InfoRow
                emoji="⚡"
                title="Settlement"
                text="Allowances, corridor sends and Kivo Pay move test CKB across your Fiber channel, instantly and off-chain."
              />
              <InfoRow
                emoji="🔋"
                title="Channel liquidity"
                text="Your side is how much your node can still send. The other side is what has already moved to the other node."
              />
              <InfoRow
                emoji="🪙"
                title="Fees"
                text="Routing fees are returned by the node on settlement and shown on live receipts. On your direct channel it is 0 CKB."
              />
            </ul>
          </section>

          {/* Fund with CKB */}
          {address ? (
            <section className="card p-4" aria-label="Fund with CKB">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-[15px] font-extrabold tracking-[-0.01em] text-cream">
                    Fund with CKB
                  </h2>
                  <p className="mt-0.5 text-[11.5px] font-semibold text-cream-mute">
                    Your node’s on-chain CKB testnet address.
                  </p>
                </div>
                <span className="chip shrink-0 border-warn/30 bg-warn/10 text-warn">L1 · testnet</span>
              </div>
              <div className="mt-3 flex items-start gap-3">
                <div
                  className="shrink-0 rounded-2xl bg-white p-2 shadow-[0_10px_22px_-14px_rgba(70,45,10,0.4)] ring-1 ring-black/[0.05]"
                  aria-label="QR code for the CKB funding address"
                >
                  <QRCodeSVG value={address} size={92} level="M" bgColor="#FFFFFF" fgColor="#0B100E" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="break-all font-mono text-[10px] leading-relaxed text-cream-dim">
                    {address}
                  </p>
                  <button
                    type="button"
                    onClick={() => void copyAddress()}
                    aria-label="Copy CKB address"
                    className="mt-2 inline-flex h-9 items-center gap-1.5 rounded-full bg-[#16130F] px-3.5 text-[12px] font-extrabold text-white transition-colors hover:bg-[#2A251F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/70"
                  >
                    {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? 'Copied' : 'Copy address'}
                  </button>
                </div>
              </div>
              <a
                href={CKB_FAUCET_URL}
                target="_blank"
                rel="noreferrer"
                className="mt-3 flex h-11 w-full items-center justify-center gap-1.5 rounded-full border border-black/[0.08] bg-black/[0.04] text-[12.5px] font-extrabold text-cream transition-colors hover:bg-black/[0.07] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/70"
              >
                <Droplets className="h-4 w-4 text-butter-300" /> Open the Nervos testnet faucet{' '}
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
              <p className="mt-2.5 text-[10.5px] leading-relaxed text-cream-mute">
                Send test CKB from the faucet or any CKB testnet wallet to this L1 address. On-chain
                CKB funds your node. Channel rebalancing is done on the node for now. Testnet only,
                no real value.
              </p>
            </section>
          ) : null}

          <p className="text-center text-[10.5px] font-semibold text-cream-mute">
            {fiberStatus?.owner?.nodeName ?? 'kivo-owner'} ·{' '}
            {fiberStatus?.owner?.version ? `Fiber v${fiberStatus.owner.version}` : 'fnn'}
            {channel.channelId
              ? ` · channel ${channel.channelId.slice(0, 10)}…${channel.channelId.slice(-4)}`
              : ''}
          </p>
        </>
      ) : (
        <section className="card p-4" aria-label="CKB network info">
          <span className="chip border-warn/30 bg-warn/10 text-warn">
            {fiberLoading ? 'Checking Fiber nodes' : 'Interactive Sandbox · no live CKB data'}
          </span>
          <h2 className="mt-3 text-[21px] font-extrabold leading-tight tracking-[-0.025em] text-cream">
            Live CKB shows up when your Fiber nodes are connected
          </h2>
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-cream-dim">
            In Interactive Sandbox every payment is simulated, so there is no testnet CKB moving to
            show. Run Kivo locally with the two fnn nodes and this page shows your real channel
            position and funding address.
          </p>
          <ul className="mt-4 space-y-3.5">
            <InfoRow
              emoji="🪙"
              title="1 Test Dollar = 1 test CKB"
              text="In live mode the Test Dollars you send are carried 1:1 by testnet CKB in the Fiber channel."
            />
            <InfoRow
              emoji="⚡"
              title="Settlement"
              text="Allowances, corridor sends and Kivo Pay move test CKB across the channel, instantly and off-chain."
            />
            <InfoRow
              emoji="🔋"
              title="Channel liquidity"
              text="Your side of the channel is how much you can still send. The other side is what has moved to the other node."
            />
          </ul>
        </section>
      )}

      <div className="flex items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => void refreshFiberStatus()}
          disabled={fiberLoading}
          className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.08] bg-black/[0.04] px-3.5 py-2 text-[11.5px] font-extrabold text-cream-dim transition-colors hover:bg-black/[0.07] hover:text-cream disabled:opacity-50"
        >
          <RotateCw className={cn('h-3.5 w-3.5', fiberLoading && 'animate-spin')} /> Refresh network
          data
        </button>
        <Link
          href="/me"
          className="rounded-full px-3.5 py-2 text-[11.5px] font-extrabold text-butter-300 transition-colors hover:text-cream"
        >
          Back to Me
        </Link>
      </div>
    </div>
  );
}
