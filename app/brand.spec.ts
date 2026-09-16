import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';

vi.mock('next/font/google', () => ({
  Inter: () => ({ className: 'inter', variable: '--font-sans' }),
}));

const appDir = import.meta.dirname;
const publicDir = path.join(appDir, '..', 'public');
const brandDir = path.join(publicDir, 'brand');

const readSource = (file: string) => readFileSync(path.join(appDir, file), 'utf8');

const imageUrls = (images: unknown): string[] => {
  if (!images) return [];

  const list = Array.isArray(images) ? images : [images];

  return list.map((image) =>
    typeof image === 'string' ? image : String((image as { url?: unknown }).url ?? image)
  );
};

const { BRAND } = await import('./brand');

describe('BRAND', () => {
  it('exposes name and tagline as single source of truth', () => {
    expect(BRAND.name).toBe('bidiq');
    expect(BRAND.tagline).toBe('Bikin CV yang cocok sama lowongan');
    expect(BRAND.title).toContain('bidiq');
    expect(BRAND.title).toContain(BRAND.tagline);
    expect(BRAND.description).toBeTruthy();
    expect(BRAND.lang).toBe('id');
  });

  it('exposes brand colors', () => {
    expect(BRAND.colors.primary).toBe('#1868DB');
    expect(BRAND.colors.ink).toBe('#292A2E');
    expect(BRAND.colors.background).toBe('#FFFFFF');
  });

  it('exposes asset paths under /brand/', () => {
    expect(BRAND.assets.og).toBe('/brand/bidiq-og-1200x630.png');
    expect(BRAND.assets.pwa192).toBe('/brand/bidiq-pwa-192.png');
    expect(BRAND.assets.pwa512).toBe('/brand/bidiq-pwa-512.png');
    expect(BRAND.assets.pwaMaskable).toBe('/brand/bidiq-pwa-maskable-512.png');
    expect(BRAND.assets.wordmark).toBe('/brand/bidiq-wordmark.svg');
    expect(BRAND.assets.wordmarkWhite).toBe('/brand/bidiq-wordmark-white.svg');

    for (const src of Object.values(BRAND.assets)) {
      expect(src.startsWith('/brand/')).toBe(true);
    }
  });

  it('points every asset path at a real file in public/brand', () => {
    const missing = Object.values(BRAND.assets).filter(
      (asset) => !existsSync(path.join(publicDir, asset.replace(/^\//, '')))
    );

    expect(missing).toEqual([]);
  });
});

describe('BRAND as single source of truth', () => {
  it('drives metadata in app/layout.tsx', async () => {
    vi.resetModules();

    const { metadata, viewport } = await import('./layout');

    expect(metadata.title).toBe(`${BRAND.name} - ${BRAND.tagline}`);
    expect(metadata.description).toBe(BRAND.description);
    expect(metadata.openGraph?.siteName).toBe(BRAND.name);
    expect(viewport.themeColor).toBe(BRAND.colors.primary);

    const images = metadata.openGraph?.images;
    const list = Array.isArray(images) ? images : [images];

    expect(imageUrls(list)).toEqual([BRAND.assets.og]);
  });

  it('drives the manifest in app/manifest.ts', async () => {
    const { default: manifest } = await import('./manifest');
    const result = manifest();

    expect(result.name).toBe(`${BRAND.name} - ${BRAND.tagline}`);
    expect(result.short_name).toBe(BRAND.name);
    expect(result.description).toBe(BRAND.description);
    expect(result.theme_color).toBe(BRAND.colors.primary);
    expect(result.background_color).toBe(BRAND.colors.background);
    expect(result.lang).toBe(BRAND.lang);
    expect(result.icons?.map((icon) => icon.src)).toEqual([
      BRAND.assets.pwa192,
      BRAND.assets.pwa512,
      BRAND.assets.pwaMaskable,
    ]);
  });

  it('keeps hardcoded brand values out of layout and manifest sources', () => {
    for (const file of ['layout.tsx', 'manifest.ts']) {
      const source = readSource(file);

      expect(source).toContain("from './brand'");
      expect(source).not.toContain(BRAND.colors.primary);
      expect(source).not.toContain(BRAND.colors.background);
      expect(source).not.toContain(BRAND.assets.og);
      expect(source).not.toContain(BRAND.tagline);
    }
  });

  it('drives the logo wordmark in components/common/logo.tsx', () => {
    const source = readSource('../components/common/logo.tsx');

    expect(source).toContain('BRAND.name');
    expect(source).toContain('BRAND.assets.wordmark');
    expect(source).toContain('BRAND.assets.wordmarkWhite');
    expect(source).not.toContain('/brand/');
  });
});

describe('public/brand documentation', () => {
  it('ships a README that documents every asset', () => {
    const readmePath = path.join(brandDir, 'README.md');

    expect(existsSync(readmePath)).toBe(true);

    const readme = readFileSync(readmePath, 'utf8');
    const assets = readdirSync(brandDir).filter((file) => file !== 'README.md');
    const undocumented = assets.filter((file) => !readme.includes(file));

    expect(undocumented).toEqual([]);
  });

  it('documents usage and a regeneration prompt', () => {
    const readme = readFileSync(path.join(brandDir, 'README.md'), 'utf8');

    expect(readme).toMatch(/BRAND/);
    expect(readme).toMatch(/regenerasi|regenerate/i);
  });
});
