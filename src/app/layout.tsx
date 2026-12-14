import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import './globals.css';
import { StoreProvider } from '@/context/StoreContext';
import { AppShell } from '@/components/AppShell';

export const metadata: Metadata = {
  title: 'ShopFlow - Multi-Shop Stock Management',
  description: 'Basic stock management prototype for 3 retail shops',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <StoreProvider>
          <AppShell>{children}</AppShell>
        </StoreProvider>
      </body>
    </html>
  );
}
