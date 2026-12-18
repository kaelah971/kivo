'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowLeftRight, Clock3, Home, KeyRound, UserRound, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/format';
import { useWallet } from '@/context/WalletContext';

function NavItem({
  href,
  label,
  active,
  icon: Icon,
}: {
  href: string;
  label: string;
  active: boolean;
  icon: LucideIcon;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'flex flex-col items-center justify-center gap-1 rounded-[20px] px-1 py-2 transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/70',
        active ? 'bg-[#16130F] text-white' : 'text-cream-mute hover:text-cream',
      )}
    >
      <Icon className="h-[20px] w-[20px]" strokeWidth={active ? 2.5 : 2} />
      <span className="text-[10px] font-extrabold leading-none tracking-wide">{label}</span>
    </Link>
  );
}

export default function BottomNav() {
  const pathname = usePathname();
  const { profile } = useWallet();
  const isDependent = profile.role === 'dependent';
  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
  const payActive = isActive('/pay');

  return (
    <nav
      aria-label="Primary"
      className="pointer-events-none fixed bottom-0 left-1/2 z-40 w-full max-w-[430px] -translate-x-1/2 px-3.5 pb-[max(env(safe-area-inset-bottom),0.7rem)]"
    >
      <div className="pointer-events-auto relative grid grid-cols-5 items-center rounded-[30px] border border-black/[0.06] bg-white/95 px-1.5 pb-1.5 pt-1.5 shadow-[0_22px_45px_-20px_rgba(70,45,10,0.45)] backdrop-blur-xl">
        <NavItem href="/" label="Home" active={isActive('/')} icon={Home} />
        <NavItem href="/activity" label="Activity" active={isActive('/activity')} icon={Clock3} />

        <div className="flex justify-center">
          <Link
            href="/pay"
            aria-label={isDependent ? 'Scan to pay' : 'Pay: send or receive'}
            aria-current={payActive ? 'page' : undefined}
            className="group relative -mt-9 flex flex-col items-center gap-1 focus-visible:outline-none"
          >
            <span
              className={cn(
                'flex h-[56px] w-[56px] items-center justify-center rounded-full border-[4px] border-white bg-gradient-to-br from-[#FF8A3D] to-[#FF5A0F] text-white shadow-[0_14px_24px_-10px_rgba(255,90,15,0.75)] transition-all duration-200 group-hover:brightness-105 group-active:scale-95',
                payActive && 'ring-[3px] ring-[#16130F]/15',
              )}
            >
              <ArrowLeftRight className="h-[22px] w-[22px]" strokeWidth={2.6} />
            </span>
            <span
              className={cn(
                'text-[10px] font-extrabold leading-none tracking-wide',
                payActive ? 'text-cream' : 'text-cream-mute',
              )}
            >
              {isDependent ? 'Scan' : 'Pay'}
            </span>
          </Link>
        </div>

        <NavItem
          href="/keys"
          label={isDependent ? 'My Key' : 'Keys'}
          active={isActive('/keys')}
          icon={KeyRound}
        />
        <NavItem href="/me" label="Me" active={isActive('/me')} icon={UserRound} />
      </div>
    </nav>
  );
}
