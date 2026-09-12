import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { cn } from '~/utils/css';

const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'bidiq — Bikin CV yang cocok sama lowongan',
  description:
    'Isi profil sekali, generate CV tailored per lowongan, download PDF gratis. Bayar cuma pas generate via QRIS.',
};

const RootLayout = ({ children }: LayoutProps<'/'>) => {
  return (
    <html lang="id" className={cn(inter.variable, 'h-full antialiased')} suppressHydrationWarning>
      <body className="min-h-full">{children}</body>
    </html>
  );
};

export default RootLayout;
