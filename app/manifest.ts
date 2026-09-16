import type { MetadataRoute } from 'next';
import { BRAND } from './brand';

const manifest = (): MetadataRoute.Manifest => {
  return {
    name: `${BRAND.name} - ${BRAND.tagline}`,
    short_name: BRAND.name,
    description: BRAND.description,
    start_url: '/',
    display: 'standalone',
    background_color: BRAND.colors.background,
    theme_color: BRAND.colors.primary,
    lang: BRAND.lang,
    icons: [
      {
        src: BRAND.assets.pwa192,
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: BRAND.assets.pwa512,
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: BRAND.assets.pwaMaskable,
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
};

export default manifest;
