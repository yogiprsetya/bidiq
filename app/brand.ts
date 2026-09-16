export const BRAND = {
  name: 'bidiq',
  tagline: 'Bikin CV yang cocok sama lowongan',
  title: 'bidiq - Bikin CV yang cocok sama lowongan',
  description:
    'Isi profil sekali, generate CV tailored per lowongan, download PDF gratis. Bayar cuma pas generate via QRIS.',
  lang: 'id',
  colors: {
    primary: '#1868DB',
    ink: '#292A2E',
    background: '#FFFFFF',
  },
  assets: {
    og: '/brand/bidiq-og-1200x630.png',
    pwa192: '/brand/bidiq-pwa-192.png',
    pwa512: '/brand/bidiq-pwa-512.png',
    pwaMaskable: '/brand/bidiq-pwa-maskable-512.png',
    wordmark: '/brand/bidiq-wordmark.svg',
    wordmarkWhite: '/brand/bidiq-wordmark-white.svg',
  },
} as const;

export type Brand = typeof BRAND;
