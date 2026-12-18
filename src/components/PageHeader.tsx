'use client';

import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';

export default function PageHeader({
  title,
  subtitle,
  backHref,
  right,
}: {
  title: string;
  subtitle?: string;
  backHref?: string;
  right?: ReactNode;
}) {
  return (
    <header className="mb-5 flex items-start justify-between gap-3">
      <div className="flex min-w-0 items-start gap-3">
        {backHref ? (
          <Link href={backHref} aria-label="Go back" className="icon-btn mt-0.5">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        ) : null}
        <div className="min-w-0">
          <h1 className="text-[26px] font-bold leading-tight tracking-[-0.03em] text-cream">
            {title}
          </h1>
          {subtitle ? (
            <p className="mt-1 text-[13px] leading-relaxed text-cream-dim">{subtitle}</p>
          ) : null}
        </div>
      </div>
      {right ? <div className="flex shrink-0 items-center gap-2 pt-1">{right}</div> : null}
    </header>
  );
}
