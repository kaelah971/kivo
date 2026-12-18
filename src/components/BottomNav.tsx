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
      className="flex flex-col items-center gap-1.5 rounded-2xl py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter/60"
    >
      <Icon
        className={cn('h-[21px] w-[21px] transition-colors', active ? 'text-butter' : 'text-cream-mute')}
        strokeWidth={active ? 2.4 : 2}
      />
      <span
        className={cn(
          'text-[10.5px] font-bold tracking-wide transition-colors',
          active ? 'text-cream' : 'text-cream-mute',
        )}
      >
        {label}
      </span>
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
      className="fixed bottom-0 left-1/2 z-40 w-full max-w-[430px] -translate-x-1/2 border-t border-white/[0.07] bg-[#080D0B]/90 backdrop-blur-xl"
    >
      <div className="grid grid-cols-5 items-end px-3 pb-[max(env(safe-area-inset-bottom),0.55rem)] pt-2">
        <NavItem href="/" label="Home" active={isActive('/')} icon={Home} />
        <NavItem href="/activity" label="Activity" active={isActive('/activity')} icon={Clock3} />

        <div className="flex justify-center">
          <Link
            href="/pay"
            aria-label={isDependent ? 'Scan to pay' : 'Pay — send or receive'}
            aria-current={payActive ? 'page' : undefined}
            className="group relative -mt-7 flex flex-col items-center gap-1.5 focus-visible:outline-none"
          >
            <span
              className={cn(
                'flex h-[58px] w-[58px] items-center justify-center rounded-full border-[3px] border-[#080D0B] bg-gradient-to-br from-butter-400 to-butter-600 text-[#211905] shadow-glowButter transition-all duration-200 group-hover:brightness-105 group-active:scale-95 group-focus-visible:ring-2 group-focus-visible:ring-butter/70 group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-[#080D0B]',
                payActive && 'ring-2 ring-butter/50 ring-offset-2 ring-offset-[#080D0B]',
              )}
            >
              <ArrowLeftRight className="h-[23px] w-[23px]" strokeWidth={2.4} />
            </span>
            <span
              className={cn(
                'text-[10.5px] font-bold tracking-wide',
                payActive ? 'text-butter-300' : 'text-cream-dim',
              )}
            >
              {isDependent ? 'Scan' : 'Pay'}
            </span>
          </Link>
        </div>

        <NavItem href="/keys" label={isDependent ? 'My Key' : 'Keys'} active={isActive('/keys')} icon={KeyRound} />
        <NavItem href="/me" label="Me" active={isActive('/me')} icon={UserRound} />
      </div>
    </nav>
  );
}
