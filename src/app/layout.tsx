import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import '@fontsource-variable/manrope';
import '@fontsource-variable/jetbrains-mono';
import './globals.css';
import { WalletProvider } from '@/context/WalletContext';
import MobileShell from '@/components/MobileShell';

export const metadata: Metadata = {
  title: 'Kivo — Give out a key, not your wallet',
  description:
    'Kivo is a passkey-secured Fiber Network allowance wallet for cross-border families and everyday spending. Issue capped, freezeable spending keys instead of handing over your wallet.',
  applicationName: 'Kivo',
  keywords: ['Kivo', 'Fiber Network', 'Nervos CKB', 'allowances', 'passkey', 'wallet'],
};

export const viewport: Viewport = {
  themeColor: '#040806',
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
