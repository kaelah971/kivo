import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import '@fontsource-variable/manrope';
import '@fontsource-variable/jetbrains-mono';
import './globals.css';
import { WalletProvider } from '@/context/WalletContext';
import MobileShell from '@/components/MobileShell';

const SITE_DESCRIPTION =
  'Kivo is a passkey-secured family allowance wallet built for Fiber Network testnet. Issue capped, freezeable spending keys instead of handing over your wallet. The hosted demo runs in Interactive Sandbox; the 4:15 film shows a live run on two local Fiber Testnet nodes. Test Dollars only, no real money.';

export const metadata: Metadata = {
  title: 'Kivo: give out a key, not your wallet',
  description: SITE_DESCRIPTION,
  applicationName: 'Kivo',
  keywords: ['Kivo', 'Fiber Network', 'Nervos CKB', 'allowances', 'passkey', 'wallet', 'testnet'],
  openGraph: {
    title: 'Kivo: give out a key, not your wallet',
    description: SITE_DESCRIPTION,
    siteName: 'Kivo',
    type: 'website',
  },
  twitter: {
    card: 'summary',
    title: 'Kivo: give out a key, not your wallet',
    description: SITE_DESCRIPTION,
  },
};

export const viewport: Viewport = {
  themeColor: '#F3EFE8',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <WalletProvider>
          <MobileShell>{children}</MobileShell>
        </WalletProvider>
      </body>
    </html>
  );
}
