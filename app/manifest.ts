import type { MetadataRoute } from 'next';

const manifest = (): MetadataRoute.Manifest => {
  return {
    name: 'bidiq - Bikin CV yang cocok sama lowongan',
    short_name: 'bidiq',
    description:
      'Isi profil sekali, generate CV tailored per lowongan, download PDF gratis. Bayar cuma pas generate via QRIS.',
    start_url: '/',
    display: 'standalone',
    background_color: '#FFFFFF',
    theme_color: '#1868DB',
    lang: 'id',
    icons: [
      {
        src: '/brand/bidiq-pwa-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/brand/bidiq-pwa-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/brand/bidiq-pwa-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
};

export default manifest;
