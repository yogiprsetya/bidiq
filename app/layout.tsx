import type { Metadata } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { cn } from '~/utils/css';

const jakarta = Plus_Jakarta_Sans({
  variable: '--font-jakarta',
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700', '800'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'bidiq — Bikin CV yang cocok sama lowongan',
  description:
    'Isi profil sekali, generate CV tailored per lowongan, download PDF gratis. Bayar cuma pas generate via QRIS.',
};

const RootLayout = ({ children }: LayoutProps<'/'>) => {
  return (
    <html lang="id" className={cn(jakarta.variable, 'h-full antialiased')} suppressHydrationWarning>
      <body className="min-h-full">{children}</body>
    </html>
  );
};

export default RootLayout;
