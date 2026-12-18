'use client';

import Link from 'next/link';
import { Plus } from 'lucide-react';
import { useWallet } from '@/context/WalletContext';
import { contactTag } from '@/lib/corridor';
import { avatarFor, initials } from '@/lib/format';

/**
 * Home "Send again" row — the owner's real saved contacts (not seeded demo
 * names). Demo wallets show their seeded demo contacts; real wallets start
 * empty with an "Add a saved contact" prompt.
 */
export default function SendAgainRow() {
  const { contacts } = useWallet();

  if (contacts.length === 0) {
    return (
      <Link
        href="/pay?tab=send&add=1"
        className="flex items-center justify-center gap-2 rounded-[24px] border border-dashed border-white/15 bg-white/[0.02] px-4 py-5 text-[12.5px] font-bold text-cream-dim transition-colors hover:bg-white/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/60"
      >
        <Plus className="h-4 w-4 text-butter-300" /> Add a saved contact to send again
      </Link>
    );
  }

  return (
    <div className="no-scrollbar -mx-1 flex gap-3.5 overflow-x-auto px-1 pb-1">
      {contacts.slice(0, 8).map((contact) => {
        const colors = avatarFor(contact.name);
        return (
          <Link
            key={contact.id}
            href={`/pay?to=${encodeURIComponent(contact.name)}`}
            className="group flex w-[62px] shrink-0 flex-col items-center gap-1.5 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/60"
          >
            <span
              className="flex h-[52px] w-[52px] items-center justify-center rounded-full text-[15px] font-extrabold shadow-[inset_0_0_0_1px_rgba(255,255,255,0.16)] transition-transform group-active:scale-95"
              style={{ backgroundColor: colors.bg, color: colors.fg }}
            >
              {initials(contact.name)}
            </span>
            <span className="max-w-full truncate text-[11.5px] font-semibold text-cream-dim transition-colors group-hover:text-cream">
              {contact.name}
            </span>
            <span className="text-[9px] font-bold uppercase leading-none tracking-[0.06em] text-cream-mute">
              {contactTag({ city: contact.city, currency: contact.currency })}
            </span>
          </Link>
        );
      })}
      <Link
        href="/pay?tab=send&add=1"
        className="group flex w-[62px] shrink-0 flex-col items-center gap-1.5 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/60"
      >
        <span className="flex h-[52px] w-[52px] items-center justify-center rounded-full border border-dashed border-white/20 bg-white/[0.03] text-cream-dim transition-all group-hover:bg-white/[0.07] group-active:scale-95">
          <Plus className="h-5 w-5" />
        </span>
        <span className="text-[11.5px] font-semibold text-cream-dim transition-colors group-hover:text-cream">
          Add
        </span>
      </Link>
    </div>
  );
}
