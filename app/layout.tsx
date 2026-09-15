import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { cn } from '~/utils/css';

const inter = Inter({
  variable: '--font-sans',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: 'bidiq - Bikin CV yang cocok sama lowongan',
  description:
    'Isi profil sekali, generate CV tailored per lowongan, download PDF gratis. Bayar cuma pas generate via QRIS.',
  openGraph: {
    type: 'website',
    locale: 'id_ID',
    siteName: 'bidiq',
    images: ['/brand/bidiq-og-1200x630.png'],
  },
  twitter: {
    card: 'summary_large_image',
    images: ['/brand/bidiq-og-1200x630.png'],
  },
};

export const viewport: Viewport = {
  themeColor: '#1868DB',
};

const RootLayout = ({ children }: LayoutProps<'/'>) => {
  return (
    <html lang="id" className={cn(inter.className, 'h-full antialiased')} suppressHydrationWarning>
      <body className="min-h-full">{children}</body>
    </html>
  );
};

export default RootLayout;
