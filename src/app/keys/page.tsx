'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Bot, ChevronDown, Plus, ShieldAlert, ShieldCheck, Sparkles } from 'lucide-react';
import DependentKeyView from '@/components/DependentKeyView';
import KeyCard from '@/components/KeyCard';
import KeyFormSheet from '@/components/KeyFormSheet';
import ModeBadge from '@/components/ModeBadge';
import PageHeader from '@/components/PageHeader';
import { useWallet } from '@/context/WalletContext';
import type { KeyKind } from '@/lib/fiber/types';

export default function KeysPage() {
  const { profile } = useWallet();
  if (profile.role === 'dependent') return <DependentKeyView />;
  return <OwnerKeysPage />;
}

function OwnerKeysPage() {
  const { keys, rules } = useWallet();
  const [formKind, setFormKind] = useState<KeyKind | null>(null);

  const allowances = keys.filter((k) => k.kind === 'allowance');
  const agents = keys.filter((k) => k.kind === 'agent');

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Keys"
        subtitle="Give out a key, not your wallet. Family members get their own wallet, here or by invite."
        right={<ModeBadge />}
      />

      {rules.panicFreezeAll ? (
        <Link
          href="/me/rules"
          className="mb-4 flex items-start gap-2.5 rounded-2xl border border-danger/30 bg-danger/10 px-4 py-3 text-[12px] font-semibold leading-relaxed text-[#B91C1C] transition-colors hover:bg-danger/[0.15]"
        >
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Panic Freeze is ON, every allowance and agent key is blocked right now. Tap to open
            Wallet Rules.
          </span>
        </Link>
      ) : null}

      {/* Top CTAs */}
      <div className="space-y-2.5">
        <button
          type="button"
          onClick={() => setFormKind('allowance')}
          className="btn-primary h-[52px] w-full text-[14px]"
        >
          <Plus className="h-[18px] w-[18px]" strokeWidth={2.7} />
          Give an Allowance
        </button>
        <button
          type="button"
          onClick={() => setFormKind('agent')}
          className="btn-secondary h-11 w-full text-[12.5px]"
        >
          <Bot className="h-4 w-4 text-butter-300" />
          New Agent Key
          <span className="font-medium text-cream-mute">· secondary</span>
        </button>
      </div>

      {/* Family allowances */}
      <section className="mt-7" aria-labelledby="family-allowances-title">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 id="family-allowances-title" className="section-title">
            Family allowances
          </h2>
          <span className="text-[11px] font-semibold text-cream-mute">
            {allowances.length} key{allowances.length === 1 ? '' : 's'} · hero
          </span>
        </div>

        {allowances.length > 0 ? (
          <div className="space-y-4">
            {allowances.map((k) => (
              <KeyCard key={k.id} spendingKey={k} />
            ))}
          </div>
        ) : (
          <div className="rounded-[26px] border border-dashed border-black/[0.12] bg-black/[0.025] p-6 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-butter/10 text-butter-300">
              <Sparkles className="h-5 w-5" />
            </div>
            <p className="mt-3 text-[14px] font-bold text-cream">No allowances yet</p>
            <p className="mx-auto mt-1 max-w-[290px] text-[12px] leading-relaxed text-cream-dim">
              Give someone a capped weekly key with a per-tap limit, an end date and a one-tap
              freeze. Then open their wallet on this browser or send an invite link so they get
              their own Kivo wallet on their device.
            </p>
            <button
              type="button"
              onClick={() => setFormKind('allowance')}
              className="btn-primary mt-4 h-10 px-5 text-[12.5px]"
            >
              <Plus className="h-4 w-4" /> Give an allowance
            </button>
          </div>
        )}
      </section>

      {/* Agent keys */}
      {agents.length > 0 ? (
        <section className="mt-7" aria-labelledby="agent-keys-title">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 id="agent-keys-title" className="section-title">
              Agent keys
            </h2>
            <span className="text-[11px] font-semibold text-cream-mute">
              Same Policy Layer · caps &amp; freeze
            </span>
          </div>
          <div className="space-y-4">
            {agents.map((k) => (
              <KeyCard key={k.id} spendingKey={k} />
            ))}
          </div>
        </section>
      ) : null}

      {/* Honest architecture note */}
      <details className="card group mt-7 overflow-hidden">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-[26px] px-4 py-3.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/60 [&::-webkit-details-marker]:hidden">
          <span className="flex items-center gap-2.5 text-[12.5px] font-bold text-cream">
            <ShieldCheck className="h-4 w-4 text-mint" />
            How enforcement works
          </span>
          <ChevronDown className="h-4 w-4 shrink-0 text-cream-mute transition-transform duration-200 group-open:rotate-180" />
        </summary>
        <div className="border-t border-black/[0.06] px-4 pb-4 pt-3 text-[12px] leading-relaxed text-cream-dim">
          <p>
            Channel capacity bounds total locked exposure on Nervos CKB. Kivo’s Policy Layer
            validates weekly caps, per-tap limits, allowlists, expiry, and freeze status{' '}
            <span className="font-semibold text-cream">before</span> dispatching each Fiber payment.
          </p>
          <p className="mt-2">
            In <span className="font-semibold text-mint">Live Fiber Testnet</span> mode the payment
            settles from your connected node, and the receipt shows the node’s real payment hash,
            fee and measured latency. Without a reachable node, Kivo falls back to the
            clearly-labelled <span className="font-semibold text-warn">Interactive Sandbox</span>.
          </p>
          <p className="mt-2 text-cream-mute">
            Try it inside a key: <span className="font-semibold text-cream-dim">Spend $1.50</span>{' '}
            settles; <span className="font-semibold text-cream-dim">Try $12.00</span> is refused
            before any payment is sent; flip <span className="font-semibold text-cream-dim">Freeze</span>{' '}
            and try again to see the refusal.
          </p>
        </div>
      </details>

      <KeyFormSheet
        open={formKind !== null}
        kind={formKind ?? 'allowance'}
        onClose={() => setFormKind(null)}
      />
    </div>
  );
}
