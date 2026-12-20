'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { ComponentProps, MouseEvent } from 'react';
import { useWallet } from '@/context/WalletContext';
import { demoBootstrapHref, getDemoSurface } from '@/lib/judge-tour';

type DemoLinkProps = Omit<ComponentProps<typeof Link>, 'href'> & {
  /** Demo surface id from src/lib/judge-tour.ts (the deep link target). */
  surfaceId: string;
  /** Called right before navigation (e.g. to close a modal). */
  onNavigate?: () => void;
};

/**
 * Deep link from the landing page (or tour) into the real demo.
 *
 * Plain left click: unlock the seeded demo wallet and push the target screen
 * directly, with no signup and no passkey. Modified clicks (new tab, copy
 * link) fall through to /?demo=<id>, which bootstraps the same demo on load.
 */
export default function DemoLink({
  surfaceId,
  onNavigate,
  onClick,
  children,
  ...rest
}: DemoLinkProps) {
  const { unlockWithDemo } = useWallet();
  const router = useRouter();
  const surface = getDemoSurface(surfaceId);

  if (!surface || surface.external) {
    return null;
  }
  const targetPath = surface.path;

  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    onClick?.(event);
    if (event.defaultPrevented) return;
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    event.preventDefault();
    unlockWithDemo();
    window.scrollTo(0, 0);
    onNavigate?.();
    router.push(targetPath);
  }

  return (
    <Link href={demoBootstrapHref(surface.id)} onClick={handleClick} prefetch={false} {...rest}>
      {children}
    </Link>
  );
}
