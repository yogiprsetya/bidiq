import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { BRAND } from './brand';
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
  title: `${BRAND.name} - ${BRAND.tagline}`,
  description: BRAND.description,
  openGraph: {
    type: 'website',
    locale: 'id_ID',
    siteName: BRAND.name,
    images: [BRAND.assets.og],
  },
  twitter: {
    card: 'summary_large_image',
    images: [BRAND.assets.og],
  },
};

export const viewport: Viewport = {
  themeColor: BRAND.colors.primary,
};

const RootLayout = ({ children }: LayoutProps<'/'>) => {
  return (
    <html lang={BRAND.lang} className={cn(inter.className, 'h-full antialiased')} suppressHydrationWarning>
      <body className="min-h-full">{children}</body>
    </html>
  );
};

export default RootLayout;
