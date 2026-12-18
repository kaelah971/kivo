'use client';

import Link from 'next/link';
import { Plus } from 'lucide-react';
import { avatarFor } from '@/lib/format';

const CONTACTS = ['Sam', 'Ada', 'Budi', 'Wanjiku'];

export default function SendAgainRow() {
  return (
    <div className="no-scrollbar -mx-1 flex gap-3.5 overflow-x-auto px-1 pb-1">
      {CONTACTS.map((name) => {
        const colors = avatarFor(name);
        return (
          <Link
            key={name}
            href={`/pay?to=${encodeURIComponent(name)}`}
            className="group flex w-[62px] shrink-0 flex-col items-center gap-1.5 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/60"
          >
            <span
              className="flex h-[52px] w-[52px] items-center justify-center rounded-full text-[15px] font-extrabold shadow-[inset_0_0_0_1px_rgba(255,255,255,0.16)] transition-transform group-active:scale-95"
              style={{ backgroundColor: colors.bg, color: colors.fg }}
            >
              {name.slice(0, 2).toUpperCase()}
            </span>
            <span className="text-[11.5px] font-semibold text-cream-dim transition-colors group-hover:text-cream">
              {name}
            </span>
          </Link>
        );
      })}
      <Link
        href="/pay"
        className="group flex w-[62px] shrink-0 flex-col items-center gap-1.5 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/60"
      >
        <span className="flex h-[52px] w-[52px] items-center justify-center rounded-full border border-dashed border-white/20 bg-white/[0.03] text-cream-dim transition-all group-hover:bg-white/[0.07] group-active:scale-95">
          <Plus className="h-5 w-5" />
        </span>
        <span className="text-[11.5px] font-semibold text-cream-dim transition-colors group-hover:text-cream">
          New
        </span>
      </Link>
    </div>
  );
}
