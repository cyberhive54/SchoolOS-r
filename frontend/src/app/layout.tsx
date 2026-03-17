import type { Metadata } from 'next';
import { Providers } from './providers';
import { ServerThemeInjector } from '@/components/layout/ServerThemeInjector';
import './globals.css';

export const metadata: Metadata = {
  title: 'SchoolOS',
  description: 'Multi-tenant School ERP Platform',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/*
         * ServerThemeInjector is a Server Component that fetches the school's
         * theme and injects CSS custom properties into the <head> at SSR time.
         * This ensures theme variables are applied before first paint,
         * preventing flash of default colors.
         */}
        <ServerThemeInjector />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
